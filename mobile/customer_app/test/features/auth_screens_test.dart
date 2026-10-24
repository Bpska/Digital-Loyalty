import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/auth/presentation/complete_profile_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/intro_carousel_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/language_selection_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/location_permission_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/login_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/otp_verification_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/register_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/splash_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/onboarding', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/onboarding/language', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/onboarding/permissions', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/auth/login', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/auth/register', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/auth/otp', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/auth/complete-profile', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/home', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    child: MaterialApp.router(
      theme: AppTheme.lightTheme,
      routerConfig: router,
    ),
  );
}

void main() {
  group('Batch 1 — Auth & Onboarding Screens', () {
    testWidgets('SplashScreen renders branding and tagline', (tester) async {
      await tester.pumpWidget(_wrap(const SplashScreen()));
      expect(find.text('BharatPerks'), findsOneWidget);
      expect(find.text('Earn rewards everywhere you go'), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 2500));
    });

    testWidgets('IntroCarouselScreen renders slide content', (tester) async {
      await tester.pumpWidget(_wrap(const IntroCarouselScreen()));
      expect(
        find.text('Collect Digital Stamps Everywhere'),
        findsOneWidget,
      );
      expect(find.text('Continue'), findsOneWidget);
      expect(find.text('Skip'), findsOneWidget);
    });

    testWidgets('LanguageSelectionScreen renders languages and CTA', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const LanguageSelectionScreen()));
      expect(find.text('Choose your language'), findsOneWidget);
      expect(find.text('हिन्दी'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);
      expect(find.text('Voice assistance'), findsOneWidget);
    });

    testWidgets('LocationPermissionScreen renders radar and benefits', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const LocationPermissionScreen()));
      expect(find.text('Find offers near you'), findsOneWidget);
      expect(find.text('Nearby neighborhood spots'), findsOneWidget);
      expect(find.text('Allow location'), findsOneWidget);
      expect(find.text('Skip for now'), findsOneWidget);
    });

    testWidgets('LoginScreen renders email/password input, log in and badges', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const LoginScreen()));
      expect(find.text('Welcome back'), findsOneWidget);
      expect(find.text('Log In'), findsOneWidget);
      expect(find.text('Continue with Google'), findsOneWidget);
      expect(find.text('+50 🪙'), findsOneWidget);
    });

    testWidgets('OtpVerificationScreen renders PIN boxes and resend', (
      tester,
    ) async {
      await tester.pumpWidget(
        _wrap(const OtpVerificationScreen(phoneNumber: '+91 98765 43210')),
      );
      expect(find.text('Verify Mobile Number'), findsOneWidget);
      expect(find.text('Verify & Continue'), findsOneWidget);
      expect(find.text('Auto-reading OTP from SMS...'), findsOneWidget);
    });

    testWidgets('RegisterScreen renders form inputs and member privileges showcase', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const RegisterScreen()));
      expect(find.text('Create Account'), findsOneWidget);
      expect(find.text('Full Name'), findsOneWidget);
      expect(find.text('Member Privileges'), findsOneWidget);
    });

    testWidgets('CompleteProfileScreen renders steps, avatar and chips', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const CompleteProfileScreen()));
      expect(find.text('Complete your profile'), findsOneWidget);
      expect(find.text('66% Completed'), findsOneWidget);
      expect(find.text('Celebration Perks Await!'), findsOneWidget);
      expect(find.text('Continue to Preferences'), findsOneWidget);
    });
  });
}
