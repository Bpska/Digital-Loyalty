import 'dart:async';
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';
import 'package:shared_preferences/shared_preferences.dart';

class UserLocationFix {
  const UserLocationFix(
    this.latitude,
    this.longitude, {
    this.accuracy = 0,
    this.capturedAt,
    this.isCached = false,
    this.reducedAccuracy = false,
  });
  static const preciseRadiusMeters = 500.0;
  static const maxLiveAge = Duration(minutes: 2);
  static const maxDeviceCacheAge = Duration(minutes: 30);
  static const maxClockSkew = Duration(minutes: 2);

  final double latitude;
  final double longitude;
  final double accuracy;
  final DateTime? capturedAt;
  final bool isCached;
  final bool reducedAccuracy;
}

class UserArea {
  const UserArea({this.area = '', this.city = ''});
  final String area;
  final String city;
}

abstract interface class UserLocationSource {
  Future<bool> servicesEnabled();
  Future<LocationPermission> permission({bool request = false});
  Future<UserLocationFix> currentPosition();
  Future<UserArea> resolveArea(double latitude, double longitude);
  Future<void> openLocationSettings();
  Future<void> openAppSettings();
}

class DeviceUserLocationSource implements UserLocationSource {
  @override
  Future<bool> servicesEnabled() => Geolocator.isLocationServiceEnabled();

  @override
  Future<LocationPermission> permission({bool request = false}) async {
    final current = await Geolocator.checkPermission();
    return request && current == LocationPermission.denied
        ? Geolocator.requestPermission()
        : current;
  }

  @override
  Future<UserLocationFix> currentPosition() async {
    final accuracyStatus = Geolocator.getLocationAccuracy()
        .timeout(const Duration(seconds: 2))
        .then<LocationAccuracyStatus?>(
          (status) => status,
          onError: (_) => null,
        );

    UserLocationFix fix(
      Position position, {
      required bool reducedAccuracy,
      bool cached = false,
    }) => UserLocationFix(
      position.latitude,
      position.longitude,
      accuracy: position.accuracy,
      capturedAt: position.timestamp,
      isCached: cached,
      reducedAccuracy: reducedAccuracy,
    );

    bool recent(Position position, Duration maxAge) {
      final age = DateTime.now().difference(position.timestamp);
      return age >= -UserLocationFix.maxClockSkew && age <= maxAge;
    }

    Position? position;
    try {
      position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 10),
        ),
      );
    } catch (_) {
      // Indoor GPS can time out; try faster network/Wi-Fi triangulation next.
      try {
        position = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.medium,
            timeLimit: Duration(seconds: 6),
          ),
        );
      } catch (_) {
        position = null;
      }
    }

    if (position != null) {
      final reducedAccuracy =
          await accuracyStatus == LocationAccuracyStatus.reduced;
      return fix(
        position,
        reducedAccuracy: reducedAccuracy,
        cached: !recent(position, UserLocationFix.maxLiveAge),
      );
    }

    final last = await Geolocator.getLastKnownPosition().timeout(
      const Duration(seconds: 3),
    );
    if (last != null && recent(last, UserLocationFix.maxDeviceCacheAge)) {
      return fix(
        last,
        reducedAccuracy:
            await accuracyStatus == LocationAccuracyStatus.reduced,
        cached: true,
      );
    }
    throw StateError('Unable to fetch device location');
  }

  @override
  Future<UserArea> resolveArea(double latitude, double longitude) async {
    String first(List<String?> values) => values
        .map((v) => v?.trim() ?? '')
        .firstWhere((v) => v.isNotEmpty, orElse: () => '');

    String area = '';
    String city = '';

    try {
      final places = await placemarkFromCoordinates(
        latitude,
        longitude,
      ).timeout(const Duration(seconds: 5));
      if (places.isNotEmpty) {
        final place = places.first;
        city = first([
          place.locality,
          place.subAdministrativeArea,
          place.administrativeArea,
          place.country,
        ]);
        final cleanName = (place.name ?? '').trim();
        final usableName =
            (cleanName.isNotEmpty &&
                !cleanName.contains('+') &&
                !RegExp(r'^\d+$').hasMatch(cleanName))
            ? cleanName
            : '';
        area = first(
          [
            place.subLocality,
            place.thoroughfare,
            usableName,
          ].where((value) => _placeNameKey(value) != _placeNameKey(city)).toList(),
        );
      }
    } catch (_) {
      // Fall through to Nominatim reverse geocoding fallback below.
    }

    if (area.isEmpty || city.isEmpty) {
      try {
        final dio = Dio(
          BaseOptions(
            connectTimeout: const Duration(seconds: 4),
            receiveTimeout: const Duration(seconds: 4),
            headers: const {'User-Agent': 'HeyLaneCustomerApp/1.0'},
          ),
        );
        final res = await dio.get<dynamic>(
          'https://nominatim.openstreetmap.org/reverse',
          queryParameters: {
            'format': 'jsonv2',
            'lat': latitude.toStringAsFixed(6),
            'lon': longitude.toStringAsFixed(6),
            'zoom': 16,
            'addressdetails': 1,
          },
        );
        final data = res.data;
        if (data is Map && data['address'] is Map) {
          final addr = Map<String, dynamic>.from(data['address'] as Map);
          final fallbackCity = first([
            addr['city']?.toString(),
            addr['town']?.toString(),
            addr['state_district']?.toString(),
            addr['county']?.toString(),
            addr['state']?.toString(),
          ]);
          if (city.isEmpty) city = fallbackCity;
          if (area.isEmpty) {
            area = first(
              [
                addr['suburb']?.toString(),
                addr['neighbourhood']?.toString(),
                addr['quarter']?.toString(),
                addr['village']?.toString(),
                addr['road']?.toString(),
              ].where((v) => _placeNameKey(v) != _placeNameKey(city)).toList(),
            );
          }
        }
      } catch (_) {
        // Keep whatever native geocoder already resolved.
      }
    }

    return UserArea(area: area, city: city);
  }

  @override
  Future<void> openLocationSettings() async {
    await Geolocator.openLocationSettings();
  }

  @override
  Future<void> openAppSettings() async {
    await Geolocator.openAppSettings();
  }
}

class SavedUserLocation {
  const SavedUserLocation({
    required this.latitude,
    required this.longitude,
    required this.area,
    required this.city,
    required this.updatedAt,
    this.accuracy = 0,
    this.isManual = false,
    this.reducedAccuracy = false,
  });
  final double latitude;
  final double longitude;
  final String area;
  final String city;
  final double accuracy;
  final DateTime updatedAt;
  final bool isManual;
  final bool reducedAccuracy;
  String get label {
    final name = _joinPlaceNames([area, city]);
    if (name.isNotEmpty) return name;
    return approximate ? 'Approximate location' : 'Current location';
  }

  String get shortLabel =>
      _joinPlaceNames([area.trim().isEmpty ? city : area]);
  bool get approximate =>
      !isManual &&
      (reducedAccuracy ||
          !accuracy.isFinite ||
          accuracy <= 0 ||
          accuracy > UserLocationFix.preciseRadiusMeters);
  Map<String, dynamic> toJson() => {
    'latitude': latitude,
    'longitude': longitude,
    'area': area,
    'city': city,
    'accuracy': accuracy,
    'updatedAt': updatedAt.toIso8601String(),
    'isManual': isManual,
    'reducedAccuracy': reducedAccuracy,
  };
  static SavedUserLocation? parse(String? raw) {
    try {
      if (raw == null) return null;
      final data = jsonDecode(raw) as Map<String, dynamic>;
      final lat = (data['latitude'] as num).toDouble(),
          lng = (data['longitude'] as num).toDouble();
      if (!lat.isFinite || !lng.isFinite || lat.abs() > 90 || lng.abs() > 180) {
        return null;
      }
      return SavedUserLocation(
        latitude: lat,
        longitude: lng,
        area: data['area'] as String? ?? '',
        city: data['city'] as String? ?? '',
        accuracy: (data['accuracy'] as num?)?.toDouble() ?? 0,
        updatedAt: DateTime.parse(data['updatedAt'] as String),
        isManual: data['isManual'] == true,
        reducedAccuracy: data['reducedAccuracy'] == true,
      );
    } catch (_) {
      return null;
    }
  }
}

String _placeNameKey(String? value) {
  final key = (value ?? '').trim().toLowerCase().replaceAll(RegExp(r'[\s,.-]+'), '');
  return key == 'bhubaneshwar' ? 'bhubaneswar' : key;
}

String _joinPlaceNames(List<String> values) {
  final seen = <String>{};
  return values
      .expand((value) => value.split(','))
      .map((value) => value.trim().replaceFirst(RegExp(r'[,;]+$'), '').trim())
      .where((value) => value.isNotEmpty && seen.add(_placeNameKey(value)))
      .map((value) => _placeNameKey(value) == 'bhubaneswar' ? 'Bhubaneswar' : value)
      .join(', ');
}

enum UserLocationIssue {
  denied,
  permanentlyDenied,
  servicesDisabled,
  unavailable,
}

class UserLocationState {
  const UserLocationState({
    this.location,
    this.loading = false,
    this.issue,
    this.message,
    this.fresh = false,
  });
  final SavedUserLocation? location;
  final bool loading;
  final bool fresh;
  final UserLocationIssue? issue;
  final String? message;
}

final userLocationSourceProvider = Provider<UserLocationSource>(
  (ref) => DeviceUserLocationSource(),
);
final locationSearchProvider = FutureProvider.autoDispose
    .family<List<SavedUserLocation>, String>((ref, query) async {
      final source = ref.read(userLocationSourceProvider);
      final List<Location> matches;
      try {
        matches = await locationFromAddress(
          query,
        ).timeout(const Duration(seconds: 6));
      } on NoResultFoundException {
        return [];
      }

      final results = await Future.wait(
        matches.take(5).map((match) async {
          var area = const UserArea();
          try {
            area = await source.resolveArea(match.latitude, match.longitude);
          } catch (_) {
            // The search text still identifies the result if reverse lookup fails.
          }
          final names = [
            area.area,
            area.city,
          ].map((name) => name.toLowerCase());
          return SavedUserLocation(
            latitude: match.latitude,
            longitude: match.longitude,
            area: names.contains(query.toLowerCase()) ? area.area : query,
            city: area.city,
            updatedAt: DateTime.now(),
            isManual: true,
          );
        }),
      );
      final seen = <(double, double)>{};
      return results
          .where((result) => seen.add((result.latitude, result.longitude)))
          .toList();
    });

final userLocationProvider =
    NotifierProvider<UserLocationController, UserLocationState>(
      UserLocationController.new,
    );

class UserLocationController extends Notifier<UserLocationState> {
  static const storageKey = 'user_location_v2';
  int _revision = 0;
  bool _disposed = false;

  @override
  UserLocationState build() {
    _disposed = false;
    ref.onDispose(() {
      _disposed = true;
      _revision++;
    });
    // Permission is never requested automatically on the home screen.
    Future.microtask(() {
      if (!_disposed) locate(requestPermission: false);
    });
    return const UserLocationState(loading: true);
  }

  Future<bool> selectLocation(SavedUserLocation location) async {
    final revision = ++_revision;
    final previous = state.location;
    state = UserLocationState(location: previous, loading: true);
    try {
      final prefs = await SharedPreferences.getInstance();
      if (_disposed || revision != _revision) return false;
      final saved = await prefs.setString(
        storageKey,
        jsonEncode(location.toJson()),
      );
      if (!saved) throw StateError('Location preference could not be saved');
      if (_disposed || revision != _revision) return false;
      state = UserLocationState(location: location, fresh: true);
      return true;
    } catch (_) {
      if (!_disposed && revision == _revision) {
        state = UserLocationState(
          location: previous,
          message: 'Could not save this location. Please try again.',
        );
      }
      return false;
    }
  }

  Future<bool> locate({bool requestPermission = true}) async {
    final revision = ++_revision;
    bool active() => !_disposed && revision == _revision;
    final source = ref.read(userLocationSourceProvider);
    final previous = state.location;
    state = UserLocationState(location: previous, loading: true);
    SharedPreferences? prefs;
    SavedUserLocation? cached = previous;
    try {
      prefs = await SharedPreferences.getInstance();
      if (!active()) return false;
      cached ??= SavedUserLocation.parse(prefs.getString(storageKey));
      if (!requestPermission && cached?.isManual == true) {
        state = UserLocationState(location: cached, fresh: true);
        return true;
      }
      final permission = await source.permission(request: requestPermission);
      if (!active()) return false;
      if (permission != LocationPermission.always &&
          permission != LocationPermission.whileInUse) {
        if (cached?.isManual != true) await prefs.remove(storageKey);
        await prefs.setBool('location_granted', false);
        if (!active()) return false;
        final permanent = permission == LocationPermission.deniedForever;
        state = UserLocationState(
          location: cached?.isManual == true ? cached : null,
          issue: permanent
              ? UserLocationIssue.permanentlyDenied
              : UserLocationIssue.denied,
          message: permanent
              ? 'Enable location for HeyLane in app settings to find your area.'
              : 'Allow location access to see places around your actual area.',
        );
        return false;
      }
      if (!await source.servicesEnabled()) {
        if (active()) {
          state = UserLocationState(
            location: cached,
            issue: UserLocationIssue.servicesDisabled,
            message: 'Turn on your phone’s location services, then try again.',
          );
        }
        return false;
      }
      if (!active()) return false;
      state = UserLocationState(location: cached, loading: true);
      final fix = await source.currentPosition();
      if (!active()) return false;
      if (!fix.latitude.isFinite ||
          !fix.longitude.isFinite ||
          fix.latitude.abs() > 90 ||
          fix.longitude.abs() > 180) {
        throw StateError('Invalid device location');
      }
      final capturedAt = fix.capturedAt ?? DateTime.now();
      final age = DateTime.now().difference(capturedAt);
      if (age > UserLocationFix.maxDeviceCacheAge ||
          age < -UserLocationFix.maxClockSkew) {
        throw StateError('Device position is stale');
      }
      final fresh = !fix.isCached && age <= UserLocationFix.maxLiveAge;
      var area = const UserArea();
      try {
        area = await source.resolveArea(fix.latitude, fix.longitude);
      } catch (_) {
        /* Coordinates remain usable without a street-name lookup. */
      }
      if (!active()) return false;
      final location = SavedUserLocation(
        latitude: fix.latitude,
        longitude: fix.longitude,
        area: area.area,
        city: area.city,
        accuracy: fix.accuracy.isFinite && fix.accuracy > 0 ? fix.accuracy : 0,
        updatedAt: capturedAt,
        reducedAccuracy: fix.reducedAccuracy,
      );
      state = UserLocationState(
        location: location,
        fresh: fresh,
        message: !fresh
            ? 'Showing your last known location. Try again for a current reading.'
            : location.reducedAccuracy
            ? 'Your phone is sharing an approximate location. Enable precise location in app settings.'
            : location.approximate
            ? 'GPS is uncertain here. Try again with a clearer view of the sky.'
            : null,
      );
      // Store coordinates and their matching place name as one snapshot.
      try {
        await prefs.setString(storageKey, jsonEncode(location.toJson()));
        if (active()) {
          await prefs.setBool('location_granted', true);
          await prefs.remove('location_skipped');
        }
      } catch (_) {
        /* A preferences failure must not hide a valid GPS fix. */
      }
      return active() && fresh;
    } catch (_) {
      if (active()) {
        state = UserLocationState(
          location: cached,
          issue: UserLocationIssue.unavailable,
          message: 'Could not update your location. Please try again.',
        );
      }
      return false;
    }
  }
}
