import 'dart:async';

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart'
    show MethodChannel, PlatformViewCreatedCallback;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
// ignore: depend_on_referenced_packages
import 'package:geolocator_platform_interface/geolocator_platform_interface.dart';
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
import 'package:scanloyal_customer/features/nearby/domain/lane_map_search.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/lane_maps_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:shared_preferences/shared_preferences.dart';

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

class _GpsLocation extends UserLocationController {
  @override
  UserLocationState build() => UserLocationState(
    fresh: true,
    location: SavedUserLocation(
      latitude: 12.972,
      longitude: 77.595,
      area: '',
      city: 'Bengaluru',
      updatedAt: DateTime(2026),
    ),
  );
}

class _ViewportPlatform extends MethodChannelGoogleMapsFlutter {
  late LatLngBounds bounds;
  final _created = <int>{};

  @override
  Widget buildViewWithConfiguration(
    int creationId,
    PlatformViewCreatedCallback onPlatformViewCreated, {
    required MapWidgetConfiguration widgetConfiguration,
    MapConfiguration mapConfiguration = const MapConfiguration(),
    MapObjects mapObjects = const MapObjects(),
  }) {
    if (_created.add(creationId)) {
      final channel = MethodChannel(
        'plugins.flutter.io/google_maps_$creationId',
      );
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, (_) async => null);
      WidgetsBinding.instance.addPostFrameCallback(
        (_) => onPlatformViewCreated(creationId),
      );
    }
    return const SizedBox.expand();
  }

  @override
  Future<LatLngBounds> getVisibleRegion({required int mapId}) async => bounds;

  @override
  Future<void> updateGroundOverlays(
    GroundOverlayUpdates updates, {
    required int mapId,
  }) async {}
}

class _AreaNearby extends _Nearby implements LaneMapSearchRepository {
  final requests = <Map<String, Object?>>[];
  final replies = <Completer<LaneMapResult>>[];

  @override
  Future<LaneMapResult> searchLaneMap(
    Map<String, Object?> request, {
    required Future<void> cancelled,
  }) {
    requests.add(request);
    final reply = Completer<LaneMapResult>();
    replies.add(reply);
    return reply.future;
  }
}

class _LiveLocationPlatform extends GeolocatorPlatform {
  final positions = StreamController<Position>.broadcast();

  @override
  Future<LocationPermission> checkPermission() async =>
      LocationPermission.whileInUse;

  @override
  Stream<Position> getPositionStream({LocationSettings? locationSettings}) =>
      positions.stream;
}

NearbyBranch _branch(String id, String name, String category, bool? isOpen) =>
    NearbyBranch(
      id: id,
      businessId: 'business-$id',
      businessName: name,
      branchName: name,
      category: category,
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
      _branch('open', 'Open Café', 'CAFE', true).copyWith(
        tagline: 'Coffee brewed slow',
        vibeScore: 4.6,
        reviewCount: 8,
        openingHours: '07:00 – 23:00',
      ),
      _branch('circle', 'Friends Restaurant', 'RESTRO_HOTEL', false),
      _branch('pass', 'Wallet Salon', 'SALON', null),
      _branch(
        'unmapped',
        'Registered Stay Without Coordinates',
        'HOTEL',
        null,
      ).copyWith(isEstimatedLocation: true),
    ],
    updatedAt: DateTime(2026),
  );
}

void main() {
  testWidgets(
    'Lane Maps shows the Google Maps action when no Android key is configured',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      tester.view.physicalSize = const Size(390, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            googleMapsConfiguredProvider.overrideWith((ref) async => false),
            userLocationProvider.overrideWith(_Location.new),
            nearbyRepositoryProvider.overrideWithValue(_Nearby()),
          ],
          child: const MaterialApp(home: LaneMapsScreen()),
        ),
      );
      await tester.pump();
      expect(find.byType(GoogleMap), findsNothing);
      expect(find.text('Open Google Maps'), findsOneWidget);
      expect(find.textContaining('OpenStreetMap'), findsNothing);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets('Lane Maps renders business pins with the Google Maps SDK', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final original = GoogleMapsFlutterPlatform.instance;
    GoogleMapsFlutterPlatform.instance = _MapPlatform();
    addTearDown(() => GoogleMapsFlutterPlatform.instance = original);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          googleMapsConfiguredProvider.overrideWith((ref) async => true),
          userLocationProvider.overrideWith(_Location.new),
          nearbyRepositoryProvider.overrideWithValue(_Nearby()),
        ],
        child: const MaterialApp(home: LaneMapsScreen()),
      ),
    );
    await tester.pumpAndSettle();
    final map = tester.widget<GoogleMap>(find.byType(GoogleMap));
    expect(map.markers.map((pin) => pin.markerId.value).toSet(), {
      'open',
      'circle',
      'pass',
    });
    expect(find.text('Open Google Maps'), findsNothing);
  });

  testWidgets(
    'settled viewport searches keep Bengaluru as the distance origin',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      final original = GoogleMapsFlutterPlatform.instance;
      final platform = _ViewportPlatform();
      GoogleMapsFlutterPlatform.instance = platform;
      addTearDown(() => GoogleMapsFlutterPlatform.instance = original);
      final originalLocation = GeolocatorPlatform.instance;
      final location = _LiveLocationPlatform();
      GeolocatorPlatform.instance = location;
      addTearDown(() async {
        GeolocatorPlatform.instance = originalLocation;
        await location.positions.close();
      });
      tester.view.physicalSize = const Size(440, 850);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final repository = _AreaNearby();
      const device = LatLng(12.972, 77.595);
      const mysuru = LatLng(12.305, 76.645);
      LatLngBounds bounds(LatLng center) => LatLngBounds(
        southwest: LatLng(center.latitude - 0.01, center.longitude - 0.01),
        northeast: LatLng(center.latitude + 0.01, center.longitude + 0.01),
      );
      platform.bounds = bounds(device);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            googleMapsConfiguredProvider.overrideWith((ref) async => true),
            nearbyRepositoryProvider.overrideWithValue(repository),
            userLocationProvider.overrideWith(_GpsLocation.new),
          ],
          child: const MaterialApp(home: LaneMapsScreen()),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(repository.requests.single['kind'], 'discovery');
      final bengaluruPlace = _branch(
        'bengaluru',
        'Bengaluru Cafe',
        'CAFE',
        true,
      ).copyWith(latitude: device.latitude, longitude: device.longitude);
      final mysuruPlace = _branch(
        'mysuru',
        'Mysuru Cafe',
        'CAFE',
        true,
      ).copyWith(latitude: mysuru.latitude, longitude: mysuru.longitude);
      LaneMapResult results(NearbyBranch branch) => LaneMapResult(
        mode: 'detailed',
        items: [branch],
        pins: [branch],
        clusters: const [],
      );
      repository.replies.first.complete(results(bengaluruPlace));
      await tester.pump();
      expect(find.text('Search this area'), findsNothing);

      Future<void> pan(LatLng target) async {
        final map = tester.widget<GoogleMap>(find.byType(GoogleMap));
        map.onCameraMoveStarted!();
        platform.bounds = bounds(target);
        map.onCameraMove!(CameraPosition(target: target, zoom: 15));
        map.onCameraIdle!();
        await tester.pump();
      }

      await pan(const LatLng(12.972, 77.5988));
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.text('Search this area'), findsNothing);
      await pan(const LatLng(12.972, 77.599));
      await tester.pump(const Duration(milliseconds: 499));
      expect(find.text('Search this area'), findsNothing);
      await tester.pump(const Duration(milliseconds: 1));
      expect(find.text('Search this area'), findsOneWidget);
      expect(repository.requests, hasLength(1));
      await pan(mysuru);
      await tester.pump(const Duration(milliseconds: 500));
      await tester.tap(find.text('Search this area'));
      await tester.tap(find.text('Search this area'));
      await tester.pump();
      expect(repository.requests, hasLength(2));
      expect(repository.requests.last, {
        'kind': 'viewport',
        'zoom': 15.0,
        'center': {'latitude': mysuru.latitude, 'longitude': mysuru.longitude},
        'bounds': {
          'south': platform.bounds.southwest.latitude,
          'west': platform.bounds.southwest.longitude,
          'north': platform.bounds.northeast.latitude,
          'east': platform.bounds.northeast.longitude,
        },
      });
      expect(find.text('Bengaluru Cafe'), findsOneWidget);
      repository.replies.last.completeError(StateError('offline'));
      await tester.pump();
      expect(find.text('Bengaluru Cafe'), findsOneWidget);
      await tester.tap(find.text('Retry'));
      await tester.pump();
      expect(repository.requests.last, repository.requests[1]);
      await pan(const LatLng(12.305, 76.654));
      await tester.pump(const Duration(milliseconds: 500));
      repository.replies.last.complete(results(mysuruPlace));
      await tester.pump();
      final currentMap = tester.widget<GoogleMap>(find.byType(GoogleMap));
      expect(
        currentMap.markers.any((marker) => marker.markerId.value == 'mysuru'),
        isTrue,
      );
      expect(find.text('Mysuru Cafe'), findsOneWidget);
      expect(find.textContaining(RegExp(r'12[6-9]\.\d km')), findsOneWidget);
      expect(find.text('Search this area'), findsOneWidget);
      await tester.tap(find.text('Search this area'));
      await tester.pump();
      final prior = repository.replies.last;
      tester
          .state<LaneMapsScreenState>(find.byType(LaneMapsScreen))
          .setFilterCategory('Cafés');
      await tester.pump();
      expect(repository.requests.last['categories'], ['cafe']);
      repository.replies.last.complete(results(mysuruPlace));
      await tester.pump();
      prior.complete(results(bengaluruPlace));
      await tester.pump();
      expect(find.text('Mysuru Cafe'), findsOneWidget);
      expect(find.text('Bengaluru Cafe'), findsNothing);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets('the three Lane Maps filters update the pins and cards', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    final original = GoogleMapsFlutterPlatform.instance;
    GoogleMapsFlutterPlatform.instance = _MapPlatform();
    addTearDown(() => GoogleMapsFlutterPlatform.instance = original);
    final originalLocation = GeolocatorPlatform.instance;
    final liveLocation = _LiveLocationPlatform();
    GeolocatorPlatform.instance = liveLocation;
    addTearDown(() async {
      GeolocatorPlatform.instance = originalLocation;
      await liveLocation.positions.close();
    });
    tester.view.physicalSize = const Size(440, 850);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          googleMapsConfiguredProvider.overrideWith((ref) async => true),
          userLocationProvider.overrideWith(_Location.new),
          nearbyRepositoryProvider.overrideWithValue(_Nearby()),
          currentUserIdProvider.overrideWithValue('signed-in-customer'),
          circlePicksProvider(
            'circle,open,pass,unmapped',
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
        child: MaterialApp(
          home: Scaffold(
            body: Stack(
              children: [
                Navigator(
                  onGenerateRoute: (_) => MaterialPageRoute<void>(
                    builder: (_) => const LaneMapsScreen(),
                  ),
                ),
                HeyLaneFloatingTabBar(
                  activeTab: HeyLaneTab.laneMaps,
                  onTabSelected: (_) {},
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    Set<String> pins() => tester
        .widget<GoogleMap>(find.byType(GoogleMap))
        .markers
        .map((m) => m.markerId.value)
        .toSet();
    expect(pins(), {'open', 'circle', 'pass'});
    final nearbyList = find.byKey(const Key('nearby-place-preview-list'));
    expect(tester.widget<ListView>(nearbyList).scrollDirection, Axis.vertical);
    final firstCard = tester.getTopLeft(find.byKey(const ValueKey('circle')));
    final secondCard = tester.getTopLeft(find.byKey(const ValueKey('open')));
    expect(secondCard.dx, firstCard.dx);
    expect(secondCard.dy, greaterThan(firstCard.dy));
    expect(liveLocation.positions.hasListener, isTrue);
    liveLocation.positions.add(
      Position(
        latitude: 20.301,
        longitude: 85.801,
        timestamp: DateTime(2026),
        accuracy: 5,
        altitude: 0,
        altitudeAccuracy: 0,
        heading: 0,
        headingAccuracy: 0,
        speed: 0,
        speedAccuracy: 0,
      ),
    );
    await tester.pumpAndSettle();
    expect(pins(), {'open', 'circle', 'pass'});
    expect(
      tester
          .getBottomLeft(find.widgetWithText(OutlinedButton, 'View as List'))
          .dy,
      lessThan(tester.getTopLeft(find.byType(HeyLaneFloatingTabBar)).dy),
    );
    final map = tester.state<LaneMapsScreenState>(find.byType(LaneMapsScreen));
    map.setFilterCategory('Open now');
    await tester.pumpAndSettle();
    expect(pins(), {'open'});
    expect(find.text('Open Café'), findsOneWidget);
    expect(find.text('07:00 – 23:00'), findsOneWidget);

    final filterChips = find.descendant(
      of: find.byWidgetPredicate(
        (widget) =>
            widget is ListView && widget.scrollDirection == Axis.horizontal,
      ),
      matching: find.byType(Scrollable),
    );
    await tester.scrollUntilVisible(
      find.text("Circle's picks").hitTestable(),
      150,
      scrollable: filterChips,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text("Circle's picks"));
    await tester.pumpAndSettle();
    expect(pins(), {'circle'});
    expect(find.text('Friends Restaurant'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('My passes').hitTestable(),
      150,
      scrollable: filterChips,
    );
    await tester.pumpAndSettle();
    await tester.pumpAndSettle();
    await tester.tap(find.text('My passes'));
    await tester.pumpAndSettle();
    expect(pins(), {'pass'});
    expect(find.text('Wallet Salon'), findsOneWidget);
    expect(find.text('14 pts'), findsOneWidget);

    await tester.tap(find.text('My passes'));
    await tester.pumpAndSettle();
    expect(pins(), {'open', 'circle', 'pass'});

    map.setFilterCategory('Cafés');
    await tester.pumpAndSettle();
    expect(pins(), {'open'});

    map.setFilterCategory('Restaurants');
    await tester.pumpAndSettle();
    expect(pins(), {'circle'});

    map.setFilterCategory('Stays');
    await tester.pumpAndSettle();
    expect(pins(), isEmpty);
    await tester.tap(find.widgetWithText(OutlinedButton, 'View as List'));
    await tester.pumpAndSettle();
    expect(find.text('Apply').hitTestable(), findsOneWidget);
    expect(find.text('Home').hitTestable(), findsNothing);
    await tester.tap(find.text('Map View (Current)'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Apply'));
    await tester.pumpAndSettle();
    expect(find.byType(GoogleMap), findsOneWidget);
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    expect(pins(), {'open', 'circle', 'pass'});

    await tester.tap(find.widgetWithText(OutlinedButton, 'View as List'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Apply'));
    await tester.pumpAndSettle();
    expect(find.byType(GoogleMap), findsNothing);
    expect(find.byType(HeyLaneFloatingTabBar), findsNothing);
    expect(find.text('Nearby places (4)'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'without coordinates');
    await tester.pumpAndSettle();
    expect(find.text('Nearby places (1)'), findsOneWidget);
    expect(find.text('Registered Stay Without Coordinates'), findsOneWidget);
    expect(find.text('Map location unavailable'), findsOneWidget);
    expect(find.byTooltip('Show on map'), findsNothing);
    await tester.enterText(find.byType(TextField), 'brewed slow');
    await tester.pumpAndSettle();
    expect(find.text('Coffee brewed slow'), findsOneWidget);
    expect(find.text('Lane Vibe · 4.6 (8)'), findsOneWidget);
    expect(find.textContaining(RegExp(r'^\d+ m$')), findsOneWidget);
    await tester.tap(find.byTooltip('Show on map'));
    await tester.pumpAndSettle();
    final marker = tester
        .widget<GoogleMap>(find.byType(GoogleMap))
        .markers
        .firstWhere((marker) => marker.markerId.value == 'open');
    expect(marker.position, const LatLng(20.3, 85.8));
    expect(marker.zIndexInt, 1);

    await tester.tap(find.widgetWithText(OutlinedButton, 'View as List'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Apply'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Map View'));
    await tester.pumpAndSettle();
    expect(pins(), {'open', 'circle', 'pass'});
    expect(find.byType(HeyLaneFloatingTabBar), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
