enum AppFlavor { dev, staging, prod }

// Injected at build time via --dart-define=GOOGLE_MAPS_KEY=<key>
// Never commit the key; pass it in CI secrets or a local run script.
const String kGoogleMapsKey = String.fromEnvironment('GOOGLE_MAPS_KEY');

final class AppEnvironment {
  const AppEnvironment({
    required this.flavor,
    required this.apiBaseUrl,
    required this.allowFakeRepositories,
  });

  final AppFlavor flavor;
  final Uri apiBaseUrl;
  final bool allowFakeRepositories;

  /// Primary local development API URL (current PC Wi-Fi LAN IP)
  static const String localDevApiUrl = 'http://192.168.1.40:4000/api/v1';

  /// Localhost loopback fallback (desktop/web/iOS simulator)
  static const String loopbackApiUrl = 'http://127.0.0.1:4000/api/v1';

  /// Primary live cloud API URL (production HTTPS endpoint)
  static const String liveCloudApiUrl = 'https://api.heylane.in/api/v1';

  /// Default API URL based on environment:
  /// In development, prioritizes localhost (USB reverse on a physical phone).
  /// Connection failover tries local aliases without sending local sessions to cloud.
  static String get defaultDevBaseUrl {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    if (envUrl.isNotEmpty) return envUrl;
    return loopbackApiUrl;
  }

  /// Android emulator loopback to the host machine's localhost.
  static const String androidEmulatorApiUrl = 'http://10.0.2.2:4000/api/v1';

  /// Optional LAN address of the dev machine for testing on a physical device
  /// over Wi-Fi. Supply at build time with
  /// `--dart-define=LAN_API_BASE_URL=http://<your-ip>:4001/api/v1`.
  /// Empty when not provided, in which case it is omitted from the candidate list.
  static const String lanApiUrl = String.fromEnvironment('LAN_API_BASE_URL');

  /// Ordered list of base URLs that live-data screens try in sequence until one
  /// responds. Centralised here so no feature screen hardcodes a host.
  /// Order: explicitly configured URL → localhost → Android emulator loopback →
  /// local LAN IP. Duplicates and blanks are removed.
  /// Cloud fallback is disabled while developing locally.
  static List<String> get candidateBaseUrls {
    if (const bool.fromEnvironment('dart.vm.product')) {
      const envUrl = String.fromEnvironment('API_BASE_URL');
      return [
        if (envUrl.isNotEmpty) envUrl,
        liveCloudApiUrl,
      ];
    }
    final ordered = <String>[
      defaultDevBaseUrl,
      loopbackApiUrl,
      lanApiUrl,
      localDevApiUrl,
      androidEmulatorApiUrl,
    ];
    final seen = <String>{};
    return ordered
        .where((url) => url.isNotEmpty && seen.add(url))
        .toList(growable: false);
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

  /// Convenience preset that connects to the NestJS backend with real repositories.
  static AppEnvironment devBackend({String? baseUrl}) {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    final effectiveUrl =
        baseUrl ?? (envUrl.isNotEmpty ? envUrl : defaultDevBaseUrl);
    return AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse(effectiveUrl),
      allowFakeRepositories: false,
    );
  }

  static AppEnvironment staging() => AppEnvironment(
    flavor: AppFlavor.staging,
    apiBaseUrl: Uri.parse(
      const String.fromEnvironment(
        'API_BASE_URL',
        defaultValue: 'https://api.heylane.in/api/v1',
      ),
    ),
    allowFakeRepositories: const bool.fromEnvironment(
      'ALLOW_FAKE_REPOSITORIES',
      defaultValue: false,
    ),
  );

  static AppEnvironment prod() {
    const envUrl = String.fromEnvironment('API_BASE_URL');
    final baseUrl = envUrl.isNotEmpty
        ? envUrl
        : 'https://api.heylane.in/api/v1';
    const allowFakes = bool.fromEnvironment(
      'ALLOW_FAKE_REPOSITORIES',
      defaultValue: false,
    );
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
