import 'dart:async';

import 'package:dio/dio.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/services/push_notification_service.dart';

part 'session_controller.g.dart';

@Riverpod(keepAlive: true)
ScopedContextTracker scopedContextTracker(Ref ref) => ScopedContextTracker();

@Riverpod(keepAlive: true)
AppDatabase appDatabase(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');

@Riverpod(keepAlive: true)
class SessionController extends _$SessionController {
  bool _disposed = false;
  String? _lastErrorMessage;
  EmailOtpChallenge? emailVerificationChallenge;

  String? get errorMessage =>
      _lastErrorMessage ??
      (state.error != null ? _parseError(state.error!) : null);

  String _parseError(Object err) {
    if (err is DioException) {
      final data = err.response?.data;
      if (data is Map<String, dynamic>) {
        final errorObj = data['error'];
        if (errorObj is Map<String, dynamic>) {
          final details = errorObj['details'];
          if (details is List && details.isNotEmpty) return details.join('\n');
          final msg = errorObj['message'];
          if (msg is String && msg.isNotEmpty) {
            if (msg.toLowerCase().contains('already registered')) {
              return 'This email or phone number is already registered. Please log in instead.';
            }
            return msg;
          }
        }
        final msg = data['message'];
        if (msg is String && msg.isNotEmpty) return msg;
        if (msg is List && msg.isNotEmpty) return msg.join(', ');
        final errText = data['error'];
        if (errText is String && errText.isNotEmpty) return errText;
      }
      if (err.type == DioExceptionType.connectionError ||
          err.type == DioExceptionType.connectionTimeout) {
        return 'Cannot connect to server. Please check your internet connection.';
      }
      if (err.response?.statusCode == 401) {
        return 'Invalid email or password. Please check your credentials.';
      }
      if (err.response?.statusCode == 409) {
        return 'This email or phone number is already registered. Please log in instead.';
      }
    }
    return err.toString().replaceFirst('Exception: ', '');
  }

  @override
  FutureOr<AuthSession?> build() async {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    
    // Proactively restore session on startup if refresh token is persisted
    try {
      final user = await ref.read(authRepositoryProvider).restoreUser();
      if (user != null && !_disposed) {
        ref.read(scopedContextTrackerProvider).setAccount(user.id);
        unawaited(ref.read(customerActivityTrackerProvider).setCustomer(user.id));
        PushNotificationService.instance.registerCurrentToken();
        return AuthSession(
          user: user,
          tokens: TokenPair(
            accessToken: '',
            refreshToken: '',
            accessTokenExpiresIn: 0,
            refreshTokenExpiresAt: DateTime.now().add(const Duration(days: 30)),
          ),
        );
      }
    } catch (_) {}
    return null;
  }

  Future<bool> login({required String email, required String password}) async {
    emailVerificationChallenge = null;
    return _authenticate(() => ref.read(authRepositoryProvider).login(email: email, password: password));
  }

  Future<bool> emailOtpEnabled() => ref.read(authRepositoryProvider).emailOtpEnabled();

  Future<EmailOtpChallenge> requestEmailOtp(String email, {required bool registering}) =>
      ref.read(authRepositoryProvider).requestEmailOtp(email, registering: registering);

  Future<bool> verifyEmailSignIn(String challengeId, String code) =>
      _authenticate(() => ref.read(authRepositoryProvider).verifyEmailSignIn(challengeId, code));

  Future<bool> _authenticate(Future<AuthSession> Function() authenticate) async {
    state = const AsyncLoading();
    _lastErrorMessage = null;
    try {
      final session = await authenticate();
      if (!_disposed) {
        state = AsyncData(session);
        _lastErrorMessage = null;
        ref.read(scopedContextTrackerProvider).setAccount(session.user.id);
        unawaited(ref.read(customerActivityTrackerProvider).setCustomer(session.user.id));
        PushNotificationService.instance.registerCurrentToken();
        return true;
      }
    } catch (err, stack) {
      if (!_disposed) {
        final data = err is DioException ? err.response?.data : null;
        final error = data is Map ? data['error'] : null;
        if (error is Map && error['code'] == 'AUTH_EMAIL_VERIFICATION_REQUIRED' && error['details'] is Map) {
          emailVerificationChallenge = EmailOtpChallenge.fromJson(error['details'] as Map);
          state = const AsyncData(null);
          return false;
        }
        state = AsyncError(err, stack);
        _lastErrorMessage = _parseError(err);
      }
      return false;
    }
    return false;
  }

  Future<bool> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    String? emailChallengeId,
    String? emailCode,
  }) => _authenticate(() => ref.read(authRepositoryProvider).register(
            name: name,
            email: email,
            phone: phone,
            password: password,
            emailChallengeId: emailChallengeId,
            emailCode: emailCode,
          ));

  Future<void> logout() async {
    state = const AsyncLoading();
    try {
      final tracker = ref.read(customerActivityTrackerProvider);
      await tracker.setConsents(screenTimeConsent: false, cartAnalyticsConsent: false);
      await tracker.setCustomer(null);
    } catch (_) {}
    try {
      await ref.read(authRepositoryProvider).logoutEverywhere();
    } catch (_) {
      // Ignore network failures on logout so local cache/tokens are wiped reliably
    }
    try {
      final db = ref.read(appDatabaseProvider);
      await db.clearPrivateCache();
      await db.deleteCache('coupons.snapshot.v1');
      await db.deleteCache('notifications.snapshot.v1');
      await db.deleteCache('rewards.snapshot.v1');
    } catch (_) {}
    try {
      final prefs = await SharedPreferences.getInstance();
      for (final key in prefs.getKeys().toList()) {
        if (key == 'location_snapshot_v1' ||
            key == 'location_granted' ||
            key == 'location_skipped' ||
            key == 'contacts_granted' ||
            key == 'contacts_skipped' ||
            key.startsWith('fav_place_')) {
          await prefs.remove(key);
        }
      }
    } catch (_) {}
    ref.read(scopedContextTrackerProvider).clearSession();
    if (!_disposed) {
      state = const AsyncData(null);
    }
  }
}

@Riverpod(keepAlive: true)
AuthRepository authRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
