import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';

abstract interface class RewardsRepository {
  Future<RewardsSnapshot> load({bool forceRefresh = false});
  Future<Reward?> cachedReward(String id);
}
