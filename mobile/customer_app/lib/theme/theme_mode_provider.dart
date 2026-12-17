import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

const _kThemeModeKey = 'app_theme_mode';

final themeModeProvider = NotifierProvider<ThemeModeNotifier, ThemeMode>(
  ThemeModeNotifier.new,
);

class ThemeModeNotifier extends Notifier<ThemeMode> {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(resetOnError: true),
  );

  int _revision = 0;
  Future<void> _pendingWrite = Future<void>.value();

  @override
  ThemeMode build() {
    _load(++_revision);
    return ThemeMode.light;
  }

  Future<void> _load(int revision) async {
    try {
      final raw = await _storage.read(key: _kThemeModeKey);
      if (!ref.mounted || revision != _revision) return;
      state = switch (raw) {
        'dark' => ThemeMode.dark,
        'system' => ThemeMode.system,
        _ => ThemeMode.light,
      };
    } catch (_) {}
  }

  Future<void> setThemeMode(ThemeMode mode) {
    _revision++;
    state = mode;
    return _pendingWrite = _pendingWrite.then((_) async {
      try {
        await _storage.write(key: _kThemeModeKey, value: mode.name);
      } catch (_) {
        // Keep the selected appearance for the current session.
      }
    });
  }

  Future<void> toggleDark(bool isDark) =>
      setThemeMode(isDark ? ThemeMode.dark : ThemeMode.light);
}
