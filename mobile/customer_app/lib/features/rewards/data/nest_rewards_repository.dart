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
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/rewards/summary',
      );
      final snapshot = RewardsSnapshot(
        rewards: ((response.data?['rewards'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(Reward.fromJson)
            .toList(),
        points: ((response.data?['points'] as List?) ?? [])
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
      return RewardsSnapshot(
        rewards: const [],
        points: const [],
        updatedAt: DateTime.now(),
      );
    }
  }

  @override
  Future<Reward?> cachedReward(String id) => _cache.reward(id);
}
