import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';

abstract interface class AuthRepository {
  Future<AuthSession> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  });
  Future<AuthSession> login({required String email, required String password});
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
