import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/data/nest_auth_repository.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late SecureSessionStore store;
  late int expired;
  setUp(() {
    FlutterSecureStorage.setMockInitialValues({
      'refresh_token': 'saved-refresh',
      'user_id': 'customer-1',
      'user_name': 'Ananya',
      'user_phone': '+919876543210',
    });
    store = SecureSessionStore(const FlutterSecureStorage());
    expired = 0;
    ApiClient.workingBaseUrl = null;
  });

  ApiClient client(
    Future<ResponseBody> Function(RequestOptions) respond, {
    bool failover = false,
  }) {
    final environment = AppEnvironment(
      flavor: failover ? AppFlavor.dev : AppFlavor.staging,
      apiBaseUrl: Uri.parse('http://unreachable.test:4000/api/v1'),
      allowFakeRepositories: false,
    );
    final dio = Dio(
      BaseOptions(
        baseUrl: environment.apiBaseUrl.toString(),
        connectTimeout: const Duration(seconds: 2),
        receiveTimeout: const Duration(seconds: 3),
      ),
    );
    dio.httpClientAdapter = _Adapter(respond);
    addTearDown(dio.close);
    return ApiClient(
      environment: environment,
      sessionStore: store,
      onSessionExpired: () async {
        expired++;
      },
      customDio: dio,
    );
  }

  ResponseBody json(Object data, [int status = 200]) => ResponseBody.fromString(
    jsonEncode(data),
    status,
    headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    },
  );
  Map<String, Object> tokens() => {
    'accessToken': 'new-access',
    'refreshToken': 'new-refresh',
    'accessTokenExpiresIn': 900,
    'refreshTokenExpiresAt': DateTime.now()
        .add(const Duration(days: 7))
        .toIso8601String(),
  };

  test('USB localhost is the default development backend', () {
    expect(
      AppEnvironment.devBackend().apiBaseUrl.toString(),
      AppEnvironment.loopbackApiUrl,
    );
    expect(
      AppEnvironment.candidateBaseUrls.first,
      AppEnvironment.loopbackApiUrl,
    );
  });

  test(
    'after failed LAN access, refresh uses the backend that answered and pins it',
    () async {
      final requests = <RequestOptions>[];
      final api = client((request) async {
        requests.add(request);
        if (request.baseUrl.contains('unreachable')) {
          throw DioException(
            requestOptions: request,
            type: DioExceptionType.connectionError,
          );
        }
        if (request.path == '/auth/refresh') {
          expect(request.baseUrl, AppEnvironment.loopbackApiUrl);
          expect(request.connectTimeout, isNotNull);
          expect(request.receiveTimeout, isNotNull);
          return json(tokens());
        }
        if (request.headers['Authorization'] != 'Bearer new-access') {
          return json({}, 401);
        }
        return json({'customerName': 'Ananya', 'wallets': []});
      }, failover: true);
      final response = await api.dio.get<Map<String, dynamic>>(
        '/customer/dashboard',
      );
      expect(response.data!['customerName'], 'Ananya');
      expect(api.dio.options.baseUrl, AppEnvironment.loopbackApiUrl);
      expect(await store.readRefreshToken(), 'new-refresh');
      expect(expired, 0);
      expect(requests.where((r) => r.path == '/auth/refresh').length, 1);
      final previousCount = requests.length;
      await api.dio.get<Map<String, dynamic>>('/customer/dashboard');
      expect(requests.length, previousCount + 1);
      expect(requests.last.baseUrl, AppEnvironment.loopbackApiUrl);
    },
  );

  test(
    'temporary refresh failure retains the session and allows the next request to recover',
    () async {
      var offline = true;
      final api = client((request) async {
        if (request.path == '/auth/refresh') {
          if (offline) {
            throw DioException(
              requestOptions: request,
              type: DioExceptionType.connectionError,
            );
          }
          return json(tokens());
        }
        return request.headers['Authorization'] == 'Bearer new-access'
            ? json({'ok': true})
            : json({}, 401);
      });
      await expectLater(
        api.dio.get('/customer/dashboard'),
        throwsA(isA<DioException>()),
      );
      expect(await store.readRefreshToken(), 'saved-refresh');
      expect(await store.readUserId(), 'customer-1');
      expect(expired, 0);
      offline = false;
      final response = await api.dio.get('/customer/dashboard');
      expect(response.statusCode, 200);
      expect(expired, 0);
    },
  );

  test('server rejection of the refresh token expires the session', () async {
    final api = client((request) async => json({}, 401));
    await expectLater(
      api.dio.get('/customer/dashboard'),
      throwsA(isA<DioException>()),
    );
    expect(await store.readRefreshToken(), isNull);
    expect(await store.readUserId(), isNull);
    expect(expired, 1);
  });

  test(
    'concurrent unauthorized requests share a single token refresh',
    () async {
      var refreshes = 0;
      final gate = Completer<void>();
      final api = client((request) async {
        if (request.path == '/auth/refresh') {
          refreshes++;
          await gate.future;
          return json(tokens());
        }
        return request.headers['Authorization'] == 'Bearer new-access'
            ? json({'ok': true})
            : json({}, 401);
      });
      final requests = [
        api.dio.get('/customer/dashboard'),
        api.dio.get('/rewards'),
      ];
      await pumpEventQueue();
      expect(refreshes, 1);
      gate.complete();
      final responses = await Future.wait(requests);
      expect(responses.every((r) => r.statusCode == 200), isTrue);
      expect(expired, 0);
    },
  );

  test(
    'invalid login stops at the reachable backend instead of trying another database',
    () async {
      final visited = <String>[];
      final api = client((request) async {
        visited.add(request.baseUrl);
        if (request.baseUrl.contains('unreachable')) {
          throw DioException(
            requestOptions: request,
            type: DioExceptionType.connectionError,
          );
        }
        return json({'message': 'Invalid credentials'}, 401);
      }, failover: true);
      await expectLater(
        api.dio.post(
          '/auth/login',
          options: Options(extra: {'skipAuth': true}),
        ),
        throwsA(isA<DioException>()),
      );
      expect(visited, [
        'http://unreachable.test:4000/api/v1',
        AppEnvironment.loopbackApiUrl,
      ]);
      expect(expired, 0);
    },
  );

  test(
    'startup can show the saved account while the backend is temporarily offline',
    () async {
      final api = client((request) async {
        request.extra['disableRetry'] = true;
        throw DioException(
          requestOptions: request,
          type: DioExceptionType.connectionError,
        );
      });
      final user = await NestAuthRepository(api, store).restoreUser();
      expect(user!.id, 'customer-1');
      expect(user.name, 'Ananya');
      expect(await store.readRefreshToken(), 'saved-refresh');
      expect(expired, 0);
    },
  );

  test(
    'startup cannot restore a cached account after authentication was rejected',
    () async {
      final api = client((request) async => json({}, 401));
      expect(await NestAuthRepository(api, store).restoreUser(), isNull);
      expect(expired, 1);
    },
  );

  test(
    'a local outage never sends the account to the cloud database',
    () async {
      final visited = <String>[];
      final api = client((request) async {
        visited.add(request.baseUrl);
        throw DioException(
          requestOptions: request,
          type: DioExceptionType.connectionError,
        );
      }, failover: true);
      await expectLater(api.dio.get('/auth/me'), throwsA(isA<DioException>()));
      expect(visited, isNotEmpty);
      expect(
        visited.any(
          (url) =>
              Uri.parse(url).host ==
              Uri.parse(AppEnvironment.liveCloudApiUrl).host,
        ),
        isFalse,
      );
      expect(await store.readRefreshToken(), 'saved-refresh');
      expect(expired, 0);
    },
  );
}

class _Adapter implements HttpClientAdapter {
  _Adapter(this.respond);
  final Future<ResponseBody> Function(RequestOptions) respond;
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) => respond(options);
  @override
  void close({bool force = false}) {}
}
