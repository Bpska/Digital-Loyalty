import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;

enum AppFlavor { dev, staging, prod }

final class AppEnvironment {
  const AppEnvironment({
    required this.flavor,
    required this.apiBaseUrl,
    required this.allowFakeRepositories,
  });

  final AppFlavor flavor;
  final Uri apiBaseUrl;
  final bool allowFakeRepositories;

  /// Default API URL based on platform:
  /// - Android Emulator: http://10.0.2.2:4000/api/v1
  /// - Windows Desktop / Web / iOS: http://localhost:4000/api/v1
  static String get defaultDevBaseUrl {
    if (kIsWeb) return 'http://localhost:4000/api/v1';
    try {
      // 10.0.2.2 is the Android emulator alias for the development host.
      // Physical devices should provide API_BASE_URL with the host LAN address.
      if (Platform.isAndroid) return 'http://10.0.2.2:4000/api/v1';
    } catch (_) {}
    return 'http://localhost:4000/api/v1';
  }

  static AppEnvironment dev() {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    final effectiveUrl = envUrl.isNotEmpty ? envUrl : defaultDevBaseUrl;

    return AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse(effectiveUrl),
      allowFakeRepositories: const bool.fromEnvironment(
        'ALLOW_FAKE_REPOSITORIES',
        defaultValue: false,
      ),
    );
  }

  /// Convenience preset that connects to the live backend with real repositories.
  static AppEnvironment devBackend({String? baseUrl}) {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    final effectiveUrl = baseUrl ?? (envUrl.isNotEmpty ? envUrl : defaultDevBaseUrl);
    return AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse(effectiveUrl),
      allowFakeRepositories: false,
    );
  }

  static AppEnvironment staging() => AppEnvironment(
    flavor: AppFlavor.staging,
    apiBaseUrl: Uri.parse(const String.fromEnvironment('API_BASE_URL')),
    allowFakeRepositories: const bool.fromEnvironment(
      'ALLOW_FAKE_REPOSITORIES',
    ),
  );

  static AppEnvironment prod() {
    const baseUrl = String.fromEnvironment('API_BASE_URL');
    const allowFakes = bool.fromEnvironment('ALLOW_FAKE_REPOSITORIES');
    if (baseUrl.isEmpty || !baseUrl.startsWith('https://')) {
      throw StateError('Production requires an HTTPS API_BASE_URL.');
    }
    if (allowFakes) {
      throw StateError('Fake repositories are forbidden in production.');
    }
    return AppEnvironment(
      flavor: AppFlavor.prod,
      apiBaseUrl: Uri.parse(baseUrl),
      allowFakeRepositories: false,
    );
  }
}
