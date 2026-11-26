import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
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

  await bootstrap(
    AppEnvironment.devBackend(),
    rootWidget: const HeyLaneApp(),
  );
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

/// Waits for the session restore check (GET /auth/me on cold start) before
/// deciding whether to show the full onboarding animation or the fast
/// returning-user animation straight to the shell.
class _AuthGate extends ConsumerWidget {
  const _AuthGate();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sessionAsync = ref.watch(sessionControllerProvider);
    return sessionAsync.when(
      // Brief branded splash while restoreUser() resolves from secure storage
      loading: () => const Scaffold(backgroundColor: HeyLaneColors.paper),
      error: (_, __) => const OpeningAnimationScreen(isReturningUser: false),
      data: (session) =>
          OpeningAnimationScreen(isReturningUser: session != null),
    );
  }
}
