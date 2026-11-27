import 'dart:async';
import 'dart:math' as math;
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

/// Interceptor that applies bounded retries with exponential backoff and jitter
/// ONLY to safe (idempotent) HTTP operations or verified idempotent writes.
///
/// CRITICAL: Prevents duplicate charges or inconsistent states by strictly refusing
/// to retry non-idempotent transaction writes.
class SafeRetryInterceptor extends Interceptor {
  SafeRetryInterceptor({
    required this.dio,
    this.maxRetries = 2,
    this.initialDelay = const Duration(milliseconds: 300),
    this.maxDelay = const Duration(seconds: 2),
    this.backoffMultiplier = 2.0,
  });

  final Dio dio;
  final int maxRetries;
  final Duration initialDelay;
  final Duration maxDelay;
  final double backoffMultiplier;
  final math.Random _random = math.Random();

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final request = err.requestOptions;

    // 1. Check if the operation is safe / idempotent to retry
    if (!_isSafeOrIdempotent(request)) {
      if (kDebugMode) {
        debugPrint(
          '[SafeRetryInterceptor] Skipping retry for non-idempotent ${request.method} ${request.path}',
        );
      }
      handler.next(err);
      return;
    }

    // 2. Check if error is transient and retryable
    if (!_isRetryableError(err)) {
      handler.next(err);
      return;
    }

    // 3. Check retry count bounds
    final currentAttempt = (request.extra['retryAttempt'] as int?) ?? 0;
    if (currentAttempt >= maxRetries) {
      if (kDebugMode) {
        debugPrint(
          '[SafeRetryInterceptor] Max retries ($maxRetries) exceeded for ${request.path}',
        );
      }
      handler.next(err);
      return;
    }

    // 4. Calculate bounded exponential backoff with jitter
    final nextAttempt = currentAttempt + 1;
    final backoffMs =
        (initialDelay.inMilliseconds *
                math.pow(backoffMultiplier, currentAttempt))
            .toInt();
    final cappedMs = math.min(backoffMs, maxDelay.inMilliseconds);
    // Add 0-25% random jitter to avoid thundering herd
    final jitterMs = _random.nextInt((cappedMs * 0.25).toInt() + 1);
    final delay = Duration(milliseconds: cappedMs + jitterMs);

    if (kDebugMode) {
      debugPrint(
        '[SafeRetryInterceptor] Retrying ${request.method} ${request.path} (attempt $nextAttempt of $maxRetries) in ${delay.inMilliseconds}ms due to ${err.type}',
      );
    }

    await Future<void>.delayed(delay);

    request.extra['retryAttempt'] = nextAttempt;
    try {
      final response = await dio.fetch<dynamic>(request);
      handler.resolve(response);
    } on DioException catch (retryErr) {
      handler.next(retryErr);
    } catch (e) {
      handler.next(DioException(requestOptions: request, error: e));
    }
  }

  /// Determines whether a request is safe or verified idempotent.
  bool _isSafeOrIdempotent(RequestOptions options) {
    if (options.extra['disableRetry'] == true) return false;
    final method = options.method.toUpperCase();

    // Safe read operations (RFC 7231)
    if (const {'GET', 'HEAD', 'OPTIONS'}.contains(method)) {
      return true;
    }

    // Explicit flag in request options extra
    if (options.extra['isIdempotent'] == true) {
      return true;
    }

    // Mutating operations are ONLY retryable if an Idempotency-Key header is verified
    final idempotencyHeader =
        options.headers['Idempotency-Key'] ??
        options.headers['idempotency-key'] ??
        options.headers['X-Idempotency-Key'];

    if (idempotencyHeader != null &&
        idempotencyHeader.toString().trim().isNotEmpty) {
      // Must not be a disabled write
      if (options.extra['disableRetry'] == true) return false;
      return true;
    }

    // Do NOT retry transactions or writes without verified idempotency
    return false;
  }

  /// Returns true only for transient errors (connection timeout, 502/503/504).
  bool _isRetryableError(DioException err) {
    switch (err.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.connectionError:
        return true;
      case DioExceptionType.badResponse:
        final status = err.response?.statusCode;
        // Only transient server gateway / service unavailable errors
        return status != null &&
            (status == 502 || status == 503 || status == 504);
      case DioExceptionType.badCertificate:
      case DioExceptionType.cancel:
      case DioExceptionType.unknown:
      default:
        return false;
    }
  }
}
