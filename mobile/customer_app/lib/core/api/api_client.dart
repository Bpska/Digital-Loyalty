import 'dart:async';

import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/core/network/retry_interceptor.dart';
import 'package:uuid/uuid.dart';

typedef SessionExpired = Future<void> Function();

final class ApiClient {
  ApiClient({
    required AppEnvironment environment,
    required SecureSessionStore sessionStore,
    required SessionExpired onSessionExpired,
    Dio? customDio,
  }) : dio = customDio ??
           Dio(
             BaseOptions(
               baseUrl: environment.apiBaseUrl.toString(),
               connectTimeout: const Duration(seconds: 5),
               receiveTimeout: const Duration(seconds: 10),
               sendTimeout: const Duration(seconds: 10),
               headers: const {'Accept': 'application/json'},
             ),
           ),
       _sessionStore = sessionStore,
       _onSessionExpired = onSessionExpired {
    dio.interceptors.add(InterceptorsWrapper(onRequest: _onRequest));
    dio.interceptors.add(_DualOriginFailoverInterceptor(dio));
    dio.interceptors.add(SafeRetryInterceptor(dio: dio));
    dio.interceptors.add(
      _AuthInterceptor(
        dio: dio,
        sessionStore: sessionStore,
        accessToken: () => accessToken,
        setTokens: setTokens,
        onSessionExpired: onSessionExpired,
      ),
    );
  }

  final Dio dio;
  final SecureSessionStore _sessionStore;
  final SessionExpired _onSessionExpired;
  String? accessToken;

  void _onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    options.headers['X-Request-Id'] = const Uuid().v4();
    if ({'POST', 'PATCH', 'PUT', 'DELETE'}.contains(options.method) &&
        options.headers['Idempotency-Key'] == null) {
      options.headers['Idempotency-Key'] = const Uuid().v4();
    }
    final token = options.extra['skipAuth'] == true ? null : accessToken;
    if (token != null) options.headers['Authorization'] = 'Bearer $token';
    handler.next(options);
  }

  Future<void> setTokens(TokenPair tokens) async {
    accessToken = tokens.accessToken;
    await _sessionStore.writeRefreshToken(tokens.refreshToken);
  }

  Future<void> clearSession() async {
    accessToken = null;
    await _sessionStore.clearSession();
    await _onSessionExpired();
  }
}

final class _AuthInterceptor extends Interceptor {
  _AuthInterceptor({
    required this.dio,
    required this.sessionStore,
    required this.accessToken,
    required this.setTokens,
    required this.onSessionExpired,
  });

  final Dio dio;
  final SecureSessionStore sessionStore;
  final String? Function() accessToken;
  final Future<void> Function(TokenPair tokens) setTokens;
  final SessionExpired onSessionExpired;
  Completer<String?>? _refreshCompleter;

  @override
  Future<void> onError(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    final request = error.requestOptions;
    if (error.response?.statusCode != 401 ||
        request.extra['skipAuth'] == true ||
        request.extra['retriedAfterRefresh'] == true ||
        request.path.endsWith('/auth/refresh')) {
      handler.next(error);
      return;
    }

    final token = await _refreshOnce();
    if (token == null) {
      await sessionStore.clearSession();
      await onSessionExpired();
      handler.next(error);
      return;
    }

    request.extra['retriedAfterRefresh'] = true;
    request.headers['Authorization'] = 'Bearer $token';
    try {
      handler.resolve(await dio.fetch<dynamic>(request));
    } on DioException catch (retryError) {
      handler.next(retryError);
    }
  }

  Future<String?> _refreshOnce() async {
    final active = _refreshCompleter;
    if (active != null) return active.future;
    final completer = Completer<String?>();
    _refreshCompleter = completer;
    try {
      final refreshToken = await sessionStore.readRefreshToken();
      if (refreshToken == null) {
        completer.complete(null);
        return null;
      }
      final response = await Dio(BaseOptions(baseUrl: dio.options.baseUrl))
          .post<Map<String, dynamic>>(
            '/auth/refresh',
            data: {'refreshToken': refreshToken},
          );
      final tokens = TokenPair.fromJson(response.data!);
      await setTokens(tokens);
      completer.complete(tokens.accessToken);
      return tokens.accessToken;
    } catch (_) {
      completer.complete(null);
      return null;
    } finally {
      _refreshCompleter = null;
    }
  }
}

final class _DualOriginFailoverInterceptor extends Interceptor {
  _DualOriginFailoverInterceptor(this.dio);
  final Dio dio;
  static const localBaseUrl = 'http://127.0.0.1:4000/api/v1';
  static const lanBaseUrl = 'http://192.168.31.46:4000/api/v1';
  static const fallbackLanBaseUrl = 'http://192.168.29.13:4000/api/v1';

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final req = err.requestOptions;
    final isConnectionFailure =
        err.type == DioExceptionType.connectionError ||
        err.type == DioExceptionType.connectionTimeout;

    if (isConnectionFailure && req.extra['failoverTried'] != true) {
      req.extra['failoverTried'] = true;
      final currentBase = req.baseUrl;

<<<<<<< HEAD
      // Prefer USB reverse (127.0.0.1). If that fails, attempt LAN IP.
      final candidate = currentBase.contains('127.0.0.1') || currentBase.contains('localhost')
          ? lanBaseUrl
          : localBaseUrl;
=======
      // If local 127.0.0.1 fails, first try LAN IP (for physical Android phone debugging over Wi-Fi)
      final candidateBases = <String>[];
      if (currentBase.contains('127.0.0.1') || currentBase.contains('localhost')) {
        candidateBases.add(lanBaseUrl);
        candidateBases.add(fallbackLanBaseUrl);
        candidateBases.add(cloudBaseUrl);
      } else if (currentBase.contains('192.168.')) {
        if (!currentBase.contains('192.168.31.46')) {
          candidateBases.add(lanBaseUrl);
        }
        candidateBases.add(cloudBaseUrl);
      } else {
        candidateBases.add(localBaseUrl);
        candidateBases.add(lanBaseUrl);
      }
>>>>>>> ddc8198a566f69b1f44a9d0ed237bc3b7108ec19

      final retryOptions = req.copyWith(
        baseUrl: candidate,
        connectTimeout: const Duration(seconds: 3),
      );

      try {
        final res = await dio.fetch<dynamic>(retryOptions);
        dio.options.baseUrl = candidate;
        return handler.resolve(res);
      } catch (_) {}
    }
    handler.next(err);
  }
}
