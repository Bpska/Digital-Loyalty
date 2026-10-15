import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/dashboard/data/fake_dashboard_repository.dart';

void main() {
  test('fixture provides recognizable dashboard states', () async {
    final dashboard = await FakeDashboardRepository().loadDashboard();
    expect(dashboard.wallets, isNotEmpty);
    expect(dashboard.rewards.any((reward) => reward.status == 'READY'), isTrue);
    expect(dashboard.coupons, isNotEmpty);
    expect(dashboard.recentVisits, isNotEmpty);
    expect(dashboard.updatedAt, isNotNull);
  });
}
