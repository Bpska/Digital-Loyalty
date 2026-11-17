import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/app/app_router.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/services/widget_service.dart';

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
    AppEnvironment.devBackend(),
    rootWidget: const UnifiedSuperApp(),
  );
}

class UnifiedSuperApp extends StatefulWidget {
  const UnifiedSuperApp({super.key});

  @override
  State<UnifiedSuperApp> createState() => _UnifiedSuperAppState();
}

class _UnifiedSuperAppState extends State<UnifiedSuperApp> {
  late final router = createRouter(initialLocation: '/', superapp: true);

  @override
  void initState() {
    super.initState();
    WidgetService.initWidget(router);
  }

  @override
  void dispose() {
    WidgetService.dispose();
    router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Unified SuperApp',
      debugShowCheckedModeBanner: false,
      theme: SuperAppTheme.lightTheme,
      routerConfig: router,
      localizationsDelegates: const [AppLocalizations.delegate, GlobalMaterialLocalizations.delegate, GlobalWidgetsLocalizations.delegate, GlobalCupertinoLocalizations.delegate],
      supportedLocales: AppLocalizations.supportedLocales,
    );
  }
}
