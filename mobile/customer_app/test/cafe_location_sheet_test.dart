import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';

class _Location extends UserLocationController {
  _Location(this.initial);
  final UserLocationState initial;
  @override
  UserLocationState build() => initial;
}

void main() {
  Future<void> openSheet(WidgetTester tester, UserLocationState state) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [userLocationProvider.overrideWith(() => _Location(state))],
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
    expect(find.byType(TextField), findsNothing);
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
}
