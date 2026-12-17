import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';

class LaneMapCluster {
  const LaneMapCluster(this.id, this.count, this.point, this.bounds);

  final String id;
  final int count;
  final LatLng point;
  final LatLngBounds bounds;

  factory LaneMapCluster.fromJson(Map<String, dynamic> json) {
    final bounds = json['bounds'] as Map<String, dynamic>;
    return LaneMapCluster(
      json['id'] as String,
      (json['count'] as num).toInt(),
      LatLng(
        (json['latitude'] as num).toDouble(),
        (json['longitude'] as num).toDouble(),
      ),
      LatLngBounds(
        southwest: LatLng(
          (bounds['south'] as num).toDouble(),
          (bounds['west'] as num).toDouble(),
        ),
        northeast: LatLng(
          (bounds['north'] as num).toDouble(),
          (bounds['east'] as num).toDouble(),
        ),
      ),
    );
  }
}

class LaneMapResult {
  const LaneMapResult({
    required this.mode,
    required this.items,
    required this.pins,
    required this.clusters,
    this.nextCursor,
  });

  final String mode;
  final List<NearbyBranch> items;
  final List<NearbyBranch> pins;
  final List<LaneMapCluster> clusters;
  final String? nextCursor;
}

abstract interface class LaneMapSearchRepository {
  Future<LaneMapResult> searchLaneMap(
    Map<String, Object?> request, {
    required Future<void> cancelled,
  });
}
