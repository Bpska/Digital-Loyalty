import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/trips/presentation/my_trips_screen.dart';
import 'package:scanloyal_customer/features/trips/presentation/trip_details_screen.dart';
import 'package:scanloyal_customer/features/trips/presentation/activity_feed_screen.dart';

// ─── Mock HTTP for network images ───────────────────────────────────────────

class _MockHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    final client = super.createHttpClient(context);
    return client;
  }
}

// ─── Router helper ───────────────────────────────────────────────────────────

GoRouter _router(Widget screen) => GoRouter(
      initialLocation: '/test',
      routes: [
        GoRoute(path: '/test', builder: (_, __) => screen),
        GoRoute(path: '/home', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/trips', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/hotel/search', builder: (_, __) => const Scaffold()),
        GoRoute(
          path: '/hotel/trips/:tripId/cancel',
          builder: (_, __) => const Scaffold(),
        ),
        GoRoute(
          path: '/trips/:tripId',
          builder: (_, __) => const Scaffold(),
        ),
      ],
    );

Widget _wrap(Widget screen) => MaterialApp.router(
      routerConfig: _router(screen),
    );

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

void main() {
  HttpOverrides.global = _MockHttpOverrides();

  // ── MyTripsScreen ──────────────────────────────────────────────────────────

  group('MyTripsScreen', () {
    testWidgets('renders app bar with title', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('My Trips'), findsOneWidget);
    });

    testWidgets('shows three tab labels', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('Upcoming'), findsOneWidget);
      expect(find.text('Completed'), findsOneWidget);
      expect(find.text('Cancelled'), findsOneWidget);
    });

    testWidgets('upcoming view renders hotel name', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
    });

    testWidgets('upcoming view shows stay dates', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('Sat, 18 Oct – Mon, 20 Oct'), findsOneWidget);
    });

    testWidgets('upcoming view shows total amount', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('₹6,494'), findsOneWidget);
    });

    testWidgets('upcoming view shows BP coins callout', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('+260 BP Coins'), findsOneWidget);
    });

    testWidgets('switching to Completed tab shows past stays', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      await tester.tap(find.text('Completed'));
      await tester.pumpAndSettle();
      expect(find.text('Past Stays'), findsOneWidget);
      expect(find.text('Mayfair Heritage Resort, Puri'), findsOneWidget);
    });

    testWidgets('switching to Cancelled tab shows empty state', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      await tester.tap(find.text('Cancelled'));
      await tester.pumpAndSettle();
      expect(find.text('No cancelled bookings'), findsOneWidget);
    });

    testWidgets('assurance banner is always visible', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.textContaining('BHARATPERKS STAY ASSURANCE'), findsOneWidget);
    });

    testWidgets('renders View Voucher & QR button', (tester) async {
      await tester.pumpWidget(_wrap(const MyTripsScreen()));
      await tester.pump();
      expect(find.text('View Voucher & QR'), findsOneWidget);
    });
  });

  // ── TripDetailsScreen ──────────────────────────────────────────────────────

  group('TripDetailsScreen', () {
    testWidgets('renders app bar title', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Trip Details'), findsOneWidget);
    });

    testWidgets('shows hotel name in hero card', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
    });

    testWidgets('displays booking reference', (tester) async {
      await tester.pumpWidget(
          _wrap(const TripDetailsScreen(tripId: 'KR-24-10582')));
      await tester.pump();
      expect(find.text('KR-24-10582'), findsWidgets);
    });

    testWidgets('shows check-in date', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Sat, 18 Oct 2023'), findsOneWidget);
    });

    testWidgets('shows check-out date', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Mon, 20 Oct 2023'), findsOneWidget);
    });

    testWidgets('shows room name', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Deluxe Sea-Facing Room'), findsOneWidget);
    });

    testWidgets('renders Fast-Track Check-in section', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Fast-Track Check-in'), findsOneWidget);
    });

    testWidgets('renders Offline Ready chip', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('Offline Ready'), findsOneWidget);
    });

    testWidgets('shows loyalty perk coins', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.text('+260 BharatPerks Coins'), findsOneWidget);
    });

    testWidgets('renders price summary section', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      // scroll to price summary
      await tester.dragFrom(
          tester.getCenter(find.byType(SingleChildScrollView)), const Offset(0, -400));
      await tester.pump();
      expect(find.text('Price Summary'), findsOneWidget);
    });

    testWidgets('copy reference button exists', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      expect(find.byIcon(Icons.content_copy_outlined), findsOneWidget);
    });

    testWidgets('tapping copy shows check icon', (tester) async {
      await tester.pumpWidget(_wrap(const TripDetailsScreen()));
      await tester.pump();
      await tester.tap(find.byIcon(Icons.content_copy_outlined));
      await tester.pump();
      expect(find.byIcon(Icons.check), findsOneWidget);
      await tester.pump(const Duration(seconds: 4));
    });
  });

  // ── ActivityFeedScreen ─────────────────────────────────────────────────────

  group('ActivityFeedScreen', () {
    Future<void> pumpFeed(WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });
      await tester.pumpWidget(_wrap(const ActivityFeedScreen()));
      await tester.pump();
    }

    testWidgets('renders app bar title', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Activity History'), findsOneWidget);
    });

    testWidgets('shows All filter chip as active', (tester) async {
      await pumpFeed(tester);
      expect(find.text('All'), findsOneWidget);
    });

    testWidgets('renders all 5 filter categories', (tester) async {
      await pumpFeed(tester);
      expect(find.text('All'), findsOneWidget);
      expect(find.text('Visits'), findsOneWidget);
      expect(find.text('Orders'), findsOneWidget);
      expect(find.text('Points'), findsOneWidget);
      expect(find.text('Bookings'), findsOneWidget);
    });

    testWidgets('renders monthly stats card', (tester) async {
      await pumpFeed(tester);
      expect(find.text('October 2023'), findsOneWidget);
      expect(find.text('Cycle Summary'), findsOneWidget);
    });

    testWidgets('shows today date header', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Today, 14 Oct'), findsOneWidget);
    });

    testWidgets('shows yesterday date header', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Yesterday, 13 Oct'), findsOneWidget);
    });

    testWidgets('hotel booking card is rendered', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Hotel Booking Confirmed'), findsOneWidget);
    });

    testWidgets('reward redeemed card is rendered', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Reward Redeemed'), findsOneWidget);
    });

    testWidgets('dine-in order card is rendered', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Dine-in Order #A112'), findsOneWidget);
    });

    testWidgets('check-in approved card is rendered', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Check-in Approved'), findsOneWidget);
    });

    testWidgets('coin credit card is rendered (yesterday)', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Cashback Coins Credited'), findsOneWidget);
    });

    testWidgets('store visit card is rendered (yesterday)', (tester) async {
      await pumpFeed(tester);
      expect(find.text('Store Visit'), findsOneWidget);
    });

    testWidgets('filtering by Bookings shows only hotel card', (tester) async {
      await pumpFeed(tester);
      await tester.tap(find.text('Bookings'));
      await tester.pumpAndSettle();
      expect(find.text('Hotel Booking Confirmed'), findsOneWidget);
      expect(find.text('Dine-in Order #A112'), findsNothing);
    });

    testWidgets('filtering by Orders shows dine-in card', (tester) async {
      await pumpFeed(tester);
      await tester.tap(find.text('Orders'));
      await tester.pumpAndSettle();
      expect(find.text('Dine-in Order #A112'), findsOneWidget);
      expect(find.text('Hotel Booking Confirmed'), findsNothing);
    });

    testWidgets('filtering by Points shows coins credited card', (tester) async {
      await pumpFeed(tester);
      await tester.tap(find.text('Points'));
      await tester.pumpAndSettle();
      expect(find.text('Cashback Coins Credited'), findsOneWidget);
      expect(find.text('Hotel Booking Confirmed'), findsNothing);
    });

    testWidgets('download statement button is rendered', (tester) async {
      await pumpFeed(tester);
      expect(find.textContaining('Download October Statement'), findsOneWidget);
    });
  });
}
