import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';

final class FakeDashboardRepository implements DashboardRepository {
  @override
  Future<CustomerDashboard> loadDashboard({bool forceRefresh = false}) async {
    await Future<void>.delayed(const Duration(milliseconds: 450));
    final now = DateTime.now();
    return CustomerDashboard(
      customerName: 'Demo Customer',
      updatedAt: now,
      bannerUrls: const [],
      wallets: const [
        LoyaltyWallet(
          businessId: 'demo-cafe',
          businessName: 'Brew House Café',
          points: 340,
          stamps: 4,
          target: 8,
          loyaltyType: 'STAMPS',
          rewardTitle: 'Free signature coffee',
        ),
        LoyaltyWallet(
          businessId: 'demo-salon',
          businessName: 'Glamour Studio',
          points: 680,
          stamps: 0,
          target: 1000,
          loyaltyType: 'POINTS',
          rewardTitle: '₹250 service voucher',
        ),
      ],
      rewards: [
        CustomerReward(
          id: 'reward-1',
          businessName: 'Brew House Café',
          title: 'Free cookie',
          status: 'READY',
          code: 'DEMO-COOKIE',
          expiresAt: now.add(const Duration(days: 14)),
        ),
      ],
      coupons: [
        CustomerCoupon(
          id: 'coupon-1',
          businessName: 'Glamour Studio',
          title: '20% off your next visit',
          description: 'Valid on services above ₹500',
          claimed: false,
          expiresAt: now.add(const Duration(days: 10)),
        ),
      ],
      recentVisits: [
        RecentVisit(
          id: 'visit-1',
          businessName: 'Brew House Café',
          branchName: 'Central Branch',
          occurredAt: now.subtract(const Duration(days: 1)),
          summary: '+1 stamp',
        ),
      ],
    );
  }

  @override
  Stream<ResourceState<CustomerDashboard>> watchDashboard({
    bool forceRefresh = false,
  }) async* {
    yield const ResourceState(status: ResourceStatus.loading);
    final data = await loadDashboard(forceRefresh: forceRefresh);
    yield ResourceState(
      data: data,
      status: ResourceStatus.fresh,
      lastUpdated: DateTime.now(),
    );
  }
}
