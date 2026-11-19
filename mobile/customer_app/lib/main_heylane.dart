import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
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

class HeyLaneApp extends StatelessWidget {
  const HeyLaneApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: AppShellController.shellNavigatorKey,
      title: 'HeyLane',
      debugShowCheckedModeBanner: false,
      theme: HeyLaneTheme.lightTheme,
      home: const OpeningAnimationScreen(isReturningUser: false),
    );
  }
}
