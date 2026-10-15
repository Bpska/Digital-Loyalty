import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/nearby/data/drift_nearby_cache.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';

final class NestNearbyRepository implements NearbyRepository {
  NestNearbyRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftNearbyCache _cache;
  @override
  Future<NearbySnapshot> load({
    double? latitude,
    double? longitude,
    bool forceRefresh = false,
  }) async {
    try {
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/nearby-branches',
        queryParameters: {
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
        },
      );
      final result = NearbySnapshot(
        branches:
            ((response.data?['items'] ?? response.data?['data']) as List? ?? [])
                .cast<Map<String, dynamic>>()
                .map(NearbyBranch.fromJson)
                .toList(),
        updatedAt: DateTime.now(),
      );
      await _cache.write(result);
      return result;
    } catch (_) {
      final cached = await _cache.read();
      if (cached != null) return cached;
      rethrow;
    }
  }
}
