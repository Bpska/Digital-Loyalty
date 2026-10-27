import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/superapp/superapp_root_screen.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

/// Entry point for the Unified Super Application (Grab Super-App DNA).
/// Bootstraps backend API client, SecureSessionStore, Drift DB, and all Nest repositories.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );

  await bootstrap(
    AppEnvironment.dev(),
    rootWidget: const UnifiedSuperApp(),
  );
}

class UnifiedSuperApp extends StatelessWidget {
  const UnifiedSuperApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Unified SuperApp',
      debugShowCheckedModeBanner: false,
      theme: SuperAppTheme.lightTheme,
      home: const SuperAppRootScreen(),
    );
  }
}
