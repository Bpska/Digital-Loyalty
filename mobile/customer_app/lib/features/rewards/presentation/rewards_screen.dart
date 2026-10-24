import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_controller.dart';

/// API-backed rewards and points page. No presentation/demo records live here.
final class RewardsScreen extends ConsumerWidget {
  const RewardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rewardsControllerProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Rewards')),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => _LoadError(
          message: error.toString(),
          onRetry: () => ref.read(rewardsControllerProvider.notifier).refresh(),
        ),
        data: (snapshot) => RefreshIndicator(
          onRefresh: () =>
              ref.read(rewardsControllerProvider.notifier).refresh(),
          child: snapshot.rewards.isEmpty && snapshot.points.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: const [
                    SizedBox(
                      height: 320,
                      child: Center(child: Text('No rewards or points yet.')),
                    ),
                  ],
                )
              : ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      'Available rewards',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 10),
                    if (snapshot.rewards.isEmpty)
                      const Card(
                        child: Padding(
                          padding: EdgeInsets.all(20),
                          child: Text('No rewards available.'),
                        ),
                      )
                    else
                      ...snapshot.rewards.map(
                        (reward) => _RewardTile(reward: reward),
                      ),
                    const SizedBox(height: 24),
                    Text(
                      'Points activity',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 10),
                    if (snapshot.points.isEmpty)
                      const Card(
                        child: Padding(
                          padding: EdgeInsets.all(20),
                          child: Text('No points activity yet.'),
                        ),
                      )
                    else
                      ...snapshot.points.map(
                        (entry) => Card(
                          child: ListTile(
                            title: Text(entry.businessName),
                            subtitle: Text(
                              '${entry.reason} - ${DateFormat.yMMMd().format(entry.occurredAt)}',
                            ),
                            trailing: Text(
                              entry.delta >= 0
                                  ? '+${entry.delta}'
                                  : '${entry.delta}',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: entry.delta >= 0
                                    ? Colors.green
                                    : Colors.red,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
        ),
      ),
    );
  }
}

final class _RewardTile extends StatelessWidget {
  const _RewardTile({required this.reward});
  final Reward reward;
  @override
  Widget build(BuildContext context) {
    final usable = reward.status == RewardStatus.unlocked;
    return Card(
      child: ListTile(
        leading: Icon(usable ? Icons.card_giftcard : Icons.lock_outline),
        title: Text(reward.title),
        subtitle: Text(
          '${reward.businessName}${reward.expiresAt == null ? '' : ' ? Expires ${DateFormat.yMMMd().format(reward.expiresAt!)}'}',
        ),
        trailing: TextButton(
          onPressed: usable
              ? () => context.push('/rewards/${reward.id}')
              : null,
          child: Text(usable ? 'Use' : reward.status.name),
        ),
      ),
    );
  }
}

final class _LoadError extends StatelessWidget {
  const _LoadError({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.cloud_off, size: 48),
          const SizedBox(height: 12),
          const Text(
            'Unable to load rewards',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            maxLines: 4,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh),
            label: const Text('Retry'),
          ),
        ],
      ),
    ),
  );
}
