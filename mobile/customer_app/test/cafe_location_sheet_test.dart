import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';

class _Location extends UserLocationController {
  _Location(this.initial);
  final UserLocationState initial;
  @override
  UserLocationState build() => initial;
}

void main() {
  Future<void> openSheet(
    WidgetTester tester,
    UserLocationState state, {
    List<SavedUserLocation> matches = const [],
  }) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(() => _Location(state)),
          locationSearchProvider.overrideWith((ref, query) async => matches),
        ],
        child: MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () => showCafeLocationSheet(context),
                child: const Text('Open'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();
  }

  testWidgets('no saved location leaves the list blank without business data', (
    tester,
  ) async {
    await openSheet(tester, const UserLocationState());
    expect(find.text('Use my current location'), findsOneWidget);
    expect(find.text('Business locations'), findsNothing);
    expect(find.text('Last used location'), findsNothing);
    expect(find.byType(TextField), findsOneWidget);
    expect(find.byType(ListTile), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('shows the actual last known user location', (tester) async {
    await openSheet(
      tester,
      UserLocationState(
        location: SavedUserLocation(
          latitude: 20,
          longitude: 85,
          area: 'User area',
          city: 'User city',
          updatedAt: DateTime(2026),
          accuracy: 20,
        ),
      ),
    );
    expect(find.text('Last used location'), findsOneWidget);
    expect(find.text('User area, User city'), findsOneWidget);
    expect(find.text('Business locations'), findsNothing);
    await tester.tap(find.byTooltip('Close'));
    await tester.pumpAndSettle();
    expect(find.text('Choose your location'), findsNothing);
  });

  testWidgets('reports an approximate reading and offers precise settings', (
    tester,
  ) async {
    await openSheet(
      tester,
      UserLocationState(
        fresh: true,
        location: SavedUserLocation(
          latitude: 20,
          longitude: 85,
          area: 'Uncertain area',
          city: 'Reported city',
          updatedAt: DateTime(2026),
          accuracy: 1500,
          reducedAccuracy: true,
        ),
      ),
    );
    expect(find.text('Approximate location'), findsOneWidget);
    expect(find.text('Enable precise location'), findsOneWidget);
    expect(find.text('Estimated accuracy: 1500 m'), findsOneWidget);
    expect(find.text('Reported city'), findsOneWidget);
    expect(find.textContaining('Uncertain area'), findsNothing);
  });
  testWidgets('applies a named search result to the saved location', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final match = SavedUserLocation(
      latitude: 20,
      longitude: 85,
      area: 'Example Park',
      city: 'Example City',
      updatedAt: DateTime(2026),
      isManual: true,
    );
    await openSheet(tester, const UserLocationState(), matches: [match]);
    await tester.enterText(find.byType(TextField), 'Example Park');
    await tester.pump();
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
    await tester.tap(find.text(match.label));
    await tester.pumpAndSettle();
    expect(find.text('Choose your location'), findsNothing);
    final prefs = await SharedPreferences.getInstance();
    final stored = SavedUserLocation.parse(
      prefs.getString(UserLocationController.storageKey),
    );
    expect(stored?.label, match.label);
    expect(stored?.isManual, isTrue);
  });
}
