import 'dart:async';

import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/core/network/retry_interceptor.dart';
import 'package:uuid/uuid.dart';

typedef SessionExpired = Future<void> Function();

final class ApiClient {
  static String? workingBaseUrl;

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
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: _onRequest,
        onResponse: (response, handler) {
          final base = response.requestOptions.baseUrl;
          if (base.isNotEmpty) {
            ApiClient.workingBaseUrl = base;
          }
          handler.next(response);
        },
      ),
    );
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

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final req = err.requestOptions;
    final isConnectionFailure =
        err.type == DioExceptionType.connectionError ||
        err.type == DioExceptionType.connectionTimeout;
    final isCloud404 = err.response?.statusCode == 404 && req.baseUrl.contains('heylane.in');

    if ((isConnectionFailure || isCloud404) && req.extra['failoverTried'] != true) {
      req.extra['failoverTried'] = true;
      final currentBase = req.baseUrl;

      // Candidate base URLs provided by AppEnvironment
      final candidates = AppEnvironment.candidateBaseUrls
          .where((url) => url != currentBase)
          .toList();

      for (final candidate in candidates) {
        final retryOptions = req.copyWith(
          baseUrl: candidate,
          connectTimeout: const Duration(seconds: 2),
        );

        try {
          final res = await dio.fetch<dynamic>(retryOptions);
          dio.options.baseUrl = candidate;
          ApiClient.workingBaseUrl = candidate;
          return handler.resolve(res);
        } catch (_) {}
      }
      req.extra['disableRetry'] = true;
    }
    handler.next(err);
  }
}
