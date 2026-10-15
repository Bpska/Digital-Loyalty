import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/dev/presentation/screen_catalog_screen.dart';

Widget _wrap(Widget child) {
  return MaterialApp(
    home: child,
  );
}

void main() {
  setUp(() {
    TestWidgetsFlutterBinding.ensureInitialized();
  });

  group('Screen Catalog & Demo Navigation Hub Tests', () {
    testWidgets('ScreenCatalogScreen renders header stats, KPI bar, and screen list', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ScreenCatalogScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Screen Catalog & Demo Hub'), findsOneWidget);
      expect(find.text('63 Verified Stitch Screens • 13 Batches'), findsOneWidget);
      expect(find.text('Catalog Status'), findsOneWidget);
      expect(find.text('63 / 63 Completed'), findsOneWidget);
      expect(find.text('Screens'), findsOneWidget);
      expect(find.text('Batches'), findsOneWidget);
      expect(find.text('Passing'), findsOneWidget);

      // Verify category chips
      expect(find.widgetWithText(ChoiceChip, 'All'), findsOneWidget);
      expect(find.widgetWithText(ChoiceChip, 'Auth & Onboarding'), findsOneWidget);
      expect(find.widgetWithText(ChoiceChip, 'Home & Dashboards'), findsOneWidget);

      // Verify first screens rendered
      expect(find.text('Cancel Booking Sheet'), findsOneWidget);
      expect(find.text('#01'), findsOneWidget);
      expect(find.text('Offers Feed'), findsOneWidget);
      expect(find.text('#02'), findsOneWidget);
    });

    testWidgets('ScreenCatalogScreen search filters screens correctly', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ScreenCatalogScreen()));
      await tester.pumpAndSettle();

      // Search for "Payment"
      final searchField = find.byType(TextField);
      expect(searchField, findsOneWidget);

      await tester.enterText(searchField, 'Payment');
      await tester.pumpAndSettle();

      expect(find.text('Complete Payment'), findsOneWidget);
      expect(find.text('#48'), findsOneWidget);
      expect(find.text('/general/payment'), findsOneWidget);

      // Clear search
      final clearBtn = find.byIcon(Icons.clear);
      expect(clearBtn, findsOneWidget);
      await tester.tap(clearBtn);
      await tester.pumpAndSettle();

      expect(find.text('Cancel Booking Sheet'), findsOneWidget);
    });

    testWidgets('ScreenCatalogScreen category chip filters list', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ScreenCatalogScreen()));
      await tester.pumpAndSettle();

      // Tap "Auth & Onboarding" chip
      await tester.tap(find.widgetWithText(ChoiceChip, 'Auth & Onboarding'));
      await tester.pumpAndSettle();

      expect(find.text('Complete Your Profile'), findsOneWidget);
      expect(find.text('#03'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);
      expect(find.text('#05'), findsOneWidget);
      expect(find.text('OTP Verification'), findsOneWidget);
      expect(find.text('#23'), findsOneWidget);
      expect(find.text('Sign Up'), findsOneWidget);
      expect(find.text('#30'), findsOneWidget);

      // Reset filters button
      final resetBtn = find.text('Reset Filters');
      expect(resetBtn, findsOneWidget);
      await tester.tap(resetBtn);
      await tester.pumpAndSettle();

      expect(find.text('Cancel Booking Sheet'), findsOneWidget);
    });

    testWidgets('ScreenCatalogScreen copy route copies to clipboard', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ScreenCatalogScreen()));
      await tester.pumpAndSettle();

      final copyIcons = find.byIcon(Icons.copy_rounded);
      expect(copyIcons, findsWidgets);

      await tester.tap(copyIcons.first);
      await tester.pumpAndSettle();

      expect(find.textContaining('Route copied:'), findsOneWidget);
    });

    testWidgets('ScreenCatalogScreen tap Open button triggers launch', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ScreenCatalogScreen()));
      await tester.pumpAndSettle();

      final openBtns = find.text('Open');
      expect(openBtns, findsWidgets);

      await tester.tap(openBtns.first);
      await tester.pumpAndSettle();
    });
  });
}
