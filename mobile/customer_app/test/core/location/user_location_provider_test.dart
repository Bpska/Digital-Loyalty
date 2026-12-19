import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';

void main() {
  test('does not repeat an area that matches its city', () {
    final place = SavedUserLocation(
      latitude: 20.2961,
      longitude: 85.8245,
      area: ' Bhubaneshwar, ',
      city: 'Bhubaneswar',
      accuracy: 20,
      updatedAt: DateTime(2026),
    );
    expect(place.label, 'Bhubaneswar');
  });
  TestWidgetsFlutterBinding.ensureInitialized();
  late _LocationSource source;
  late ProviderContainer container;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    source = _LocationSource();
    container = ProviderContainer(
      overrides: [userLocationSourceProvider.overrideWithValue(source)],
    );
  });
  tearDown(() => container.dispose());

  Future<void> initialize() async {
    container.read(userLocationProvider);
    await pumpEventQueue();
  }

  test(
    'opening home never requests permission or invents a location',
    () async {
      await initialize();
      expect(source.permissionRequests, [false]);
      expect(source.positionCalls, 0);
      expect(container.read(userLocationProvider).location, isNull);
      expect(
        container.read(userLocationProvider).issue,
        UserLocationIssue.denied,
      );
    },
  );

  test('a granted GPS fix saves the matching area and city together', () async {
    await initialize();
    source.access = LocationPermission.whileInUse;
    expect(
      await container.read(userLocationProvider.notifier).locate(),
      isTrue,
    );
    final state = container.read(userLocationProvider);
    expect(state.location!.label, 'Indiranagar, Bengaluru');
    expect(state.location!.latitude, 12.9716);
    expect(state.fresh, isTrue);
    final prefs = await SharedPreferences.getInstance();
    final saved = SavedUserLocation.parse(
      prefs.getString(UserLocationController.storageKey),
    );
    expect(saved!.longitude, 77.5946);
    expect(saved.label, state.location!.label);
    expect(prefs.getBool('location_granted'), isTrue);
    expect(source.permissionRequests.last, isTrue);
  });

  test(
    'a geocoding failure keeps actual coordinates without a guessed city',
    () async {
      await initialize();
      source.access = LocationPermission.whileInUse;
      source.geocodingFails = true;
      expect(
        await container.read(userLocationProvider.notifier).locate(),
        isTrue,
      );
      final location = container.read(userLocationProvider).location!;
      expect(location.latitude, 12.9716);
      expect(location.label, 'Current location');
      expect(location.city, isEmpty);
    },
  );

  test('GPS failure does not record a successful location grant', () async {
    await initialize();
    source.access = LocationPermission.whileInUse;
    source.positionFails = true;
    expect(
      await container.read(userLocationProvider.notifier).locate(),
      isFalse,
    );
    expect(container.read(userLocationProvider).location, isNull);
    expect(
      container.read(userLocationProvider).issue,
      UserLocationIssue.unavailable,
    );
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString(UserLocationController.storageKey), isNull);
    expect(prefs.getBool('location_granted'), isNot(true));
  });

  test(
    'a native cached reading keeps its timestamp and is never reported as current',
    () async {
      await initialize();
      source.access = LocationPermission.whileInUse;
      final capturedAt = DateTime.now().subtract(const Duration(seconds: 40));
      source.fix = UserLocationFix(
        12.9716,
        77.5946,
        accuracy: 15,
        capturedAt: capturedAt,
        isCached: true,
      );
      expect(
        await container.read(userLocationProvider.notifier).locate(),
        isFalse,
      );
      final state = container.read(userLocationProvider);
      expect(state.location?.updatedAt, capturedAt);
      expect(state.fresh, isFalse);
      expect(state.message, contains('last known location'));
    },
  );

  test(
    'reduced permissions prevent an approximate area from appearing as precise',
    () async {
      await initialize();
      source.access = LocationPermission.whileInUse;
      source.fix = const UserLocationFix(
        12.9716,
        77.5946,
        accuracy: 250,
        reducedAccuracy: true,
      );
      expect(
        await container.read(userLocationProvider.notifier).locate(),
        isTrue,
      );
      final state = container.read(userLocationProvider);
      expect(state.location?.approximate, isTrue);
      expect(state.location?.label, 'Bengaluru');
      expect(state.message, contains('Enable precise location'));
    },
  );

  test('an expired device fix does not replace the saved location', () async {
    await initialize();
    source.access = LocationPermission.whileInUse;
    source.fix = UserLocationFix(
      12.9716,
      77.5946,
      accuracy: 10,
      capturedAt: DateTime.now().subtract(const Duration(minutes: 4)),
    );
    expect(
      await container.read(userLocationProvider.notifier).locate(),
      isFalse,
    );
    final state = container.read(userLocationProvider);
    expect(state.location, isNull);
    expect(state.issue, UserLocationIssue.unavailable);
  });

  test('revoking access clears a previously detected area', () async {
    await initialize();
    source.access = LocationPermission.whileInUse;
    await container.read(userLocationProvider.notifier).locate();
    source.access = LocationPermission.deniedForever;
    await container
        .read(userLocationProvider.notifier)
        .locate(requestPermission: false);
    final state = container.read(userLocationProvider);
    expect(state.location, isNull);
    expect(state.issue, UserLocationIssue.permanentlyDenied);
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString(UserLocationController.storageKey), isNull);
    expect(prefs.getBool('location_granted'), isFalse);
  });

  test('disabled GPS keeps the last area explicitly stale', () async {
    await initialize();
    source.access = LocationPermission.whileInUse;
    await container.read(userLocationProvider.notifier).locate();
    source.enabled = false;
    expect(
      await container.read(userLocationProvider.notifier).locate(),
      isFalse,
    );
    final state = container.read(userLocationProvider);
    expect(state.location!.label, 'Indiranagar, Bengaluru');
    expect(state.fresh, isFalse);
    expect(state.issue, UserLocationIssue.servicesDisabled);
  });

  test('old hard-coded preferences cannot become the current area', () async {
    SharedPreferences.setMockInitialValues({
      'user_city': 'Bhubaneswar',
      'user_lat': 20.2961,
      'user_lng': 85.8245,
      'location_granted': true,
    });
    source.access = LocationPermission.whileInUse;
    source.positionFails = true;
    await initialize();
    expect(container.read(userLocationProvider).location, isNull);
  });

  test('invalid saved coordinates are ignored', () {
    expect(
      SavedUserLocation.parse(
        jsonEncode({
          'latitude': 123,
          'longitude': 77,
          'updatedAt': DateTime.now().toIso8601String(),
        }),
      ),
      isNull,
    );
  });
}

class _LocationSource implements UserLocationSource {
  LocationPermission access = LocationPermission.denied;
  bool enabled = true, geocodingFails = false, positionFails = false;
  int positionCalls = 0;
  UserLocationFix fix = const UserLocationFix(12.9716, 77.5946, accuracy: 15);
  final permissionRequests = <bool>[];
  @override
  Future<LocationPermission> permission({bool request = false}) async {
    permissionRequests.add(request);
    return access;
  }

  @override
  Future<bool> servicesEnabled() async => enabled;
  @override
  Future<UserLocationFix> currentPosition() async {
    positionCalls++;
    if (positionFails) throw StateError('GPS unavailable');
    return fix;
  }

  @override
  Future<UserArea> resolveArea(double latitude, double longitude) async {
    if (geocodingFails) throw StateError('Geocoder unavailable');
    return const UserArea(area: 'Indiranagar', city: 'Bengaluru');
  }

  @override
  Future<void> openAppSettings() async {}
  @override
  Future<void> openLocationSettings() async {}
}
