import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

class _SignedOut extends SessionController {
  @override
  AuthSession? build() => null;
}

class _Tracker implements CustomerActivityTracker {
  @override
  dynamic noSuchMethod(Invocation invocation) => Future<void>.value();
}

void main() {
  late OwnerPreviewRuntime runtime;
  final quotes = <Map<String, dynamic>>[];
  final bookings = <Map<String, dynamic>>[];
  bool noCategories = false;
  bool failLoad = false;
  bool failBook = false;
  bool hourlyEnabled = false;

  setUp(() {
    quotes.clear();
    bookings.clear();
    noCategories = failLoad = failBook = hourlyEnabled = false;
    runtime = OwnerPreviewRuntime();
    OwnerPreviewRuntime.current = runtime;
    runtime.transport = (method, path, query, data) async {
      if (path == '/public/hotels/properties/business-a/rooms') {
        expect(query?['branchId'], 'branch-a');
        if (failLoad) throw StateError('Room catalog unavailable');
        return {
          'id': 'property-a',
          'hourlyStayConfigs': [
            if (hourlyEnabled)
              {
                'enabled': true,
                'packHours': 3,
                'tariffRate': 900,
                'checkInWindowStart': '09:00',
                'checkInWindowEnd': '18:00',
              },
          ],
          'roomTypes': [
            if (!noCategories)
              for (final (name, number) in [
                ('Garden', '101'),
                ('Ocean', '201'),
              ])
                {
                  'id': name,
                  'name': '$name Stay',
                  'basePrice': 2000,
                  'description': '$name room description',
                  'bedType': 'King',
                  'sizeSqft': 300,
                  'ratePlans': [
                    {'ratePlanId': '$name-plan'},
                  ],
                  'amenities': [
                    {'name': 'Wi-Fi'},
                  ],
                  'rooms': [
                    {'id': '$name-room', 'number': number},
                  ],
                },
          ],
        };
      }
      if (path == '/public/hotels/property-a/quotes') {
        quotes.add(Map<String, dynamic>.from(data as Map));
        return {
          'quoteId': 'quote-a',
          'signature': 'signature-a',
          'subtotal': 4000,
          'taxTotal': 480,
          'grandTotal': 4480,
          'property': {'id': 'property-a'},
        };
      }
      if (path == '/customer/hotel/holds') {
        expect(data['quoteId'], 'quote-a');
        expect(data['signature'], 'signature-a');
        return {
          'holdId': 'hold-a',
          'propertyId': 'property-a',
          'grandTotal': 4480,
        };
      }
      if (path == '/customer/hotel/holds/hold-a/confirm') {
        if (failBook) throw StateError('Reservation unavailable');
        bookings.add(Map<String, dynamic>.from(data as Map));
        return {
          'id': 'booking-a',
          'bookingNumber': 'TEST-STAY',
          'status': 'CONFIRMED',
          'paymentMode': 'PAY_AT_HOTEL',
          'grandTotal': 4480,
        };
      }
      throw StateError('Unexpected request $method $path');
    };
  });

  tearDown(() {
    OwnerPreviewRuntime.current = null;
    ApiClient.workingBaseUrl = null;
    runtime.dispose();
  });

  Future<void> show(
    WidgetTester tester, {
    bool compact = false,
    bool dark = false,
  }) async {
    tester.view.physicalSize = compact
        ? const Size(320, 670)
        : const Size(390, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    const apiBase = 'https://hotel.example.test/api/v1';
    ApiClient.workingBaseUrl = apiBase;
    final dio = runtime.createDio()..options.baseUrl = apiBase;
    addTearDown(dio.close);
    final api = ApiClient(
      environment: AppEnvironment.devBackend(baseUrl: apiBase),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith(_SignedOut.new),
          hotelRepositoryProvider.overrideWithValue(NestHotelRepository(api)),
          customerActivityTrackerProvider.overrideWithValue(_Tracker()),
        ],
        child: MaterialApp(
          darkTheme: ThemeData.dark(),
          themeMode: dark ? ThemeMode.dark : ThemeMode.light,
          home: Scaffold(
            body: Builder(
              builder: (context) {
                return TextButton(
                  onPressed: () => Navigator.of(context).push<void>(
                    MaterialPageRoute(
                      builder: (_) => const HotelRoomsSelectionScreen(
                        businessId: 'business-a',
                        branchId: 'branch-a',
                        propertyName: 'Dummy Hotel',
                      ),
                    ),
                  ),
                  child: const Text('Open rooms'),
                );
              },
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open rooms'));
    await tester.pumpAndSettle();
  }

  Map<dynamic, dynamic> getRoomRequest(Map<String, dynamic> quote) =>
      (quote['rooms'] as List).single as Map;

  Future<void> tapVisible(WidgetTester tester, Finder target) async {
    await tester.ensureVisible(target);
    await tester.tap(target);
    await tester.pumpAndSettle();
  }

  for (final dark in [false, true]) {
    testWidgets('inset room widgets use ${dark ? 'dark' : 'light'} colors', (
      tester,
    ) async {
      await show(tester, dark: dark);
      final appearance = HeyLaneAppearance(dark);
      final search = find.byKey(const ValueKey('hotel-room-search'));
      expect(tester.getSize(search).width, 342);
      expect(
        tester.widget<TextField>(search).decoration?.fillColor,
        appearance.surface,
      );

      final continueButton = find.widgetWithText(FilledButton, 'Continue');
      expect(
        tester
            .widget<FilledButton>(continueButton)
            .style
            ?.backgroundColor
            ?.resolve({}),
        dark ? HeyLaneAppearance.darkAccent : HeyLaneColors.emeraldDark,
      );
      await tapVisible(tester, find.widgetWithText(ChoiceChip, 'Ocean Stay'));
      final card = find.byKey(const ValueKey('hotel-room-Ocean-room'));
      expect(tester.getSize(card).width, 288);

      await tester.tap(find.byIcon(Icons.calendar_month_outlined));
      await tester.pumpAndSettle();
      final datePicker = find.byType(DateRangePickerDialog);
      final theme = Theme.of(tester.element(datePicker));
      expect(theme.brightness, dark ? Brightness.dark : Brightness.light);
      expect(theme.colorScheme.surface, appearance.surface);
    });
  }

  testWidgets(
    'room grid filters by category and searches without altering the selection',
    (tester) async {
      await show(tester);
      final garden = find.byKey(const ValueKey('hotel-room-Garden-room'));
      final ocean = find.byKey(const ValueKey('hotel-room-Ocean-room'));
      expect(garden, findsOneWidget);
      expect(ocean, findsOneWidget);
      expect(find.text('Primary Guest Information'), findsNothing);
      await tapVisible(tester, find.widgetWithText(ChoiceChip, 'Ocean Stay'));
      expect(garden, findsNothing);
      expect(ocean, findsOneWidget);
      final search = find.byKey(const ValueKey('hotel-room-search'));
      await tester.enterText(search, 'does not exist');
      await tester.pumpAndSettle();
      expect(find.text('No rooms match your search.'), findsOneWidget);
      await tapVisible(tester, find.text('Clear filters'));
      expect(garden, findsOneWidget);
      expect(ocean, findsOneWidget);
      expect(getRoomRequest(quotes.last)['roomTypeId'], 'Garden');
    },
  );

  testWidgets(
    'room details, selection and checkout preserve stay and filters',
    (tester) async {
      await show(tester, compact: true);
      await tester.tap(find.byTooltip('More Adults'));
      await tester.pumpAndSettle();
      final stay = quotes.last;
      expect(getRoomRequest(stay)['adults'], 3);

      final ocean = find.byKey(const ValueKey('hotel-room-Ocean-room'));
      await tapVisible(tester, find.widgetWithText(ChoiceChip, 'Ocean Stay'));
      await tapVisible(tester, ocean);
      expect(find.text('Room details'), findsOneWidget);
      expect(find.text('Ocean room description'), findsOneWidget);
      expect(quotes.last, same(stay));
      await tester.tap(find.text('Select this room'));
      await tester.pumpAndSettle();
      expect(getRoomRequest(quotes.last)['roomTypeId'], 'Ocean');
      expect(getRoomRequest(quotes.last)['adults'], 3);
      expect(quotes.last['checkIn'], stay['checkIn']);
      expect(quotes.last['checkOut'], stay['checkOut']);

      await tester.tap(find.text('Continue'));
      await tester.pumpAndSettle();
      expect(find.text('Guest details'), findsOneWidget);
      expect(find.textContaining('3 adults'), findsOneWidget);
      expect(find.text('Primary Guest Information'), findsOneWidget);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(ocean, findsOneWidget);
      expect(
        find.byKey(const ValueKey('hotel-room-Garden-room')),
        findsNothing,
      );
      expect(find.text('3 Adults'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('catalog errors offer retry and no stale booking action', (
    tester,
  ) async {
    failLoad = true;
    await show(tester);
    expect(
      find.text('Could not load rooms for this property.'),
      findsOneWidget,
    );
    expect(find.text('Continue'), findsNothing);
    failLoad = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('hotel-room-Garden-room')),
      findsOneWidget,
    );
  });

  testWidgets('empty catalog hides the checkout action', (tester) async {
    noCategories = true;
    await show(tester);
    expect(
      find.text('No room categories published yet for this property.'),
      findsOneWidget,
    );
    expect(find.text('Continue'), findsNothing);
    expect(quotes, isEmpty);
  });

  Future<void> reserve(WidgetTester tester, Pattern button) async {
    // The fixture supplies the room catalog over a test transport. Switch
    // out of owner-preview mode before exercising the customer reservation.
    OwnerPreviewRuntime.current = null;
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Guest Full Name *'),
      'Test Guest',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Mobile Phone *'),
      '9999999999',
    );
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pumpAndSettle();
    await tapVisible(tester, find.textContaining(button));
  }

  testWidgets(
    'hourly selection reserves with the same dates and slot as its quote',
    (tester) async {
      hourlyEnabled = true;
      await show(tester);
      await tester.tap(find.text('Hourly · 3h'));
      await tester.pumpAndSettle();
      await tapVisible(tester, find.text('10:00'));
      await tapVisible(tester, find.byTooltip('Select Room 201'));
      final shownQuote = quotes.last;
      expect(shownQuote['stayMode'], 'HOURLY');
      expect(shownQuote['packHours'], 3);
      expect(shownQuote['checkInTime'], '10:00');
      expect(shownQuote['checkOut'], shownQuote['checkIn']);
      expect(getRoomRequest(shownQuote)['roomTypeId'], 'Ocean');

      await reserve(tester, 'Reserve Hourly Room');
      expect(quotes.last, shownQuote);
      expect(bookings.single['guestName'], 'Test Guest');
      expect(find.text('TEST-STAY'), findsOneWidget);
    },
  );

  testWidgets(
    'reservation failure keeps guest details and shows no confirmation',
    (tester) async {
      failBook = true;
      await show(tester);
      await reserve(tester, 'Reserve Room');
      expect(bookings, isEmpty);
      expect(find.text('Booking Confirmed!'), findsNothing);
      expect(find.text('Guest details'), findsOneWidget);
      expect(find.textContaining('Reserve Room'), findsOneWidget);
    },
  );
}
