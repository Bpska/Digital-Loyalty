import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/dashboard/data/fake_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/customer_dashboard_screen.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_new_user_screen.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_skeleton_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/notifications', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/rewards', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/coupons', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/coupons/:id', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/loyalty-history', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/checkin', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    overrides: [
      dashboardRepositoryProvider.overrideWithValue(FakeDashboardRepository()),
    ],
    child: MaterialApp.router(
      theme: AppTheme.lightTheme,
      routerConfig: router,
    ),
  );
}

void main() {
  group('Batch 2 — Home & Dashboard Screens', () {
    testWidgets('CustomerDashboardScreen renders header, rewards, stamps, and offers', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const CustomerDashboardScreen()));
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();

      expect(find.text('Bhubaneswar'), findsOneWidget);
      expect(find.text('Cafés'), findsOneWidget);
      expect(find.text('2 rewards ready to use'), findsOneWidget);
      expect(find.text('My loyalty cards'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('Offers near you'), findsOneWidget);
      expect(find.text('Hotel Kalinga Residency, Puri'), findsOneWidget);
      expect(find.text('Recently visited'), findsOneWidget);
    });

    testWidgets('HomeNewUserScreen renders onboarding hero, value props, and scan CTA', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const HomeNewUserScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Hi Ananya'), findsOneWidget);
      expect(find.text('Start collecting rewards'), findsOneWidget);
      expect(find.text('Scan now'), findsOneWidget);
      expect(find.text('1. Visit shop'), findsOneWidget);
      expect(find.text('Offers near you'), findsOneWidget);
      expect(
        find.text('Supporting 240+ local businesses in Odisha'),
        findsOneWidget,
      );
    });

    testWidgets('HomeSkeletonScreen renders loading placeholders', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const HomeSkeletonScreen()));
      await tester.pump();

      expect(find.byType(HomeSkeletonScreen), findsOneWidget);
    });
  });
}
