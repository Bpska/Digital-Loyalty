import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_controller.dart';
import 'package:scanloyal_customer/features/vip_pass/vip_pass_provider.dart';
import 'package:scanloyal_customer/screens/passes_screen.dart';

class PassesTabPlaceholderScreen extends ConsumerWidget {
  final ScrollController scrollController;

  const PassesTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashStream = ref.watch(dashboardResourceProvider);
    final rewardsAsync = ref.watch(rewardsControllerProvider);
    final vipPassesAsync = ref.watch(customerVipPassesProvider);
    final vipData = vipPassesAsync.value ?? const CustomerVipPassesPayload();

    return dashStream.when(
      loading: () => PassesScreen(
        scrollController: scrollController,
        isLoading: true,
      ),
      error: (err, _) => PassesScreen(
        scrollController: scrollController,
        errorMessage: err.toString(),
        onRetry: () {
          ref.invalidate(dashboardResourceProvider);
          ref.invalidate(customerVipPassesProvider);
        },
      ),
      data: (state) {
        final pointsHistory = rewardsAsync.when(
          data: (snap) => snap.points,
          loading: () => null,
          error: (_, __) => null,
        );
        return PassesScreen(
          scrollController: scrollController,
          wallets: state.data?.wallets,
          coupons: state.data?.coupons,
          rewards: state.data?.rewards,
          pointsHistory: pointsHistory,
          vipPasses: vipData.passes,
          vipProgress: vipData.progress,
          customerName: state.data?.customerName,
          isLoading: state.isLoading,
          isOffline: state.isOffline,
          errorMessage: state.errorMessage,
          onRetry: () {
            ref.invalidate(dashboardResourceProvider);
            ref.invalidate(rewardsControllerProvider);
            ref.invalidate(customerVipPassesProvider);
          },
        );
      },
    );
  }
}
