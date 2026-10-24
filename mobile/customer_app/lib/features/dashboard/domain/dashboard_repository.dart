import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';

abstract interface class DashboardRepository {
  Future<CustomerDashboard> loadDashboard({bool forceRefresh = false});

  Stream<ResourceState<CustomerDashboard>> watchDashboard({bool forceRefresh = false});
}

abstract interface class DashboardCache {
  Future<CustomerDashboard?> read();
  Future<void> write(CustomerDashboard dashboard);
  Future<void> clear();
}
