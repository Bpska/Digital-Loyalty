final class AuthValidators {
  const AuthValidators._();

  static const passwordRequirements =
      'Use 8–128 characters. Uppercase letters, numbers and symbols are optional.';

  /// Match class-validator/validator.js Length: surrogate pairs count once,
  /// and a presentation selector following a non-selector does not add length.
  static int _passwordLength(String value) =>
      value.runes.length -
      RegExp(r'[^\uFE0F\uFE0E][\uFE0F\uFE0E]').allMatches(value).length;

  static String? email(String? value) {
    final input = value?.trim() ?? '';
    if (input.isEmpty) return 'emailRequired';
    final valid = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(input);
    return valid ? null : 'emailInvalid';
  }

  static String? password(String? value) {
    if (value == null || value.isEmpty) return 'passwordRequired';
    final length = _passwordLength(value);
    if (length < 8) return 'passwordTooShort';
    return length > 128 ? 'passwordTooLong' : null;
  }

  static String? passwordMessage(String? value) => switch (password(value)) {
    'passwordRequired' => 'Enter a password.',
    'passwordTooShort' => 'Use at least 8 characters.',
    'passwordTooLong' => 'Use no more than 128 characters.',
    _ => null,
  };

  /// Existing credentials are verified by the server, without new-password
  /// format restrictions or transformations.
  static String? loginPasswordMessage(String? value) {
    return value == null || value.isEmpty ? 'Enter your password.' : null;
  }

  static String? otp(String? value) =>
      RegExp(r'^\d{6}$').hasMatch(value ?? '') ? null : 'otpInvalid';
}
