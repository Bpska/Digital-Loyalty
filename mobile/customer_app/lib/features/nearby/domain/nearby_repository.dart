import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';

abstract interface class NearbyRepository {
  Future<NearbySnapshot> load({
    double? latitude,
    double? longitude,
    double? north,
    double? south,
    double? east,
    double? west,
    bool forceRefresh = false,
  });
}

abstract interface class LaneMapsDirectoryRepository {
  Future<NearbySnapshot> loadDirectory({double? latitude, double? longitude});
}
