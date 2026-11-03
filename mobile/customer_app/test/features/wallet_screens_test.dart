import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/wallet/presentation/business_loyalty_card_detail_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/offline_wallet_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/points_history_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/wallet_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/notifications', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/rewards', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/coupons', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet/cards/:id', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet/history', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet/offline', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/checkin', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    overrides: [
      dashboardRepositoryProvider.overrideWithValue(_EmptyDashboardRepository()),
    ],
    child: MaterialApp.router(
      theme: AppTheme.lightTheme,
      routerConfig: router,
    ),
  );
}

/// Returns a dashboard with no wallets so WalletScreen shows its sample cards.
final class _EmptyDashboardRepository implements DashboardRepository {
  static const _empty = CustomerDashboard(
    customerName: 'Test Customer',
    wallets: [],
    rewards: [],
    coupons: [],
    recentVisits: [],
  );

  @override
  Future<CustomerDashboard> loadDashboard({bool forceRefresh = false}) async =>
      _empty;

  @override
  Stream<ResourceState<CustomerDashboard>> watchDashboard({
    bool forceRefresh = false,
  }) =>
      Stream.value(
        const ResourceState(data: _empty, status: ResourceStatus.fresh),
      );
}

void main() {
  group('Batch 3 — Wallet & Loyalty Cards Screens', () {
    testWidgets('WalletScreen renders passbook banner, tabs, filters, and stamp cards', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const WalletScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Wallet'), findsOneWidget);
      expect(find.text('PASSBOOK BALANCE'), findsOneWidget);
      expect(find.text('1,240'), findsOneWidget);
      expect(find.text('Loyalty Cards (4)'), findsOneWidget);
      expect(find.text('Rewards (2)'), findsOneWidget);
      expect(find.text('Coupons (5)'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('Fresh Basket Mart'), findsOneWidget);
      expect(find.text('Spice Route Kitchen'), findsOneWidget);
      expect(find.text('Glow Studio Salon'), findsOneWidget);
      expect(find.text('Offline Passbook & Vouchers'), findsOneWidget);

      // Tap Rewards Tab
      await tester.tap(find.text('Rewards (2)'));
      await tester.pumpAndSettle();
      expect(find.text('2 Unlocked Rewards Ready'), findsOneWidget);

      // Tap Coupons Tab
      await tester.tap(find.text('Coupons (5)'));
      await tester.pumpAndSettle();
      expect(find.text('5 Active Discount Coupons'), findsOneWidget);
    });

    testWidgets('BusinessLoyaltyCardDetailScreen renders merchant profile, stamps, tier, and history', (
      tester,
    ) async {
      await tester.pumpWidget(
        _wrap(const BusinessLoyaltyCardDetailScreen(businessId: 'masala-brew')),
      );
      await tester.pumpAndSettle();

      expect(find.text('Loyalty Card'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('Cold Coffee Stamp Pass'), findsOneWidget);
      expect(find.text('7 / 10 Stamps'), findsOneWidget);
      expect(find.text('340'), findsOneWidget);
      expect(find.text('Silver Tier'), findsOneWidget);
      expect(find.text('How to earn stamps & points'), findsOneWidget);
      expect(find.text('Rewards you can unlock'), findsOneWidget);
      expect(find.text('Free Masala Chai'), findsOneWidget);
      expect(find.text('Your visits here'), findsOneWidget);
      expect(find.text('Scan QR at Counter'), findsOneWidget);

      // Redeem chai interaction (scroll into view first)
      await tester.ensureVisible(find.text('Redeem Now'));
      await tester.tap(find.text('Redeem Now'));
      await tester.pumpAndSettle();
      expect(find.text('Redeemed'), findsOneWidget);
    });

    testWidgets('PointsHistoryScreen renders running balance, filter chips, and timeline ledger', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const PointsHistoryScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Points History'), findsOneWidget);
      expect(find.text('AVAILABLE BALANCE'), findsOneWidget);
      expect(find.text('1,240'), findsOneWidget);
      expect(find.text('+2,180'), findsOneWidget);
      expect(find.text('−920'), findsOneWidget);
      expect(find.text('−20'), findsOneWidget);

      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('Fresh Basket Mart'), findsOneWidget);
      expect(find.text('Spice Route Kitchen'), findsOneWidget);

      // Filter by Earned
      await tester.tap(find.widgetWithText(FilterChip, 'Earned (+)'));
      await tester.pumpAndSettle();
      expect(find.text('Masala Brew Café'), findsWidgets);

      // Filter by Expired (tap the FilterChip specifically)
      await tester.tap(find.widgetWithText(FilterChip, 'Expired'));
      await tester.pumpAndSettle();
      expect(find.text('Quarterly Expiry'), findsOneWidget);
    });

    testWidgets('OfflineWalletScreen renders offline banner, cached points, barcode, and vouchers', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const OfflineWalletScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Offline Wallet'), findsOneWidget);
      expect(find.text('You\'re offline'), findsOneWidget);
      expect(find.text('OFFLINE BALANCE (VERIFIED)'), findsOneWidget);
      expect(find.text('1,240'), findsOneWidget);
      expect(find.text('Merchant Passbook'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('Spice Route Kitchen'), findsOneWidget);
      expect(find.text('Saved Offline Vouchers'), findsOneWidget);
      expect(find.text('20% OFF next dine-in at Masala Brew'), findsOneWidget);
      expect(find.text('Free Dessert with any Meal'), findsOneWidget);

      // Toggle QR drawer
      await tester.tap(find.text('Show Offline Membership QR'));
      await tester.pumpAndSettle();
      expect(find.text('Hide Offline QR'), findsOneWidget);
      expect(find.text('BP-SEC-9842-8810'), findsOneWidget);
    });
  });
}
