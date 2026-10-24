import 'package:scanloyal_customer/features/nearby/domain/distance_calculator.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';

final class FakeNearbyRepository implements NearbyRepository {
  @override
  Future<NearbySnapshot> load({
    double? latitude,
    double? longitude,
    double? north,
    double? south,
    double? east,
    double? west,
    bool forceRefresh = false,
  }) async {
    const source = [
      NearbyBranch(
        id: 'branch-1',
        businessId: 'business-1',
        businessName: 'Brew House Café',
        branchName: 'Central Branch',
        address: 'Janpath, Bhubaneswar',
        latitude: 20.2961,
        longitude: 85.8245,
        phone: '+916741234567',
        category: 'Café',
      ),
      NearbyBranch(
        id: 'branch-2',
        businessId: 'business-2',
        businessName: 'Glamour Studio',
        branchName: 'City Centre',
        address: 'Saheed Nagar, Bhubaneswar',
        latitude: 20.2924,
        longitude: 85.8460,
        phone: '+916747654321',
        category: 'Salon',
      ),
    ];
    final visible = source.where((item) =>
      (north == null || item.latitude <= north) &&
      (south == null || item.latitude >= south) &&
      (east == null || item.longitude <= east) &&
      (west == null || item.longitude >= west));
    final items =
        visible
            .map(
              (item) => latitude == null || longitude == null
                  ? item
                  : item.copyWith(
                      distanceKm: distanceKm(
                        latitude,
                        longitude,
                        item.latitude,
                        item.longitude,
                      ),
                    ),
            )
            .toList()
          ..sort(
            (a, b) => (a.distanceKm ?? double.infinity).compareTo(
              b.distanceKm ?? double.infinity,
            ),
          );
    return NearbySnapshot(branches: items, updatedAt: DateTime.now());
  }
}
