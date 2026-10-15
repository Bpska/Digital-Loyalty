import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/explore/presentation/business_page_screen.dart';
import 'package:scanloyal_customer/features/explore/presentation/explore_list_screen.dart';
import 'package:scanloyal_customer/features/explore/presentation/explore_map_screen.dart';
import 'package:scanloyal_customer/features/explore/presentation/location_off_explore_screen.dart';

Widget _buildTestApp(Widget child) {
  return ProviderScope(
    child: MaterialApp(
      theme: AppTheme.lightTheme,
      home: child,
    ),
  );
}

void main() {
  group('Batch 5 — Explore & Merchants Screens', () {
    testWidgets('ExploreMapScreen renders header, search pill, and merchant cards',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2200);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_buildTestApp(const ExploreMapScreen()));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Explore Map'), findsOneWidget);
      expect(find.text('SAHEED NAGAR, BHUBANESWAR'), findsOneWidget);
      expect(find.text('List'), findsOneWidget);
      expect(find.text('Recentre'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('View Perks'), findsWidgets);
      expect(find.text('Route (3 min)'), findsWidgets);
    });

    testWidgets('ExploreListScreen renders city pill, search bar, and business feed',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_buildTestApp(const ExploreListScreen()));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Explore List'), findsOneWidget);
      expect(find.text('Bhubaneswar'), findsWidgets);
      expect(find.text('LIVE PERKS'), findsOneWidget);
      expect(find.text('Map'), findsOneWidget);
      expect(find.text('Cafés'), findsOneWidget);
      expect(find.text('Restaurants'), findsOneWidget);
      expect(find.textContaining('places nearby'), findsOneWidget);
      expect(find.textContaining('Spice Route Kitchen'), findsOneWidget);

      // Verify scroll to Masala Brew Café
      await tester.drag(find.byType(CustomScrollView), const Offset(0, -900));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.textContaining('Masala Brew Café'), findsWidgets);
    });

    testWidgets('BusinessPageScreen renders cover banner, loyalty pass, tabs, and check in CTA',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2600);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        _buildTestApp(
          const BusinessPageScreen(businessId: 'masala-brew-cafe'),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.textContaining('Masala Brew Café'), findsWidgets);
      expect(find.text('Cold Coffee Pass'), findsOneWidget);
      expect(find.text('340 pts available'), findsOneWidget);
      expect(find.text('Offers (3)'), findsOneWidget);
      expect(find.text('20% OFF'), findsWidgets);
      expect(find.text('Check in here'), findsOneWidget);

      // Tap Claim Offer
      final claimBtn = find.text('Claim Offer').first;
      await tester.tap(claimBtn);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Applied'), findsWidgets);
    });

    testWidgets('LocationOffExploreScreen renders explainer, action CTAs, and hubs',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_buildTestApp(const LocationOffExploreScreen()));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Location Off Explore'), findsOneWidget);
      expect(find.text('Location off'), findsOneWidget);
      expect(
        find.text('Turn on location to see places near you'),
        findsOneWidget,
      );
      expect(find.text('Turn on Location'), findsOneWidget);
      expect(find.text('Choose city instead'), findsOneWidget);
      expect(find.text('ODISHA & INDIA HUBS'), findsOneWidget);
      expect(find.text('Bhubaneswar'), findsWidgets);
      expect(find.text('Trending Spot'), findsOneWidget);
    });
  });
}
