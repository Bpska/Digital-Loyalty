import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';

/// Entry point to launch the rebuilt HeyLane Customer App UI.
/// Run with:
///   flutter run -t lib/main_heylane.dart
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );

  runApp(const HeyLaneApp());
}

class HeyLaneApp extends StatelessWidget {
  const HeyLaneApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HeyLane',
      debugShowCheckedModeBanner: false,
      theme: HeyLaneTheme.lightTheme,
      home: const OpeningAnimationScreen(isReturningUser: false),
    );
  }
}
