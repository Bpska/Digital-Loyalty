import 'dart:async';

import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';

part 'dashboard_controller.g.dart';

@riverpod
class DashboardController extends _$DashboardController {
  bool _disposed = false;

  @override
  Future<CustomerDashboard> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(dashboardRepositoryProvider).loadDashboard();
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref
          .read(dashboardRepositoryProvider)
          .loadDashboard(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
    }
  }
}

@riverpod
Stream<ResourceState<CustomerDashboard>> dashboardResource(Ref ref) {
  final repo = ref.watch(dashboardRepositoryProvider);
  return repo.watchDashboard();
}

@Riverpod(keepAlive: true)
DashboardRepository dashboardRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
