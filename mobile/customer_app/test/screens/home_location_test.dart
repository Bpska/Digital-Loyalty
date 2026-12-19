import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

void main() {
  setUpAll(() async {
    await SvgAssetLoader(
      'assets/logo-layers/ribbon-symbol-emerald.svg',
    ).loadBytes(null);
  });

  testWidgets(
    'home reacts immediately to the detected area and revoked permission',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          userLocationProvider.overrideWith(_Location.new),
          nearbyControllerProvider.overrideWith(_Nearby.new),
        ],
      );
      final scroll = ScrollController();
      HeyLaneTab? selectedTab;
      bool? focusedLocation;
      final previousSelectTab = AppShellController.onSelectTab;
      AppShellController.onSelectTab =
          (tab, {categoryFilter, required focusLocation}) {
            selectedTab = tab;
            focusedLocation = focusLocation;
          };
      addTearDown(() => AppShellController.onSelectTab = previousSelectTab);
      addTearDown(container.dispose);
      addTearDown(scroll.dispose);
      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: MaterialApp(
            home: HomeScreen(scrollController: scroll, customerName: 'Ananya'),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Choose your location'), findsOneWidget);
      final location =
          container.read(userLocationProvider.notifier) as _Location;
      location.detect();
      await tester.pumpAndSettle();
      expect(find.text('Indiranagar, Bengaluru'), findsOneWidget);
      expect(find.text('Discover places around Indiranagar.'), findsOneWidget);
      await tester.tap(find.text('Indiranagar, Bengaluru').first);
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(ListTile, 'Indiranagar, Bengaluru'));
      await tester.pumpAndSettle();
      expect(selectedTab, HeyLaneTab.laneMaps);
      expect(focusedLocation, isTrue);
      location.detect(approximate: true);
      await tester.pumpAndSettle();
      expect(find.text('Bengaluru'), findsOneWidget);
      expect(find.text('Approximate location'), findsOneWidget);
      expect(find.text('Indiranagar, Bengaluru'), findsNothing);
      location.revoke();
      await tester.pumpAndSettle();
      expect(find.text('Indiranagar, Bengaluru'), findsNothing);
      expect(find.text('Choose your location'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
  void detect({bool approximate = false}) => state = UserLocationState(
    fresh: true,
    location: SavedUserLocation(
      latitude: 12.9716,
      longitude: 77.5946,
      area: 'Indiranagar',
      city: 'Bengaluru',
      updatedAt: DateTime.now(),
      accuracy: approximate ? 1500 : 15,
      reducedAccuracy: approximate,
    ),
  );
  void revoke() =>
      state = const UserLocationState(issue: UserLocationIssue.denied);
}

class _Nearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async =>
      NearbySnapshot(branches: [], updatedAt: DateTime.now());
}
