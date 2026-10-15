import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/rewards/data/fake_rewards_repository.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';

void main() {
  test('loads reward and points fixtures', () async {
    final repository = FakeRewardsRepository();

    final snapshot = await repository.load();

    expect(snapshot.rewards, isNotEmpty);
    expect(snapshot.points, isNotEmpty);
    expect(snapshot.rewards.first.status, RewardStatus.unlocked);
  });

  test('looks up a cached reward by id', () async {
    final repository = FakeRewardsRepository();

    final reward = await repository.cachedReward('ready-1');
    final missing = await repository.cachedReward('missing');

    expect(reward?.code, 'BREW-4821');
    expect(missing, isNull);
  });
}
