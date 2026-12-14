import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';

final class EmailOtpChallenge {
  const EmailOtpChallenge(this.id, this.resendAfterSeconds);

  factory EmailOtpChallenge.fromJson(Map data) => EmailOtpChallenge(
    data['challengeId'] as String,
    (data['resendAfterSeconds'] as num?)?.toInt() ?? 60,
  );

  final String id;
  final int resendAfterSeconds;
}

abstract interface class AuthRepository {
  Future<AuthSession> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    String? emailChallengeId,
    String? emailCode,
  });
  Future<AuthSession> login({required String email, required String password});
  Future<bool> emailOtpEnabled();
  Future<EmailOtpChallenge> requestEmailOtp(String email, {required bool registering});
  Future<AuthSession> verifyEmailSignIn(String challengeId, String code);
  Future<TokenPair> refresh(String refreshToken);
  Future<void> logoutEverywhere();
  Future<String> forgotPassword(String email);
  Future<void> resetPassword({
    required String resetToken,
    required String otp,
    required String newPassword,
  });
  Future<AuthUser?> restoreUser();
}

abstract interface class PlannedCustomerAuthRepository {
  Future<Never> registerCustomer();
  Future<Never> sendPhoneOtp();
  Future<Never> verifyPhoneOtp();
  Future<Never> signInWithGoogle();
  Future<Never> sendEmailVerificationOtp();
  Future<Never> verifyEmailOtp();
  Future<Never> requestPasswordReset();
  Future<Never> resetPassword();
}
