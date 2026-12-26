import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';

final class FakeAuthRepository implements AuthRepository {

  @override
  Future<AuthSession> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    String? emailChallengeId,
    String? emailCode,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 350));
    return AuthSession(
      user: AuthUser(
        id: 'dev-customer',
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        platformRole: 'NONE',
      ),
      tokens: TokenPair(
        accessToken: 'dev-access-token',
        refreshToken: 'dev-refresh-token-that-is-not-valid-in-production',
        accessTokenExpiresIn: 900,
        refreshTokenExpiresAt: DateTime.now().add(const Duration(days: 14)),
      ),
    );
  }

  @override
  Future<bool> emailOtpEnabled() async => false;

  @override
  Future<EmailOtpChallenge> requestEmailOtp(String email, {required bool registering}) =>
      throw UnsupportedError('Email codes require the HeyLane API.');

  @override
  Future<AuthSession> verifyEmailSignIn(String challengeId, String code) =>
      throw UnsupportedError('Email codes require the HeyLane API.');
  @override
  Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 350));
    return AuthSession(
      user: AuthUser(
        id: 'dev-customer',
        name: 'Demo Customer',
        email: email.trim().toLowerCase(),
        phone: '+919999999999',
        platformRole: 'CUSTOMER',
      ),
      tokens: TokenPair(
        accessToken: 'dev-access-token',
        refreshToken: 'dev-refresh-token-that-is-not-valid-in-production',
        accessTokenExpiresIn: 900,
        refreshTokenExpiresAt: DateTime.now().add(const Duration(days: 14)),
      ),
    );
  }

  @override
  Future<TokenPair> refresh(String refreshToken) =>
      throw UnsupportedError('Fake refresh is intentionally disabled.');

  @override
  Future<void> logoutEverywhere() async {}

  @override
  Future<String> forgotPassword(String email) async => 'fake-reset-token';

  @override
  Future<void> resetPassword({
    required String resetToken,
    required String otp,
    required String newPassword,
  }) async {}

  @override
  Future<AuthUser?> restoreUser() async => null;
}
