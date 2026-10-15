import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/rewards/data/drift_rewards_cache.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/rewards_repository.dart';

final class NestRewardsRepository implements RewardsRepository {
  NestRewardsRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftRewardsCache _cache;

  @override
  Future<RewardsSnapshot> load({bool forceRefresh = false}) async {
    try {
      final responses = await Future.wait([
        _api.dio.get<Map<String, dynamic>>('/customer/rewards'),
        _api.dio.get<Map<String, dynamic>>('/customer/points-history'),
      ]);
      final snapshot = RewardsSnapshot(
        rewards: ((responses[0].data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(Reward.fromJson)
            .toList(),
        points: ((responses[1].data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(PointsEntry.fromJson)
            .toList(),
        updatedAt: DateTime.now(),
      );
      await _cache.write(snapshot);
      return snapshot;
    } catch (_) {
      final cached = await _cache.read();
      if (cached != null) return cached;
      rethrow;
    }
  }

  @override
  Future<Reward?> cachedReward(String id) => _cache.reward(id);
}
