import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/rewards_repository.dart';

final class FakeRewardsRepository implements RewardsRepository {
  late final _snapshot = RewardsSnapshot(
    updatedAt: DateTime.now(),
    rewards: [
      Reward(
        id: 'ready-1',
        businessName: 'Brew House Café',
        title: 'Free signature coffee',
        status: RewardStatus.unlocked,
        code: 'BREW-4821',
        expiresAt: DateTime.now().add(const Duration(days: 14)),
        updatedAt: DateTime.now(),
      ),
    ],
    points: [
      PointsEntry(
        id: 'points-1',
        businessName: 'Brew House Café',
        delta: 25,
        reason: 'Visit reward',
        occurredAt: DateTime.now().subtract(const Duration(days: 1)),
      ),
    ],
  );
  @override
  Future<RewardsSnapshot> load({bool forceRefresh = false}) async => _snapshot;
  @override
  Future<Reward?> cachedReward(String id) async =>
      _snapshot.rewards.where((item) => item.id == id).firstOrNull;
}
