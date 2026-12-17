import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

const _kLocaleKey = 'app_locale';

const supportedAppLocales = [Locale('en'), Locale('or'), Locale('hi')];

final localeStorageProvider = Provider<FlutterSecureStorage>((ref) =>
    const FlutterSecureStorage(
      aOptions: AndroidOptions(resetOnError: true),
    ));

final localeProvider =
    NotifierProvider<LocaleNotifier, Locale>(LocaleNotifier.new);

class LocaleNotifier extends Notifier<Locale> {
  bool _selected = false;
  Future<void> _pendingWrite = Future.value();
  late Future<void> restored;

  @override
  Locale build() {
    restored = _load();
    return const Locale('en');
  }

  Future<void> _load() async {
    try {
      final code = await ref.read(localeStorageProvider).read(key: _kLocaleKey);
      // A slow storage read must never undo a selection made during startup.
      if (ref.mounted && !_selected && code != null && code.isNotEmpty) {
        state = _supportedLocale(code);
      }
    } catch (_) {}
  }

  Future<void> setLocale(Locale locale) async {
    _selected = true;
    final next = _supportedLocale(locale.languageCode);
    state = next;
    final storage = ref.read(localeStorageProvider);
    // Keep rapid selections in order so the last one is also the saved one.
    _pendingWrite = _pendingWrite.then((_) async {
      try {
        await storage.write(key: _kLocaleKey, value: next.languageCode);
      } catch (_) {}
    });
    await _pendingWrite;
  }

  static Locale _supportedLocale(String code) {
    final language = code.toLowerCase().split(RegExp('[-_]')).first;
    return supportedAppLocales.firstWhere(
      (locale) => locale.languageCode == language,
      orElse: () => const Locale('en'),
    );
  }
}
