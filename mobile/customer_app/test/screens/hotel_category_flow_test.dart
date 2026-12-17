import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_suite.dart';

class _SignedOut extends SessionController {
  @override
  AuthSession? build() => null;
}

void main() {
  late OwnerPreviewRuntime runtime;
  final reads = <Map<String, dynamic>>[];
  final bookings = <Map<String, dynamic>>[];
  bool empty = false;
  bool noCategories = false;
  bool failBook = false;
  bool failLoad = false;
  setUp(() {
    empty = false;
    noCategories = false;
    failBook = false;
    failLoad = false;
    reads.clear();
    bookings.clear();
    runtime = OwnerPreviewRuntime();
    OwnerPreviewRuntime.current = runtime;
    runtime.transport = (method, path, query, data) async {
      if (method == 'GET') {
        if (failLoad) throw StateError('Dummy read failure');
        reads.add(Map<String, dynamic>.from(query ?? {}));
        return {
          'id': 'property-a',
          'businessId': 'business-a',
          'roomTypes': noCategories
              ? []
              : [
                  for (final category in ['Garden', 'Ocean'])
                    {
                      'id': category,
                      'name': '$category Stay',
                      'basePrice': 2000,
                      'description': 'Saved category',
                      'bedType': 'King',
                      'sizeSqft': 300,
                      'availableCount': empty ? 0 : 1,
                      'canBook': !empty,
                      'rooms': empty
                          ? []
                          : [
                              {
                                'id': '$category-room',
                                'propertyId': 'property-a',
                                'roomTypeId': category,
                                'number': category == 'Garden' ? '101' : '201',
                                'floor': '1',
                              },
                              {
                                'id': 'foreign',
                                'propertyId': 'other-property',
                                'roomTypeId': category,
                                'number': '999',
                              },
                            ],
                    },
                ],
        };
      }
      if (failBook) throw StateError('Dummy connection failure');
      bookings.add(Map<String, dynamic>.from(data as Map));
      return {
        'id': 'saved-booking',
        'bookingNumber': 'DUMMY-BOOKED',
        'guestName': 'Dummy Guest',
        'checkIn': data['checkIn'],
        'checkOut': data['checkOut'],
        'grandTotal': 4000,
        'status': 'CONFIRMED',
      };
    };
  });
  tearDown(() => OwnerPreviewRuntime.current = null);

  Future<void> show(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [sessionControllerProvider.overrideWith(_SignedOut.new)],
        child: const MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: HotelBookingSuite(
                businessId: 'business-a',
                propertyName: 'Dummy Hotel',
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'categories first; each saved category opens only its own hotel rooms and Back preserves stay',
    (tester) async {
      await show(tester);
      expect(find.text('Choose a room category'), findsOneWidget);
      expect(find.text('Room 101'), findsNothing);
      expect(find.text('Primary Guest Information'), findsNothing);
      final stay = Map<String, dynamic>.from(reads.last);
      await tester.tap(find.byKey(const ValueKey('category-Garden')));
      await tester.pumpAndSettle();
      expect(find.text('Room 101'), findsOneWidget);
      expect(find.text('Room 201'), findsNothing);
      expect(find.text('Room 999'), findsNothing);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('category-Ocean')));
      await tester.pumpAndSettle();
      expect(find.text('Room 201'), findsOneWidget);
      expect(find.text('Room 101'), findsNothing);
      expect(
        find.textContaining('${stay['checkIn']} – ${stay['checkOut']}'),
        findsOneWidget,
      );
      expect(find.textContaining('2 adults'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );
  testWidgets(
    'empty selected category has a clear message and no booking action',
    (tester) async {
      empty = true;
      await show(tester);
      await tester.tap(find.byKey(const ValueKey('category-Garden')));
      await tester.pumpAndSettle();
      expect(find.textContaining('No rooms are available'), findsOneWidget);
      expect(find.text('View category & continue'), findsNothing);
      await tester.pumpWidget(const SizedBox());
    },
  );
  testWidgets(
    'changing guests refreshes availability and category navigation retains the count',
    (tester) async {
      await show(tester);
      await tester.tap(find.byIcon(Icons.add).first);
      await tester.pumpAndSettle();
      expect(reads.last['adults'], 3);
      await tester.tap(find.byKey(const ValueKey('category-Garden')));
      await tester.pumpAndSettle();
      expect(find.textContaining('3 adults'), findsOneWidget);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('3 Adults'), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('category-Ocean')));
      await tester.pumpAndSettle();
      expect(find.textContaining('3 adults'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    },
  );
  testWidgets('category load errors offer retry without showing another hotel', (tester) async {
    failLoad = true; await show(tester);
    expect(find.text('Retry'), findsOneWidget);
    expect(find.text('Garden Stay'), findsNothing);
    failLoad = false; await tester.tap(find.text('Retry')); await tester.pumpAndSettle();
    expect(find.text('Garden Stay'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('no configured categories keeps the existing empty state', (
    tester,
  ) async {
    noCategories = true;
    await show(tester);
    expect(
      find.text('No room categories published yet for this property.'),
      findsOneWidget,
    );
    expect(find.text('Primary Guest Information'), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
  Future<void> chooseAndFill(WidgetTester tester) async {
    await tester.tap(find.byKey(const ValueKey('category-Ocean')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('View category & continue'));
    await tester.pumpAndSettle();
    // The existing room/category detail screen remains part of the booking flow.
    final book = find.text('Continue with this category');
    await tester.ensureVisible(book.first);
    await tester.tap(book.first);
    await tester.pumpAndSettle();
    await tester.ensureVisible(
      find.widgetWithText(TextField, 'Guest Full Name *'),
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Guest Full Name *'),
      'Dummy Guest',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Mobile Phone *'),
      '9999999999',
    );
    await tester.ensureVisible(find.text('Reserve Room (Pay at Hotel)'));
  }

  testWidgets('booking submits the selected saved category and retained stay', (
    tester,
  ) async {
    await show(tester);
    final stay = Map<String, dynamic>.from(reads.last);
    await chooseAndFill(tester);
    await tester.tap(find.text('Reserve Room (Pay at Hotel)'));
    await tester.pumpAndSettle();
    expect(bookings.single['roomTypeId'], 'Ocean');
    expect(bookings.single['checkIn'], stay['checkIn']);
    expect(bookings.single['adults'], 2);
    expect(bookings.single['roomsCount'], 1);
    expect(find.textContaining('DUMMY-BOOKED'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('server failure never fabricates a booking confirmation', (
    tester,
  ) async {
    failBook = true;
    await show(tester);
    await chooseAndFill(tester);
    await tester.tap(find.text('Reserve Room (Pay at Hotel)'));
    await tester.pumpAndSettle();
    expect(bookings, isEmpty);
    expect(find.textContaining('could not be confirmed'), findsOneWidget);
    expect(find.text('Reserve Room (Pay at Hotel)'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}
