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
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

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
  bool hourlySoldOut = false;
  bool changePriceOnReserve = false;
  int holdsCreated = 0;
  int hourlyAvailabilityRequests = 0;

  setUp(() {
    quotes.clear();
    bookings.clear();
    noCategories = failLoad = failBook = hourlyEnabled = hourlySoldOut = changePriceOnReserve = false;
    holdsCreated = 0;
    hourlyAvailabilityRequests = 0;
    runtime = OwnerPreviewRuntime();
    OwnerPreviewRuntime.current = runtime;
    runtime.transport = (method, path, query, data) async {
      if (path == '/public/hotels/properties/business-a/rooms') {
        expect(query?['branchId'], 'branch-a');
        if (failLoad) throw StateError('Room catalog unavailable');
        return {
          'id': 'property-a',
          'checkInTime': '14:00',
          'checkOutTime': '11:00',
          'bookingRules': {
            'coupleFriendly': true,
            'petPolicy': 'Ask the hotel before bringing a pet',
            'localIdAllowed': true,
            'minGuestAge': 18,
            'houseRules': 'Quiet hours after 10 PM',
            'cancellation': {'freeUntilHours': 6},
          },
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
                  'mediaAssets': [
                    {'url': 'asset:assets/cafe/banner-1.jpg'},
                    {'url': 'asset:assets/cafe/banner-2.jpg'},
                  ],
                  'rooms': [
                    {'id': '$name-room', 'number': number},
                    {'id': '$name-second-room', 'number': '$number-B'},
                  ],
                },
          ],
        };
      }
      if (path == '/public/hotels/property-a/hourly-availability') {
        hourlyAvailabilityRequests++;
        expect(query?['roomCount'], 1);
        expect(query?['roomTypeId'], anyOf('Garden', 'Ocean'));
        return {'slots': [if (!hourlySoldOut) for (final time in ['09:00', '10:00', '13:30']) {'checkInTime': time}]};
      }
      if (path == '/public/hotels/property-a/quotes') {
        quotes.add(Map<String, dynamic>.from(data as Map));
        return {
          'quoteId': 'quote-a',
          'signature': 'signature-a',
          'subtotal': 4000,
          'taxTotal': 480,
          'grandTotal': changePriceOnReserve ? 4600 : 4480,
          if (data['stayMode'] == 'HOURLY') 'hourlySchedule': {'checkOutLocal': '${data['checkIn']} 13:00'},
          'property': {'id': 'property-a'},
        };
      }
      if (path == '/customer/hotel/holds') {
        holdsCreated++;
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
    bool profile = false,
    double textScale = 1,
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
          diningApiProvider.overrideWithValue(api),
          customerActivityTrackerProvider.overrideWithValue(_Tracker()),
        ],
        child: MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(textScale)),
            child: child!,
          ),
          darkTheme: ThemeData.dark(),
          themeMode: dark ? ThemeMode.dark : ThemeMode.light,
          home: Scaffold(
            body: Builder(
              builder: (context) {
                return TextButton(
                  onPressed: () => Navigator.of(context).push<void>(
                    MaterialPageRoute(
                      builder: (_) => profile ? Stack(
                        children: [
                          Navigator(
                            onGenerateRoute: (_) => MaterialPageRoute<void>(
                              builder: (_) => const PlacePageScreen(
                                businessId: 'business-a',
                                branchId: 'branch-a',
                                businessType: 'HOTEL',
                                placeName: 'Kar Hotel',
                                address: 'Bhadrak',
                                previewProfile: {},
                              ),
                            ),
                          ),
                          HeyLaneFloatingTabBar(
                            activeTab: HeyLaneTab.home,
                            onTabSelected: (_) {},
                          ),
                        ],
                      ) : const HotelRoomsSelectionScreen(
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

  Future<void> scrollToRoom(WidgetTester tester, Finder target) async {
    final browser = find.byKey(const PageStorageKey('hotel-room-browser'));
    await tester.scrollUntilVisible(
      target,
      160,
      scrollable: find.descendant(of: browser, matching: find.byType(Scrollable)).first,
    );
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

      final continueButton = find.widgetWithText(FilledButton, 'Continue to Book');
      expect(
        tester
            .widget<FilledButton>(continueButton)
            .style
            ?.backgroundColor
            ?.resolve({}),
        dark ? HeyLaneAppearance.darkAccent : HeyLaneColors.emeraldDark,
      );
      await tapVisible(tester, find.widgetWithText(ChoiceChip, 'Ocean Stay'));
      final card = find.byKey(const ValueKey('hotel-room-Ocean'));
      expect(tester.getSize(card).width, 342);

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
      final garden = find.byKey(const ValueKey('hotel-room-Garden'));
      final ocean = find.byKey(const ValueKey('hotel-room-Ocean'));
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

  testWidgets('room cards show amenity names and prices with larger text on a small phone', (tester) async {
    hourlyEnabled = true;
    await show(tester, compact: true, textScale: 1.5);
    final room = find.byKey(const ValueKey('hotel-room-Garden'));
    await scrollToRoom(tester, room);
    final amenity = find.descendant(of: room, matching: find.text('Wi-Fi'));
    final name = find.descendant(of: room, matching: find.text('Garden Stay'));
    expect(name, findsOneWidget);
    expect(amenity, findsOneWidget);
    expect(find.descendant(of: room, matching: find.text('Full Day')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'room details, selection and checkout preserve stay and filters',
    (tester) async {
      await show(tester, compact: true);
      await tester.tap(find.text('2 Guests'));
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('More Adults'));
      await tester.tap(find.text('Apply'));
      await tester.pumpAndSettle();
      final stay = quotes.last;
      expect(getRoomRequest(stay)['adults'], 3);

      final ocean = find.byKey(const ValueKey('hotel-room-Ocean'));
      await tapVisible(tester, find.widgetWithText(ChoiceChip, 'Ocean Stay'));
      await tapVisible(tester, ocean);
      expect(find.text('Room Details'), findsOneWidget);
      expect(find.text('Ocean room description'), findsOneWidget);
      expect(getRoomRequest(quotes.last)['roomTypeId'], 'Ocean');
      expect(getRoomRequest(quotes.last)['adults'], 3);
      expect(quotes.last['checkIn'], stay['checkIn']);
      expect(quotes.last['checkOut'], stay['checkOut']);

      await tester.tap(find.text('Book Now'));
      await tester.pumpAndSettle();
      expect(find.text('Guest details'), findsOneWidget);
      expect(find.textContaining('3 adults'), findsOneWidget);
      expect(find.text('Primary Guest Information'), findsOneWidget);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('Room Details'), findsOneWidget);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(ocean, findsOneWidget);
      expect(
        find.byKey(const ValueKey('hotel-room-Garden')),
        findsNothing,
      );
      expect(find.text('3 Guests'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('room card opens its gallery, amenities, policies and hourly booking in a full screen', (tester) async {
    hourlyEnabled = true;
    await show(tester, profile: true);
    await tapVisible(tester, find.text('View Rooms'));
    final ocean = find.byKey(const ValueKey('hotel-room-Ocean'));
    await scrollToRoom(tester, ocean);
    await tester.tap(ocean);
    await tester.pumpAndSettle();
    expect(find.text('Room Details'), findsOneWidget);
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    expect(find.text('Ocean Stay'), findsOneWidget);
    expect(find.text('1 / 2'), findsOneWidget);
    await tester.drag(find.byType(PageView), const Offset(-320, 0));
    await tester.pumpAndSettle();
    expect(find.text('2 / 2'), findsOneWidget);
    await tester.tap(find.text('2 / 2'));
    await tester.pumpAndSettle();
    expect(find.text('Room photos'), findsOneWidget);
    expect(find.text('2 / 2'), findsOneWidget);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    final action = find.widgetWithText(FilledButton, 'Book Now');
    expect(tester.widget<FilledButton>(action).onPressed, isNull);
    await tapVisible(tester, find.text('10:00'));
    expect(quotes.last['checkInTime'], '10:00');
    expect(quotes.last['packHours'], 3);
    expect(getRoomRequest(quotes.last)['roomTypeId'], 'Ocean');
    expect(tester.widget<FilledButton>(action).onPressed, isNotNull);
    final details = find.byKey(const ValueKey('hotel-room-details'));
    await tester.scrollUntilVisible(find.text('Room Amenities'), 120, scrollable: find.descendant(of: details, matching: find.byType(Scrollable)).first);
    expect(find.text('Wi-Fi'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Cancellation Policy'), 120, scrollable: find.descendant(of: details, matching: find.byType(Scrollable)).first);
    await tapVisible(tester, find.text('Cancellation Policy'));
    expect(find.descendant(of: find.byType(AlertDialog), matching: find.textContaining('6 hours before check-in')), findsOneWidget);
    await tester.tap(find.text('Close'));
    await tester.pumpAndSettle();
    await tapVisible(tester, find.text('Book Now'));
    expect(find.text('Guest details'), findsOneWidget);
    expect(holdsCreated, 0);
    OwnerPreviewRuntime.current = null;
    await tester.enterText(find.widgetWithText(TextField, 'Guest Full Name *'), 'Detail Screen Guest');
    await tester.enterText(find.widgetWithText(TextField, 'Mobile Phone *'), '9999999999');
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pumpAndSettle();
    final reserveButton = find.text('Reserve Hourly Room');
    await tester.drag(find.byKey(const ValueKey('hotel-checkout')), const Offset(0, -450));
    await tester.pumpAndSettle();
    expect(reserveButton.hitTestable(), findsOneWidget);
    await tester.tap(reserveButton);
    await tester.pumpAndSettle();
    expect(find.text('TEST-STAY'), findsOneWidget);
    expect(holdsCreated, 1);
    expect(bookings.single['guestName'], 'Detail Screen Guest');
    expect(getRoomRequest(quotes.last)['roomTypeId'], 'Ocean');
    expect(quotes.last['checkInTime'], '10:00');
    expect(tester.takeException(), isNull);
  });

  testWidgets('catalog errors offer retry and no stale booking action', (
    tester,
  ) async {
    failLoad = true;
    await show(tester);
    expect(
      find.text('Could not load rooms for this property.'),
      findsOneWidget,
    );
    expect(find.text('Continue to Book'), findsNothing);
    failLoad = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('hotel-room-Garden')),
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
    expect(find.text('Continue to Book'), findsNothing);
    expect(quotes, isEmpty);
  });

  Future<void> reserve(WidgetTester tester, Pattern button) async {
    // The fixture supplies the room catalog over a test transport. Switch
    // out of owner-preview mode before exercising the customer reservation.
    OwnerPreviewRuntime.current = null;
    await tester.tap(find.text('Continue to Book'));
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
      await tester.tap(find.text('Hourly Stay'));
      await tester.pumpAndSettle();
      final action = find.widgetWithText(FilledButton, 'Continue to Book');
      expect(tester.widget<FilledButton>(action).onPressed, isNull);
      final requestsBeforeChoosing = hourlyAvailabilityRequests;
      await tapVisible(tester, find.text('10:00'));
      expect(hourlyAvailabilityRequests, requestsBeforeChoosing);
      await tapVisible(tester, find.byTooltip('Select Ocean Stay'));
      final shownQuote = quotes.last;
      expect(shownQuote['stayMode'], 'HOURLY');
      expect(shownQuote['packHours'], 3);
      expect(shownQuote['checkInTime'], '10:00');
      expect(shownQuote['checkOut'], shownQuote['checkIn']);
      expect(getRoomRequest(shownQuote)['roomTypeId'], 'Ocean');
      await tester.drag(find.byKey(const PageStorageKey('hotel-room-browser')), const Offset(0, 400));
      await tester.pumpAndSettle();
      expect(find.textContaining('13:00'), findsOneWidget);
      expect(tester.widget<FilledButton>(action).onPressed, isNotNull);

      await reserve(tester, 'Reserve Hourly Room');
      expect(quotes.last, shownQuote);
      expect(bookings.single['guestName'], 'Test Guest');
      expect(holdsCreated, 1);
      expect(find.text('TEST-STAY'), findsOneWidget);
    },
  );

  testWidgets('an unavailable room category clears the selected hourly quote', (tester) async {
    hourlyEnabled = true;
    await show(tester);
    await tester.tap(find.text('Hourly Stay'));
    await tester.pumpAndSettle();
    await tapVisible(tester, find.text('10:00'));
    expect(quotes.last['checkInTime'], '10:00');

    hourlySoldOut = true;
    await tapVisible(tester, find.byTooltip('Select Ocean Stay'));
    await tester.drag(find.byKey(const PageStorageKey('hotel-room-browser')), const Offset(0, 400));
    await tester.pumpAndSettle();
    expect(find.textContaining('No hourly times'), findsOneWidget);
    expect(tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Continue to Book')).onPressed, isNull);
    expect(holdsCreated, 0);
  });

  testWidgets('hotel profile opens a dedicated room list above the shared navigation bar', (tester) async {
    hourlyEnabled = true;
    await show(tester, profile: true);
    final profileRooms = find.byType(HotelRoomsSelectionScreen);
    expect(profileRooms, findsNothing);
    await tapVisible(tester, find.text('View Rooms'));
    expect(profileRooms, findsOneWidget);
    expect(find.byType(PlacePageScreen), findsNothing);
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    expect(find.descendant(of: profileRooms, matching: find.text('Hourly Stay')), findsOneWidget);
    expect(find.descendant(of: profileRooms, matching: find.text('Full Day Stay')), findsOneWidget);
    await tapVisible(tester, find.text('10:00'));
    expect(quotes.last['stayMode'], 'HOURLY');
    expect(quotes.last['checkInTime'], '10:00');
    await scrollToRoom(tester, find.byKey(const ValueKey('hotel-room-Garden')));
    expect(find.byKey(const ValueKey('hotel-room-Garden')), findsOneWidget);
    final selectOcean = find.byTooltip('Select Ocean Stay');
    await scrollToRoom(tester, selectOcean);
    await tester.tap(selectOcean);
    await tester.pumpAndSettle();
    expect(getRoomRequest(quotes.last)['roomTypeId'], 'Ocean');
    await tapVisible(tester, find.text('Continue to Book'));
    expect(find.descendant(of: profileRooms, matching: find.text('Guest details')), findsOneWidget);
    expect(find.descendant(of: profileRooms, matching: find.textContaining('13:00')), findsOneWidget);
    final editRoom = find.byTooltip('Change room').hitTestable();
    expect(editRoom, findsOneWidget);
    await tester.tap(editRoom);
    await tester.pumpAndSettle();
    expect(find.byKey(const PageStorageKey('hotel-room-browser')), findsOneWidget);
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    await tapVisible(tester, find.text('Continue to Book'));
    await tester.ensureVisible(find.widgetWithText(TextField, 'Guest Full Name *'));
    await tester.enterText(find.widgetWithText(TextField, 'Guest Full Name *'), 'Test Guest');
    await tester.ensureVisible(find.widgetWithText(TextField, 'Mobile Phone *'));
    await tester.enterText(find.widgetWithText(TextField, 'Mobile Phone *'), '9999999999');
    FocusManager.instance.primaryFocus?.unfocus();
    OwnerPreviewRuntime.current = null;
    await tester.pumpAndSettle();
    await tapVisible(tester, find.text('Reserve Hourly Room'));
    expect(find.descendant(of: profileRooms, matching: find.text('TEST-STAY')), findsOneWidget);
    expect(holdsCreated, 1);
    await tapVisible(tester, find.byTooltip('Back'));
    expect(find.byType(PlacePageScreen), findsOneWidget);
    expect(find.text('View Rooms'), findsOneWidget);
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('requires a fresh review when the price changes before booking', (tester) async {
    hourlyEnabled = true;
    await show(tester);
    await tester.tap(find.text('Hourly Stay'));
    await tester.pumpAndSettle();
    await tapVisible(tester, find.text('10:00'));
    changePriceOnReserve = true;
    await reserve(tester, 'Reserve Hourly Room');
    expect(holdsCreated, 0);
    expect(bookings, isEmpty);
    expect(find.text('Guest details'), findsOneWidget);
    expect(find.text('₹4,600'), findsOneWidget);
  });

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
