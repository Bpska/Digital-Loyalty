import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/superapp/superapp_root_screen.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

/// Entry point for the Unified Super Application (Grab Super-App DNA).
/// Combines Consumer Services, Merchant POS/ERP Mode, and Driver Partner Mode.
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );

  runApp(
    const ProviderScope(
      child: UnifiedSuperApp(),
    ),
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
