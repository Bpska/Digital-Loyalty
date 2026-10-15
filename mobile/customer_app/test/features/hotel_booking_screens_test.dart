import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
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
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
  0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
  0x42, 0x60, 0x82,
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
      GoRoute(
        path: '/hotel/date-picker',
        builder: (_, __) => const SizedBox(),
      ),
    ],
  );

  return MaterialApp.router(
    theme: AppTheme.lightTheme,
    routerConfig: router,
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
        expect(find.text('₹5,598 total incl. taxes (2 nights)'), findsOneWidget);
        expect(find.text('Select room'), findsOneWidget);

        await tester.tap(find.text('Select room'));
        await tester.pumpAndSettle();
      },
    );

    testWidgets(
      'SelectRoomScreen renders subheader context, Elite banner, room cards, rate plans, and guarantee',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const SelectRoomScreen()));
        await tester.pumpAndSettle();

        // 1. Header & subheader context
        expect(find.text('Select Room'), findsOneWidget);
        expect(find.text('Hotel Kalinga Residency · Puri'), findsOneWidget);
        expect(find.text('18–20 Oct (2 nights)'), findsOneWidget);
        expect(find.text('2 adults, 1 room'), findsOneWidget);
        expect(find.text('Modify'), findsOneWidget);

        // 2. BharatPerks Elite callout & filter chips
        expect(find.text('BHARATPERKS ELITE'), findsOneWidget);
        expect(
          find.text('Free welcome drink & 2x coins applied on all room categories'),
          findsOneWidget,
        );
        expect(find.text('All Rooms (2)'), findsOneWidget);
        expect(find.text('Free Breakfast'), findsOneWidget);
        expect(find.text('Sea Facing'), findsOneWidget);
        await tester.drag(find.text('Sea Facing'), const Offset(-250, 0));
        await tester.pumpAndSettle();
        expect(find.text('Free Cancellation'), findsOneWidget);

        // 3. Deluxe Room card
        expect(find.text('Deluxe Room'), findsOneWidget);
        expect(find.text('Most Popular'), findsOneWidget);
        expect(find.text('280 sq.ft'), findsOneWidget);
        expect(find.text('1 King or 2 Twins'), findsOneWidget);
        expect(find.text('Free Wi-Fi'), findsWidgets);
        expect(find.text('Room Only'), findsWidgets);
        expect(find.text('With Breakfast'), findsOneWidget);
        expect(find.text('BEST VALUE'), findsOneWidget);
        expect(find.text('Non-Refundable Saver'), findsWidgets);
        expect(find.text('+220 Coins'), findsOneWidget);
        expect(find.text('+260 Coins'), findsOneWidget);

        // 4. Scroll down to Sea View Suite & Guarantee
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -900));
        await tester.pumpAndSettle();

        expect(find.text('Sea View Suite'), findsOneWidget);
        expect(find.text('Bay of Bengal View'), findsOneWidget);
        expect(find.text('420 sq.ft'), findsOneWidget);
        expect(find.text('Panoramic Balcony'), findsOneWidget);
        expect(find.text('With Breakfast & Sunset High Tea'), findsOneWidget);
        expect(find.text('RECOMMENDED'), findsOneWidget);

        // 5. Scroll down to Guarantee card
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -900));
        await tester.pumpAndSettle();

        expect(find.text('BharatPerks Stay Guarantee'), findsOneWidget);
        expect(find.text('100% Check-in Assured'), findsOneWidget);
        expect(find.text('Instant Coin Credit'), findsOneWidget);
        expect(
          find.text('Need special assistance? Contact Concierge (24x7)'),
          findsOneWidget,
        );

        // 6. Select CTA tap
        final selectButtons = find.text('Select');
        expect(selectButtons, findsWidgets);
        await tester.tap(selectButtons.first);
        await tester.pumpAndSettle();
      },
    );

    testWidgets(
      'ReviewBookScreen renders hold timer, guest inputs, preferences, price breakdown, and payment selection',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const ReviewBookScreen()));
        await tester.pumpAndSettle();

        // 1. Header & timer
        expect(find.text('Review & Book'), findsOneWidget);
        expect(find.text('Price held for this room'), findsOneWidget);
        expect(find.text('14:32'), findsOneWidget);

        // 2. Hotel & Room summary
        expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
        expect(find.text('Deluxe Room'), findsOneWidget);
        expect(find.text('Free Breakfast Included'), findsOneWidget);
        expect(find.text('Sat 18 Oct – Mon 20 Oct · 2 Nights'), findsOneWidget);

        // 3. Free Cancellation
        expect(find.text('Free Cancellation'), findsOneWidget);
        expect(
          find.textContaining('Full 100% refund to original payment source'),
          findsOneWidget,
        );

        // 4. Guest Details Form
        expect(find.text('Primary Guest Details'), findsOneWidget);
        expect(find.text('Booking for myself'), findsOneWidget);
        expect(find.text('Rajesh Mohapatra'), findsOneWidget);
        expect(find.text('+91 98765 43210'), findsOneWidget);
        expect(find.text('rajesh.m@gmail.com'), findsOneWidget);
        expect(find.text('Verified'), findsOneWidget);

        // 5. Scroll down to Preferences, Coupons, Price Breakdown
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -700));
        await tester.pumpAndSettle();

        expect(find.text('Stay Preferences'), findsOneWidget);
        expect(find.text('Estimated Arrival Time'), findsOneWidget);
        expect(find.text('Large Bed'), findsOneWidget);
        expect(find.text('Quiet Room'), findsOneWidget);
        expect(find.text('Early Check-in'), findsOneWidget);

        expect(find.text('Coupons & Offers'), findsOneWidget);
        expect(find.text('BPSTAY10'), findsOneWidget);
        expect(find.text('Applied ✓'), findsOneWidget);
        expect(find.text('+260 BharatPerks Coins'), findsOneWidget);

        expect(find.text('Price Breakdown'), findsOneWidget);
        expect(find.text('Total Base Price'), findsOneWidget);
        expect(find.text('₹5,798'), findsOneWidget);
        expect(find.text('Taxes & Fees (GST 12%)'), findsOneWidget);
        expect(find.text('₹696'), findsOneWidget);
        expect(find.text('Total Amount'), findsOneWidget);

        // 6. Scroll down to payment preferences & sticky bar
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();

        expect(find.text('Select Payment Preference'), findsOneWidget);
        expect(find.text('Pay Now (UPI, Card, NetBanking)'), findsOneWidget);
        expect(find.text('+50 Bonus Coins'), findsOneWidget);
        expect(find.text('Pay at Hotel'), findsOneWidget);
        expect(find.text('₹0 Due Today'), findsOneWidget);

        expect(find.text('₹6,494'), findsWidgets);
        expect(find.text('Proceed to Pay'), findsOneWidget);

        // Switch payment method to pay at hotel
        await tester.tap(find.text('Pay at Hotel'));
        await tester.pumpAndSettle();
        expect(find.text('Confirm Reservation'), findsOneWidget);

        // Tap CTA
        await tester.tap(find.text('Confirm Reservation'));
        await tester.pumpAndSettle();
      },
    );

    testWidgets(
      'BookingConfirmedScreen renders celebration header, reference ID, stay card, QR voucher, and policy actions',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const BookingConfirmedScreen()));
        await tester.pumpAndSettle();

        // 1. Header & celebration
        expect(find.text('Booking Confirmed'), findsOneWidget);
        expect(find.text('Reservation Assured'), findsOneWidget);
        expect(find.text('Booking Confirmed!'), findsOneWidget);
        expect(
          find.text('Your reservation at Hotel Kalinga Residency is locked in.'),
          findsOneWidget,
        );

        // 2. Reference ID Card
        expect(find.text('BOOKING REFERENCE ID'), findsOneWidget);
        expect(find.text('KR-24-10582'), findsOneWidget);
        expect(find.text('Confirmed & Assured'), findsOneWidget);

        // 3. Hotel Stay Details
        expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
        expect(find.text('Deluxe Room'), findsOneWidget);
        expect(find.text('Sat, 18 Oct'), findsOneWidget);
        expect(find.text('Mon, 20 Oct'), findsOneWidget);
        expect(find.text('TOTAL PAID AMOUNT'), findsOneWidget);
        expect(find.text('₹6,494'), findsOneWidget);
        expect(find.text('Paid via UPI'), findsOneWidget);

        // 4. Scroll down to QR voucher & quick actions
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -700));
        await tester.pumpAndSettle();

        expect(find.text('Zero-Wait Reception Check-in'), findsOneWidget);
        expect(find.text('Front Desk Fast-Track QR'), findsOneWidget);
        expect(find.text('KR-24-10582-BP'), findsOneWidget);

        expect(find.text('Add to Calendar'), findsOneWidget);
        expect(find.text('Directions'), findsOneWidget);
        expect(find.text('Call Hotel'), findsOneWidget);

        // 5. Scroll down to loyalty rewards and CTAs
        await tester.drag(find.byType(CustomScrollView), const Offset(0, -600));
        await tester.pumpAndSettle();

        expect(find.text('Earn 260 BharatPerks Points!'), findsOneWidget);
        expect(find.text('Tier: Gold Member'), findsOneWidget);
        expect(find.text('Important Check-in Guidelines'), findsOneWidget);
        expect(
          find.text('Free cancellation active until 17 Oct, 11:59 PM'),
          findsOneWidget,
        );
        expect(find.text('Download Booking PDF / Receipt'), findsOneWidget);
        expect(find.text('View on My Trips / Home'), findsOneWidget);
        expect(find.text('Cancel Booking'), findsOneWidget);
      },
    );

    testWidgets(
      'CancelBookingSheet renders refund calculator, cancellation reasons, and confirmation action',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.lightTheme,
            home: const Scaffold(
              body: CancelBookingSheet(bookingId: 'KR-24-10582'),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // 1. Header
        expect(find.text('Cancel Booking'), findsOneWidget);
        expect(
          find.text('Hotel Kalinga Residency · KR-24-10582 (18–20 Oct)'),
          findsOneWidget,
        );

        // 2. 100% Refund Banner
        expect(find.text('100% Full Refund: ₹6,494'), findsOneWidget);
        expect(
          find.textContaining('PhonePe UPI / rajesh@okaxis'),
          findsOneWidget,
        );
        expect(
          find.textContaining('Free cancellation active till Thu, 16 Oct'),
          findsOneWidget,
        );

        // 3. Reasons Selector
        expect(find.textContaining('Please let us know the reason'), findsOneWidget);
        expect(find.text('Required'), findsOneWidget);
        expect(
          find.text('Change of travel dates or itinerary'),
          findsOneWidget,
        );
        expect(find.text('Found a better deal / hotel'), findsOneWidget);
        expect(
          find.text('Personal emergency / health reasons'),
          findsOneWidget,
        );
        expect(find.text('Accidental or duplicate booking'), findsOneWidget);
        expect(find.text('Other reasons'), findsOneWidget);

        // 4. What happens next
        expect(find.text('What happens next'), findsOneWidget);
        expect(
          find.text(
            'Your reservation will be cancelled immediately at Hotel Kalinga Residency.',
          ),
          findsOneWidget,
        );

        // 5. Buttons
        expect(find.text('Confirm Cancellation'), findsOneWidget);
        expect(find.text('Keep Booking'), findsOneWidget);

        // Tap another reason
        await tester.tap(find.text('Found a better deal / hotel'));
        await tester.pumpAndSettle();
      },
    );
  });
}
