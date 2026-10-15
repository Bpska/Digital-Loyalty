import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/core/location/location_service.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
part 'nearby_controller.g.dart';

@riverpod
class NearbyController extends _$NearbyController {
  @override
  Future<NearbySnapshot> build() => ref.read(nearbyRepositoryProvider).load();
  Future<void> refresh() async {
    final location = await _location();
    state = await AsyncValue.guard(
      () => ref
          .read(nearbyRepositoryProvider)
          .load(
            latitude: location?.latitude,
            longitude: location?.longitude,
            forceRefresh: true,
          ),
    );
  }

  Future<LocationCoordinates?> _location() async {
    try {
      return await ref.read(locationServiceProvider).currentPosition();
    } catch (_) {
      return null;
    }
  }
}

@Riverpod(keepAlive: true)
NearbyRepository nearbyRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
