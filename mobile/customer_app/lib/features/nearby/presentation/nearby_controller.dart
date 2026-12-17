import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/core/location/location_service.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/performance/performance_tracker.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
part 'nearby_controller.g.dart';

@riverpod
class NearbyController extends _$NearbyController {
  Timer? _viewportDebounce;
  int _requestRevision = 0;
  String? locationIssue;
  bool _disposed = false;

  @override
  Future<NearbySnapshot> build() {
    _disposed = false;
    ref.onDispose(() {
      _disposed = true;
      _viewportDebounce?.cancel();
      _requestRevision++;
    });
    final coordinates = ref.watch(
      userLocationProvider.select(
        (state) => (state.location?.latitude, state.location?.longitude),
      ),
    );
    return ref
        .read(nearbyRepositoryProvider)
        .load(latitude: coordinates.$1, longitude: coordinates.$2);
  }

  Future<void> refresh() async {
    final location = await _location();
    final next = await AsyncValue.guard(
      () => ref
          .read(nearbyRepositoryProvider)
          .load(
            latitude: location?.latitude,
            longitude: location?.longitude,
            forceRefresh: true,
          ),
    );
    if (!_disposed) {
      state = next;
    }
  }

  /// Refresh published listing data without prompting for location permission.
  /// Keep the current cards visible if the background refresh fails.
  Future<void> refreshFromSavedLocation() async {
    final location = ref.read(userLocationProvider).location;
    final revision = ++_requestRevision;
    final next = await AsyncValue.guard(
      () => ref.read(nearbyRepositoryProvider).load(
        latitude: location?.latitude,
        longitude: location?.longitude,
        forceRefresh: true,
      ),
    );
    if (!_disposed &&
        revision == _requestRevision &&
        (next.hasValue || !state.hasValue)) {
      state = next;
    }
  }

  Future<LocationCoordinates?> _location() async {
    try {
      if (ref.read(userLocationProvider).location?.isManual != true) {
        await ref.read(userLocationProvider.notifier).locate();
      }
      final current = ref.read(userLocationProvider);
      final location = current.location;
      if (location == null) {
        locationIssue = current.message;
        return null;
      }
      final value = LocationCoordinates(location.latitude, location.longitude);
      locationIssue = null;
      return value;
    } on Exception catch (error) {
      locationIssue = error.toString().contains('locationServicesDisabled')
          ? 'Location services are unavailable. Showing the selected map area.'
          : 'Location permission is denied. Showing the selected map area.';
      return null;
    }
  }

  void loadVisibleBounds({
    required double north,
    required double south,
    required double east,
    required double west,
  }) {
    _viewportDebounce?.cancel();
    final revision = ++_requestRevision;
    _viewportDebounce = Timer(const Duration(milliseconds: 350), () async {
      PerformanceTracker.instance.resourceStarted('mapViewportRequests');
      try {
        final result = await ref
            .read(nearbyRepositoryProvider)
            .load(
              north: north,
              south: south,
              east: east,
              west: west,
              forceRefresh: true,
            );
        if (!_disposed && revision == _requestRevision) {
          state = AsyncData(result);
        }
      } catch (error, stackTrace) {
        if (!_disposed && revision == _requestRevision) {
          state = AsyncError(error, stackTrace);
        }
      } finally {
        PerformanceTracker.instance.resourceStopped('mapViewportRequests');
      }
    });
  }
}

@Riverpod(keepAlive: true)
NearbyRepository nearbyRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
