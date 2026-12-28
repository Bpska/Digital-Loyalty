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
  }) : dio =
           customDio ??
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
            dio.options.baseUrl = base;
          }
          handler.next(response);
        },
        onError: (error, handler) {
          // A 401 still proves that this backend is reachable. Refresh the
          // session against the backend that answered, not a failed LAN host.
          if (error.response != null && error.response?.statusCode != 404) {
            final base = error.requestOptions.baseUrl;
            dio.options.baseUrl = base;
            ApiClient.workingBaseUrl = base;
          }
          handler.next(error);
        },
      ),
    );
    dio.interceptors.add(_DualOriginFailoverInterceptor(dio, environment));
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
  Future<String?>? _refreshFuture;
  bool _handlingExpiry = false;

  @override
  Future<void> onError(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    final request = error.requestOptions;
    if (error.response?.statusCode != 401 ||
        request.extra['skipAuth'] == true ||
        request.extra['authRefreshTried'] == true ||
        request.extra['retriedAfterRefresh'] == true ||
        request.path.endsWith('/auth/refresh')) {
      handler.next(error);
      return;
    }

    final hadAuthHeader = request.headers['Authorization'] != null;
    final storedRefresh = await sessionStore.readRefreshToken();
    final hadSession =
        hadAuthHeader || (storedRefresh != null && storedRefresh.isNotEmpty);
    if (!hadSession) {
      handler.next(error);
      return;
    }

    request.extra['authRefreshTried'] = true;
    String? token;
    try {
      token = await _refreshOnce(request.baseUrl);
    } on DioException catch (refreshError) {
      // Connectivity errors must not delete a valid refresh token.
      handler.next(refreshError);
      return;
    } catch (error) {
      handler.next(DioException(requestOptions: request, error: error));
      return;
    }
    if (token == null) {
      await sessionStore.clearSession();
      if (!_handlingExpiry) {
        _handlingExpiry = true;
        try {
          await onSessionExpired();
        } finally {
          _handlingExpiry = false;
        }
      }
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

  Future<String?> _refreshOnce(String baseUrl) {
    return _refreshFuture ??= _performRefresh(baseUrl).whenComplete(() {
      _refreshFuture = null;
    });
  }

  Future<String?> _performRefresh(String baseUrl) async {
    final refreshToken = await sessionStore.readRefreshToken();
    if (refreshToken == null || refreshToken.isEmpty) return null;
    try {
      final request =
          Options(
            method: 'POST',
            extra: {
              'skipAuth': true,
              'disableRetry': true,
              'disableFailover': true,
            },
          ).compose(
            dio.options,
            '/auth/refresh',
            data: {'refreshToken': refreshToken},
          );
      final response = await dio.fetch<Map<String, dynamic>>(
        request.copyWith(baseUrl: baseUrl),
      );
      final tokens = TokenPair.fromJson(response.data!);
      await setTokens(tokens);
      return tokens.accessToken;
    } on DioException catch (error) {
      if (error.response?.statusCode == 401 ||
          error.response?.statusCode == 403) {
        return null;
      }
      rethrow;
    }
  }
}

final class _DualOriginFailoverInterceptor extends Interceptor {
  _DualOriginFailoverInterceptor(this.dio, this.environment);
  final Dio dio;
  final AppEnvironment environment;

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final req = err.requestOptions;
    if (req.extra['disableFailover'] == true) {
      handler.next(err);
      return;
    }
    final isConnectionFailure =
        err.type == DioExceptionType.connectionError ||
        err.type == DioExceptionType.connectionTimeout;
    final isCloud404 =
        err.response?.statusCode == 404 && req.baseUrl.contains('heylane.in');

    final upperMethod = req.method.toUpperCase();
    final isReadOrLoginFailover =
        const {'GET', 'HEAD', 'OPTIONS'}.contains(upperMethod) ||
        req.path.endsWith('/auth/login') ||
        req.path.endsWith('/auth/register/customer') ||
        req.path.endsWith('/auth/forgot-password') ||
        req.path.endsWith('/auth/reset-password') ||
        req.path.endsWith('/auth/refresh');
    if (isReadOrLoginFailover &&
        (isConnectionFailure || isCloud404) &&
        req.extra['failoverTried'] != true) {
      req.extra['failoverTried'] = true;
      final currentBase = req.baseUrl;

      // Local and cloud accounts can belong to different databases. Only try
      // connection aliases for this backend; don't send a local session to cloud.
      final cloudHost = Uri.parse(AppEnvironment.liveCloudApiUrl).host;
      final origins =
          environment.flavor == AppFlavor.dev &&
              environment.apiBaseUrl.host != cloudHost
          ? [
              environment.apiBaseUrl.toString(),
              ...AppEnvironment.candidateBaseUrls.where(
                (url) => Uri.parse(url).host != cloudHost,
              ),
            ]
          : [environment.apiBaseUrl.toString()];
      final candidates = origins
          .toSet()
          .where((url) => url != currentBase)
          .toList();

      for (final candidate in candidates) {
        final retryOptions = req.copyWith(
          baseUrl: candidate,
          connectTimeout: const Duration(seconds: 2),
          extra: {...req.extra, 'disableRetry': true},
        );

        try {
          final res = await dio.fetch<dynamic>(retryOptions);
          dio.options.baseUrl = candidate;
          ApiClient.workingBaseUrl = candidate;
          return handler.resolve(res);
        } on DioException catch (candidateError) {
          final response = candidateError.response;
          // Don't try a different database after a reachable backend rejects
          // credentials, validates input, or reports a server error.
          if (response != null && response.statusCode != 404) {
            return handler.reject(candidateError);
          }
          if (candidateError.requestOptions.extra['disableFailover'] == true) {
            return handler.reject(candidateError);
          }
        }
      }
      req.extra['disableRetry'] = true;
    }
    handler.next(err);
  }
}
