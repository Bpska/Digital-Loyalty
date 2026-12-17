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

  test('new-password lengths match backend Unicode counting', () {
    expect(
      AuthValidators.password(List.filled(7, '😀').join()),
      'passwordTooShort',
    );
    expect(AuthValidators.password(List.filled(65, '😀').join()), isNull);
    expect(
      AuthValidators.password(List.filled(129, 'a').join()),
      'passwordTooLong',
    );
  });

  test(
    'new-password boundaries and messages do not impose character classes',
    () {
      expect(AuthValidators.passwordMessage(''), 'Enter a password.');
      expect(
        AuthValidators.passwordMessage('abcdefg'),
        'Use at least 8 characters.',
      );
      expect(AuthValidators.password('abcdefgh'), isNull);
      expect(AuthValidators.password('12345678'), isNull);
      expect(AuthValidators.password('  demo  '), isNull);
      expect(AuthValidators.password(List.filled(128, 'a').join()), isNull);
      expect(
        AuthValidators.passwordMessage(List.filled(129, 'a').join()),
        'Use no more than 128 characters.',
      );
      expect(
        AuthValidators.password(List.filled(7, '☀️').join()),
        'passwordTooShort',
      );
      expect(AuthValidators.password(List.filled(8, '☀️').join()), isNull);
    },
  );

  test('login only requires a value and preserves legacy formats', () {
    expect(AuthValidators.loginPasswordMessage(''), 'Enter your password.');
    for (final input in [
      'old123',
      '  old123  ',
      List.filled(129, 'a').join(),
    ]) {
      expect(AuthValidators.loginPasswordMessage(input), isNull);
    }
  });
}
