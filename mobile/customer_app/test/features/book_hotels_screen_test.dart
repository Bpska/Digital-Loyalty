import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/hotel/data/fake_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/book_hotels_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/offers', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/hotel/detail/:hotelId', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    overrides: [
      hotelRepositoryProvider.overrideWithValue(FakeHotelRepository()),
    ],
    child: MaterialApp.router(
      theme: AppTheme.lightTheme,
      routerConfig: router,
    ),
  );
}

void main() {
  group('BookHotelsScreen (Flagship Hotel Reference UI & API)', () {
    testWidgets('renders top bar, search form card, and all filters properly', (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_wrap(const BookHotelsScreen()));
      await tester.pumpAndSettle();

      // Top Bar
      expect(find.text('Book Hotels'), findsOneWidget);
      expect(find.byIcon(Icons.favorite_border_rounded), findsOneWidget);

      // Search Card Stay Toggle
      expect(find.text('Long Stay'), findsOneWidget);
      expect(find.text('Hourly Stay'), findsOneWidget);

      // Location & Near Me
      expect(find.text('Near Me'), findsOneWidget);
      expect(find.byIcon(Icons.location_on_outlined), findsWidgets);

      // Room & Guests
      expect(find.text('1 Room • 2 Adults'), findsOneWidget);

      // Price Filters
      expect(find.text('Price Filter'), findsOneWidget);
      expect(find.text('₹100 - 1000'), findsOneWidget);
      expect(find.text('₹1001 - 2000'), findsOneWidget);
      expect(find.text('₹2001 - 3000'), findsOneWidget);
      expect(find.text('₹3001 - 5000'), findsOneWidget);

      // Search Hotels Action Button
      expect(find.text('Search Hotels'), findsOneWidget);
    });

    testWidgets('renders Flagship Hotels and Offers For You sections matching reference design', (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_wrap(const BookHotelsScreen()));
      await tester.pumpAndSettle();

      // Flagship Hotels
      expect(find.text('Flagship Hotels'), findsOneWidget);
      expect(find.textContaining('Lords'), findsOneWidget);
      expect(find.textContaining('treebo'), findsOneWidget);
      expect(find.textContaining('OYO'), findsOneWidget);

      // Offers For You
      expect(find.text('Offers For You'), findsOneWidget);
      expect(find.text('View All'), findsOneWidget);
      expect(find.text('Hotels'), findsOneWidget);
      expect(find.text('Bank Offers'), findsOneWidget);

      // Promo Banners
      expect(find.text('Flat 85% Off'), findsOneWidget);
      expect(find.text('Code: IXIDIWALI'), findsOneWidget);
      expect(find.text('RBL BANK'), findsOneWidget);
      expect(find.text('Flat 10% Off'), findsOneWidget);
    });

    testWidgets('renders live hotel properties through repository API and supports interactive filters', (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(_wrap(const BookHotelsScreen()));
      await tester.pumpAndSettle();

      // Live hotels header
      expect(find.text('Available Hotels & Stays'), findsOneWidget);

      // Verify properties loaded from repository
      expect(find.textContaining('The Oberoi Grand Palace & Spa'), findsOneWidget);
      expect(find.textContaining('View Rooms'), findsWidgets);

      // Interactive: Toggle Stay Type to Long Stay
      await tester.tap(find.text('Long Stay'));
      await tester.pumpAndSettle();

      // Interactive: Tap Near Me button
      await tester.tap(find.text('Near Me'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Location updated to Near Me'), findsOneWidget);

      // Interactive: Toggle Price Filter
      await tester.tap(find.text('₹2001 - 3000'));
      await tester.pumpAndSettle();

      // Interactive: Switch Offers Tab to Bank Offers
      await tester.tap(find.text('Bank Offers'));
      await tester.pumpAndSettle();
    });
  });
}

