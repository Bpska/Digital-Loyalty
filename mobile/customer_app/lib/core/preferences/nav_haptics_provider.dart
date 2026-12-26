import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

const String _navVibrationPrefKey = 'nav_vibration_enabled';

final navVibrationEnabledProvider =
    NotifierProvider<NavVibrationNotifier, bool>(NavVibrationNotifier.new);

class NavVibrationNotifier extends Notifier<bool> {
  int _revision = 0;

  @override
  bool build() {
    _load();
    return true;
  }

  Future<void> _load() async {
    final startRevision = _revision;
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getBool(_navVibrationPrefKey);
      if (!ref.mounted || _revision != startRevision) return;
      if (saved != null) {
        state = saved;
      }
    } catch (_) {
      // Keep default enabled state if SharedPreferences is unavailable.
    }
  }

  Future<void> setEnabled(bool enabled) async {
    _revision++;
    state = enabled;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_navVibrationPrefKey, enabled);
    } catch (_) {
      // Preference update remains active in memory for the current session.
    }
  }

  Future<void> toggle() => setEnabled(!state);
}
