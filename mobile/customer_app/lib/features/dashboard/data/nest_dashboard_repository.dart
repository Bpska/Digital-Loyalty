import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';

final class NestDashboardRepository implements DashboardRepository {
  NestDashboardRepository(this._api);
  final ApiClient _api;

  @override
  Future<CustomerDashboard> loadDashboard({bool forceRefresh = false}) async {
    // This request is intentionally isolated here. It becomes live only after the
    // NestJS endpoint is implemented and included in generated OpenAPI sources.
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/customer/dashboard',
    );
    return CustomerDashboard.fromJson(response.data!);
  }
}
