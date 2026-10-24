import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/rewards_repository.dart';

part 'rewards_controller.g.dart';

@riverpod
class RewardsController extends _$RewardsController {
  bool _disposed = false;

  @override
  Future<RewardsSnapshot> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(rewardsRepositoryProvider).load();
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref.read(rewardsRepositoryProvider).load(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
    }
  }
}

@Riverpod(keepAlive: true)
RewardsRepository rewardsRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');

@riverpod
Future<Reward?> rewardById(Ref ref, String id) async {
  final current = ref.watch(rewardsControllerProvider).value;
  final inMemory = current?.rewards
      .where((reward) => reward.id == id)
      .firstOrNull;
  return inMemory ?? ref.read(rewardsRepositoryProvider).cachedReward(id);
}
