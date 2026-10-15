import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/hotel/presentation/date_guest_picker_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stay_filters_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stays_results_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stays_search_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/home', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/hotel/search', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/hotel/date_guest_picker',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(path: '/hotel/filters', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/hotel/results', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/hotel/room-select/mayfair',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(path: '/explore/map', builder: (_, __) => const SizedBox()),
    ],
  );

  return MaterialApp.router(
    theme: AppTheme.lightTheme,
    routerConfig: router,
  );
}

void main() {
  group('Batch 9 — Stays & Hotel Search Screens', () {
    testWidgets(
      'StaysSearchScreen renders destination input, date/guest selectors, recent searches, and popular destinations',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const StaysSearchScreen()));
        await tester.pumpAndSettle();

        // 1. Header & coins
        expect(find.text('Stays Search'), findsOneWidget);
        expect(find.text('2,450 BP'), findsOneWidget);

        // 2. Search card inputs
        expect(find.text('Find verified stays'), findsOneWidget);
        expect(find.text('Where to?'), findsOneWidget);
        expect(find.text('Puri, Odisha'), findsOneWidget);
        expect(find.text('Sat 18 Oct – Mon 20 Oct'), findsOneWidget);
        expect(find.text('2 nights'), findsOneWidget);
        expect(find.text('1 room · 2 adults'), findsOneWidget);
        expect(find.textContaining('150 BP coins'), findsOneWidget);
        expect(find.text('Search stays'), findsOneWidget);

        // 3. Recent searches
        expect(find.text('Recent Searches'), findsOneWidget);
        expect(find.text('Puri · 2 Guests'), findsOneWidget);
        expect(find.text('Bhubaneswar · 1 Adult'), findsOneWidget);
        expect(find.text('Clear all'), findsOneWidget);

        // 4. Popular destinations & assurance
        expect(find.text('Popular Destinations'), findsOneWidget);
        expect(find.text('Puri'), findsWidgets);
        expect(find.text('Konark'), findsOneWidget);
        expect(find.text('Bhubaneswar'), findsWidgets);
        expect(find.text('Gopalpur'), findsOneWidget);

        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();
        expect(find.text('BharatPerks Stay Assurance'), findsOneWidget);
      },
    );

    testWidgets(
      'DateGuestPickerScreen renders interactive calendar, guest steppers, and sticky total summary',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const DateGuestPickerScreen()));
        await tester.pumpAndSettle();

        // 1. Header & context
        expect(find.text('Date & Guest Picker'), findsOneWidget);
        expect(find.text('Reset'), findsOneWidget);
        expect(find.text('Stay Duration & Party'), findsOneWidget);
        expect(find.text('2X Coins Active'), findsOneWidget);

        // 2. Presets
        expect(find.text('This weekend'), findsOneWidget);
        expect(find.text('Next weekend'), findsOneWidget);
        expect(find.text('Flexible (±2d)'), findsOneWidget);

        // 3. Calendar & selection
        expect(find.text('October 2026'), findsOneWidget);
        expect(find.textContaining('nights selected'), findsOneWidget);

        // 4. Steppers
        expect(find.text('Rooms & Guests'), findsOneWidget);
        expect(find.text('Rooms'), findsOneWidget);
        expect(find.text('Adults'), findsOneWidget);
        expect(find.text('Children'), findsOneWidget);
        expect(find.text('Child 1 age at check-out'), findsOneWidget);
        expect(find.text('7 years old'), findsOneWidget);

        // 5. Increment adults
        await tester.tap(find.byIcon(Icons.add_rounded).at(1));
        await tester.pumpAndSettle();
        expect(find.widgetWithText(SizedBox, '3'), findsOneWidget); // Adults changed to 3

        // 6. Sticky bottom button
        expect(find.text('TOTAL SELECTION'), findsOneWidget);
        expect(find.text('Apply Dates & Guests'), findsOneWidget);
      },
    );

    testWidgets(
      'StayFiltersScreen renders price range, star chips, policy toggles, amenities, and bottom action',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const StayFiltersScreen()));
        await tester.pumpAndSettle();

        // 1. Header
        expect(find.text('Filters'), findsOneWidget);
        expect(find.text('48 stays match your dates'), findsOneWidget);
        expect(find.text('Clear all'), findsOneWidget);

        // 2. Price range
        expect(find.text('Price per night'), findsOneWidget);
        expect(find.text('MINIMUM'), findsOneWidget);
        expect(find.text('MAXIMUM'), findsOneWidget);

        // 3. Star rating & Guest experience
        expect(find.text('Property Star Rating'), findsOneWidget);
        expect(find.text('4 Star'), findsOneWidget);
        expect(find.text('Guest Experience Rating'), findsOneWidget);
        expect(find.text('4.0+ (Very Good)'), findsOneWidget);

        // 4. Policies
        expect(find.text('Policies & BharatPerks Perks'), findsOneWidget);
        expect(find.text('Free cancellation'), findsOneWidget);
        expect(find.text('Pay at hotel'), findsOneWidget);
        expect(find.text('Couple friendly'), findsOneWidget);
        expect(find.text('Member 2X Coins'), findsOneWidget);

        // 5. Popular Amenities
        expect(find.text('Popular Amenities'), findsOneWidget);
        expect(find.text('Free Wi-Fi'), findsOneWidget);
        expect(find.text('Air Conditioning'), findsOneWidget);
        expect(find.text('Swimming Pool'), findsOneWidget);
        expect(find.text('Restaurant'), findsOneWidget);

        // 6. Action button
        expect(find.text('Apply Filters (48 Stays)'), findsOneWidget);
      },
    );

    testWidgets(
      'StaysResultsScreen renders summary bar, quick chips, hotel cards, pricing, and map view FAB',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const StaysResultsScreen(
              destination: 'Puri',
              dates: '18–20 Oct',
              guests: '2 adults · 1 room',
            ),
          ),
        );
        await tester.pumpAndSettle();

        // 1. Header & summary bar
        expect(find.text('Stays Results'), findsOneWidget);
        expect(find.text('Puri · 18–20 Oct · 2 adults · 1 room'), findsOneWidget);
        expect(find.text('Golden Beach area'), findsOneWidget);

        // 2. Filter bar & quick chips
        expect(find.text('Recommended'), findsOneWidget);
        expect(find.text('Filters'), findsOneWidget);
        expect(find.text('2'), findsOneWidget);
        expect(find.text('Near Beach'), findsOneWidget);
        expect(find.text('48 stays'), findsOneWidget);

        // 3. Member Banner
        expect(find.text('MEMBER SPECIAL'), findsOneWidget);
        expect(find.text('2X BOOST'), findsOneWidget);

        // 4. Hotel listings
        expect(find.text('Mayfair Heritage Resort & Spa'), findsOneWidget);
        expect(find.text('Sterling Puri Golden Sands'), findsOneWidget);
        expect(find.text('Perks Elite'), findsOneWidget);
        expect(find.text('Perks Plus'), findsOneWidget);
        expect(find.text('₹4,199'), findsOneWidget);
        expect(find.text('₹2,499'), findsOneWidget);

        // Drag to reveal card 3
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();
        expect(find.text('The Chariot Resort & Spa'), findsOneWidget);
        expect(find.text('₹1,899'), findsOneWidget);
        expect(find.text('View Deal'), findsWidgets);

        // 5. Map FAB
        expect(find.text('Map view'), findsOneWidget);
      },
    );
  });
}
