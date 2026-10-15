final class AuthValidators {
  const AuthValidators._();

  static String? email(String? value) {
    final input = value?.trim() ?? '';
    if (input.isEmpty) return 'emailRequired';
    final valid = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(input);
    return valid ? null : 'emailInvalid';
  }

  static String? password(String? value) {
    if (value == null || value.isEmpty) return 'passwordRequired';
    return value.length >= 8 ? null : 'passwordTooShort';
  }

  static String? otp(String? value) =>
      RegExp(r'^\d{6}$').hasMatch(value ?? '') ? null : 'otpInvalid';
}
