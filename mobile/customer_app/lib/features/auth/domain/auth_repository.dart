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
