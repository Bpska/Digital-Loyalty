import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show PlatformViewCreatedCallback;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
// The plugin platform interface is needed to avoid creating a native view.
// ignore: depend_on_referenced_packages
import 'package:google_maps_flutter_platform_interface/google_maps_flutter_platform_interface.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/lane_maps_screen.dart';

class _MapPlatform extends GoogleMapsFlutterPlatform {
  @override
  Widget buildViewWithConfiguration(
    int creationId,
    PlatformViewCreatedCallback onPlatformViewCreated, {
    required MapWidgetConfiguration widgetConfiguration,
    MapConfiguration mapConfiguration = const MapConfiguration(),
    MapObjects mapObjects = const MapObjects(),
  }) => const SizedBox.expand();
}

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

NearbyBranch _branch(String id, String name, bool? isOpen) => NearbyBranch(
  id: id,
  businessId: 'business-$id',
  businessName: name,
  branchName: name,
  address: 'Main Street',
  latitude: 20.3,
  longitude: 85.8,
  isOpen: isOpen,
);

class _Nearby extends Fake implements NearbyRepository {
  @override
  Future<NearbySnapshot> load({
    double? latitude,
    double? longitude,
    double? north,
    double? south,
    double? east,
    double? west,
    bool forceRefresh = false,
  }) async => NearbySnapshot(
    branches: [
      _branch('open', 'Open Café', true),
      _branch('circle', 'Friends Restaurant', false),
      _branch('pass', 'Wallet Salon', null),
    ],
    updatedAt: DateTime(2026),
  );
}

void main() {
  testWidgets('the three Lane Maps filters update the pins and cards', (
    tester,
  ) async {
    final original = GoogleMapsFlutterPlatform.instance;
    GoogleMapsFlutterPlatform.instance = _MapPlatform();
    addTearDown(() => GoogleMapsFlutterPlatform.instance = original);
    tester.view.physicalSize = const Size(440, 850);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_Location.new),
          nearbyRepositoryProvider.overrideWithValue(_Nearby()),
          currentUserIdProvider.overrideWithValue('signed-in-customer'),
          circlePicksProvider(
            'circle,open,pass',
          ).overrideWith((ref) async => {'circle'}),
          dashboardResourceProvider.overrideWith(
            (ref) => Stream.value(
              const ResourceState(
                status: ResourceStatus.fresh,
                data: CustomerDashboard(
                  customerName: 'Customer',
                  wallets: [
                    LoyaltyWallet(
                      businessId: 'business-pass',
                      businessName: 'Wallet Salon',
                      points: 14,
                      target: 100,
                      loyaltyType: 'POINTS',
                      rewardTitle: 'Reward',
                    ),
                  ],
                  rewards: [],
                  coupons: [],
                  recentVisits: [],
                ),
              ),
            ),
          ),
        ],
        child: const MaterialApp(home: LaneMapsScreen()),
      ),
    );
    await tester.pumpAndSettle();

    Set<String> pins() => tester
        .widget<GoogleMap>(find.byType(GoogleMap))
        .markers
        .map((m) => m.markerId.value)
        .toSet();
    expect(pins(), {'open'});
    expect(find.text('Open Café'), findsOneWidget);

    await tester.tap(find.text("Circle's picks"));
    await tester.pumpAndSettle();
    expect(pins(), {'circle'});
    expect(find.text('Friends Restaurant'), findsOneWidget);

    await tester.ensureVisible(find.text('My passes'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('My passes'));
    await tester.pumpAndSettle();
    expect(pins(), {'pass'});
    expect(find.text('Wallet Salon'), findsOneWidget);
    expect(find.text('14 pts'), findsOneWidget);

    await tester.tap(find.text('My passes'));
    await tester.pumpAndSettle();
    expect(pins(), {'open', 'circle', 'pass'});
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
