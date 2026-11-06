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

  /// Primary live cloud API URL (production HTTPS endpoint)
  static const String liveCloudApiUrl = 'https://api.heylane.in/api/v1';

  /// Default API URL based on platform:
  /// Defaults to the live cloud API (HTTPS) so mobile apps running on physical
  /// Android/iOS devices or emulators connect immediately to the live server
  /// without requiring adb reverse, firewall changes, or local services.
  static String get defaultDevBaseUrl {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    if (envUrl.isNotEmpty) return envUrl;
    return liveCloudApiUrl;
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
    final effectiveUrl = baseUrl ?? (envUrl.isNotEmpty ? envUrl : 'https://api.heylane.in/api/v1');
    return AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse(effectiveUrl),
      allowFakeRepositories: false,
    );
  }

  static AppEnvironment staging() => AppEnvironment(
    flavor: AppFlavor.staging,
    apiBaseUrl: Uri.parse(
      const String.fromEnvironment('API_BASE_URL', defaultValue: 'https://api.heylane.in/api/v1'),
    ),
    allowFakeRepositories: const bool.fromEnvironment(
      'ALLOW_FAKE_REPOSITORIES',
      defaultValue: false,
    ),
  );

  static AppEnvironment prod() {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    final baseUrl = envUrl.isNotEmpty ? envUrl : 'https://api.heylane.in/api/v1';
    const allowFakes = bool.fromEnvironment('ALLOW_FAKE_REPOSITORIES', defaultValue: false);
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
