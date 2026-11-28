import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/theme/theme_mode_provider.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Entry point to launch the rebuilt HeyLane Customer App UI.
/// Run with:
///   flutter run -t lib/main_heylane.dart
///
/// Routes through [bootstrap] so the whole HeyLane redesign tree has the live
/// API client, secure session store, Drift cache and all Nest repositories
/// available via Riverpod providers. Without this, every screen is a static
/// shell with no backend data.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );

  await bootstrap(AppEnvironment.devBackend(), rootWidget: const HeyLaneApp());
}

class HeyLaneApp extends ConsumerWidget {
  const HeyLaneApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = ref.watch(localeProvider);
    final themeMode = ref.watch(themeModeProvider);
    return MaterialApp(
      navigatorKey: AppShellController.shellNavigatorKey,
      title: 'HeyLane',
      debugShowCheckedModeBanner: false,
      theme: HeyLaneTheme.lightTheme,
      darkTheme: HeyLaneTheme.darkTheme,
      themeMode: themeMode,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      home: const _AuthGate(),
    );
  }
}

/// Run the logo reveal alongside session restore and choose the destination once.
/// Later login/loading updates must not restart the launch animation underneath
/// an active authentication route.
class _AuthGate extends ConsumerStatefulWidget {
  const _AuthGate();

  @override
  ConsumerState<_AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends ConsumerState<_AuthGate> {
  bool? _isReturningUser;

  @override
  Widget build(BuildContext context) {
    final sessionAsync = ref.watch(sessionControllerProvider);
    if (_isReturningUser == null && !sessionAsync.isLoading) {
      _isReturningUser = sessionAsync.value != null;
    }
    return OpeningAnimationScreen(
      isReturningUser: _isReturningUser ?? false,
      isSessionReady: _isReturningUser != null,
    );
  }
}
