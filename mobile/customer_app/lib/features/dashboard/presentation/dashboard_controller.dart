import 'dart:async';

import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';
import 'package:scanloyal_customer/services/widget_service.dart';

part 'dashboard_controller.g.dart';

@riverpod
class DashboardController extends _$DashboardController {
  bool _disposed = false;

  void _syncWidget(CustomerDashboard dashboard) {
    final totalPoints = dashboard.wallets.fold<int>(0, (sum, w) => sum + w.points);
    final firstWallet = dashboard.wallets.isNotEmpty ? dashboard.wallets.first : null;
    final nextReward = firstWallet != null && firstWallet.rewardTitle.isNotEmpty
        ? (firstWallet.stamps > 0 && firstWallet.target > firstWallet.stamps
            ? '${firstWallet.rewardTitle} in ${firstWallet.target - firstWallet.stamps} visits'
            : firstWallet.rewardTitle)
        : (dashboard.rewards.isNotEmpty
            ? dashboard.rewards.first.title
            : 'Earn points on your next visit');

    WidgetService.updateHeyLaneWidget(
      points: totalPoints,
      nextReward: nextReward,
    );
  }

  @override
  Future<CustomerDashboard> build() async {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    final dashboard = await ref.read(dashboardRepositoryProvider).loadDashboard();
    _syncWidget(dashboard);
    return dashboard;
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref
          .read(dashboardRepositoryProvider)
          .loadDashboard(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
      final val = next.value;
      if (val != null) {
        _syncWidget(val);
      }
    }
  }
}

@riverpod
Stream<ResourceState<CustomerDashboard>> dashboardResource(Ref ref) {
  final repo = ref.watch(dashboardRepositoryProvider);
  return repo.watchDashboard(forceRefresh: true);
}

@Riverpod(keepAlive: true)
DashboardRepository dashboardRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
