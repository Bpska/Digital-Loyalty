import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:scanloyal_customer/app/app_router.dart';
import 'package:scanloyal_customer/app/app_theme.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';

final class ScanLoyalApp extends StatefulWidget {
  const ScanLoyalApp({super.key});
  @override
  State<ScanLoyalApp> createState() => _ScanLoyalAppState();
}

final class _ScanLoyalAppState extends State<ScanLoyalApp> {
  late final _router = createRouter();
  @override
  Widget build(BuildContext context) => MaterialApp.router(
    title: 'HeyLane',
    debugShowCheckedModeBanner: false,
    theme: AppTheme.light(),
    darkTheme: AppTheme.dark(),
    themeMode: ThemeMode.light,
    routerConfig: _router,
    localizationsDelegates: const [
      AppLocalizations.delegate,
      GlobalMaterialLocalizations.delegate,
      GlobalWidgetsLocalizations.delegate,
      GlobalCupertinoLocalizations.delegate,
    ],
    supportedLocales: AppLocalizations.supportedLocales,
  );
}
