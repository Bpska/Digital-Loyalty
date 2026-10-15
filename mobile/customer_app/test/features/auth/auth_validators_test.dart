import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_validators.dart';

void main() {
  test('validates email, password and OTP', () {
    expect(AuthValidators.email('bad'), 'emailInvalid');
    expect(AuthValidators.email('user@example.com'), isNull);
    expect(AuthValidators.password('short'), 'passwordTooShort');
    expect(AuthValidators.password('12345678'), isNull);
    expect(AuthValidators.otp('123456'), isNull);
    expect(AuthValidators.otp('12345'), 'otpInvalid');
  });
}
