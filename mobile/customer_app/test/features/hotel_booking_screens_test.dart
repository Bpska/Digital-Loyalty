import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/hotel/data/fake_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/hotel/presentation/booking_confirmed_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/cancel_booking_sheet.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_detail_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/review_book_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/select_room_screen.dart';

class _TestHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    return _MockHttpClient();
  }
}

class _MockHttpClient extends Fake implements HttpClient {
  @override
  bool autoUncompress = true;

  @override
  Future<HttpClientRequest> getUrl(Uri url) async => _MockHttpClientRequest();
}

class _MockHttpClientRequest extends Fake implements HttpClientRequest {
  @override
  final HttpHeaders headers = _MockHttpHeaders();

  @override
  Future<HttpClientResponse> close() async => _MockHttpClientResponse();
}

class _MockHttpHeaders extends Fake implements HttpHeaders {
  @override
  void add(String name, Object value, {bool preserveHeaderCase = false}) {}

  @override
  void set(String name, Object value, {bool preserveHeaderCase = false}) {}
}

class _MockHttpClientResponse extends Fake implements HttpClientResponse {
  @override
  int get statusCode => 200;

  @override
  int get contentLength => _kTransparentImage.length;

  @override
  HttpClientResponseCompressionState get compressionState =>
      HttpClientResponseCompressionState.notCompressed;

  @override
  StreamSubscription<List<int>> listen(
    void Function(List<int> event)? onData, {
    Function? onError,
    void Function()? onDone,
    bool? cancelOnError,
  }) {
    return Stream<List<int>>.value(_kTransparentImage).listen(
      onData,
      onError: onError,
      onDone: onDone,
      cancelOnError: cancelOnError,
    );
  }
}

final Uint8List _kTransparentImage = Uint8List.fromList(<int>[
  0x89,
  0x50,
  0x4E,
  0x47,
  0x0D,
  0x0A,
  0x1A,
  0x0A,
  0x00,
  0x00,
  0x00,
  0x0D,
  0x49,
  0x48,
  0x44,
  0x52,
  0x00,
  0x00,
  0x00,
  0x01,
  0x00,
  0x00,
  0x00,
  0x01,
  0x08,
  0x06,
  0x00,
  0x00,
  0x00,
  0x1F,
  0x15,
  0xC4,
  0x89,
  0x00,
  0x00,
  0x00,
  0x0A,
  0x49,
  0x44,
  0x41,
  0x54,
  0x78,
  0x9C,
  0x63,
  0x00,
  0x01,
  0x00,
  0x00,
  0x05,
  0x00,
  0x01,
  0x0D,
  0x0A,
  0x2D,
  0xB4,
  0x00,
  0x00,
  0x00,
  0x00,
  0x49,
  0x45,
  0x4E,
  0x44,
  0xAE,
  0x42,
  0x60,
  0x82,
]);

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/home', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/hotel/results', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/hotel/detail/:hotelId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/hotel/room-select/:hotelId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/hotel/book/:roomId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/hotel/confirmed/:bookingId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(path: '/hotel/date-picker', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    overrides: [
      hotelRepositoryProvider.overrideWithValue(FakeHotelRepository()),
    ],
    child: MaterialApp.router(theme: AppTheme.lightTheme, routerConfig: router),
  );
}

void main() {
  setUpAll(() {
    HttpOverrides.global = _TestHttpOverrides();
  });

  group('Batch 10 — Hotel Room Selection & Booking Screens', () {
    testWidgets(
      'HotelDetailScreen renders hero photos, verified badges, amenities, policies, and sticky bottom bar',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const HotelDetailScreen()));
        await tester.pumpAndSettle();

        // 1. App bar & hotel identification
        expect(find.text('Hotel Detail'), findsOneWidget);
        expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
        expect(find.text('4-Star Premium'), findsOneWidget);
        expect(find.text('Perks Verified Stay'), findsOneWidget);
        expect(find.text('4.3'), findsWidgets);
        expect(find.text('Very Good'), findsWidgets);
        expect(find.text('(940 verified reviews)'), findsOneWidget);
        expect(find.text('#3 of 48 stays in Puri'), findsOneWidget);
        expect(find.text('View on map'), findsOneWidget);

        // 2. BharatPerks coin banner
        expect(find.text('Earn +220 Perks Coins'), findsOneWidget);
        expect(
          find.textContaining('120+ partnered Puri and Bhubaneswar'),
          findsOneWidget,
        );

        // 3. Scroll to stay highlights and popular amenities
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();

        expect(find.text('Stay Highlights'), findsOneWidget);
        expect(find.text('Sea Facing Rooms'), findsOneWidget);
        expect(find.text('Rooftop Infinity Pool'), findsOneWidget);
        expect(find.text('Popular Amenities'), findsOneWidget);
        expect(find.text('High-speed Wi-Fi'), findsOneWidget);
        expect(find.text('Air Conditioning'), findsOneWidget);
        expect(find.text('Swimming Pool'), findsOneWidget);
        expect(find.text('Multi-cuisine Diner'), findsOneWidget);
        expect(find.text('Show all 24 amenities'), findsOneWidget);

        // 4. Scroll to policies and ratings
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();

        expect(find.text('Hotel Policies'), findsOneWidget);
        expect(find.text('12:00 PM'), findsOneWidget);
        expect(find.text('11:00 AM'), findsOneWidget);
        expect(find.text('Guest Identification'), findsOneWidget);
        expect(find.text('Couple Policy'), findsOneWidget);
        expect(find.text('Child Policy'), findsOneWidget);
        expect(find.text('Guest Ratings'), findsOneWidget);
        expect(find.text('Cleanliness'), findsOneWidget);
        expect(find.text('Location'), findsOneWidget);
        expect(find.text('Staff'), findsOneWidget);
        expect(find.text('Value'), findsOneWidget);

        // 5. Sticky bottom bar & CTA
        expect(find.text('₹2,499'), findsOneWidget);
        expect(
          find.text('₹5,598 total incl. taxes (2 nights)'),
          findsOneWidget,
        );
        expect(find.text('Select room'), findsOneWidget);

        await tester.tap(find.text('Select room'));
        await tester.pumpAndSettle();
      },
    );

    testWidgets('SelectRoomScreen shows an empty state without room options', (
      tester,
    ) async {
      await tester.pumpWidget(
        _wrap(const SelectRoomScreen(hotelId: 'prop-001')),
      );
      await tester.pumpAndSettle();
      expect(
        find.text('No rooms are available for this hotel.'),
        findsOneWidget,
      );
    });

    testWidgets('ReviewBookScreen rejects an invalid room selection', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const ReviewBookScreen()));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Get current price'));
      await tester.pumpAndSettle();
      expect(
        find.text('Select a hotel room and rate plan first.'),
        findsOneWidget,
      );
      expect(find.text('Confirm booking'), findsNothing);
    });

    testWidgets('BookingConfirmedScreen requires a server booking ID', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const BookingConfirmedScreen()));
      await tester.pumpAndSettle();
      expect(find.text('No booking was selected.'), findsOneWidget);
      expect(find.text('Booking confirmed'), findsNothing);
    });

    testWidgets('CancelBookingSheet does not promise a made-up refund', (
      tester,
    ) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            hotelRepositoryProvider.overrideWithValue(FakeHotelRepository()),
          ],
          child: const MaterialApp(
            home: Scaffold(body: CancelBookingSheet(bookingId: 'booking-id')),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        find.textContaining('determined by the hotel policy'),
        findsOneWidget,
      );
      expect(find.text('Confirm cancellation'), findsOneWidget);
      expect(find.textContaining('Full Refund'), findsNothing);
    });
  });
}
