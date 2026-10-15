import 'dart:async';

import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';

part 'dashboard_controller.g.dart';

@riverpod
class DashboardController extends _$DashboardController {
  @override
  Future<CustomerDashboard> build() =>
      ref.read(dashboardRepositoryProvider).loadDashboard();

  Future<void> refresh() async {
    state = await AsyncValue.guard(
      () => ref
          .read(dashboardRepositoryProvider)
          .loadDashboard(forceRefresh: true),
    );
  }
}

@Riverpod(keepAlive: true)
DashboardRepository dashboardRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
