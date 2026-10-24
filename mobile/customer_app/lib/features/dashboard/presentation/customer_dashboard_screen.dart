import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/local_first_status_banner.dart';
import 'package:scanloyal_customer/core/widgets/search_field.dart';
import 'package:scanloyal_customer/core/widgets/section_header.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_skeleton_screen.dart';

class CustomerDashboardScreen extends ConsumerStatefulWidget {
  const CustomerDashboardScreen({super.key});

  @override
  ConsumerState<CustomerDashboardScreen> createState() =>
      _CustomerDashboardScreenState();
}

class _CustomerDashboardScreenState
    extends ConsumerState<CustomerDashboardScreen> {
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _refreshDashboard() async {
    ref.invalidate(dashboardResourceProvider);
    try {
      await ref.read(dashboardResourceProvider.future);
    } catch (e) {
      debugPrint('Dashboard refresh error: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final resourceAsync = ref.watch(dashboardResourceProvider);
    final resource = resourceAsync.value;

    if (resourceAsync.isLoading ||
        resource == null ||
        (resource.isLoading && !resource.hasData)) {
      return const Scaffold(
        backgroundColor: AppColors.canvas,
        body: SafeArea(child: HomeSkeletonScreen(asChild: true)),
      );
    }

    if (!resource.hasData) {
      return Scaffold(
        backgroundColor: AppColors.canvas,
        body: SafeArea(
          child: _buildErrorState(
            context,
            resource.errorMessage ?? resourceAsync.error?.toString(),
          ),
        ),
      );
    }

    final data = resource.data!;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _refreshDashboard,
          color: AppColors.deepTeal,
          child: SingleChildScrollView(
            key: const PageStorageKey('customer_dashboard_scroll_key'),
            padding: const EdgeInsets.only(bottom: 100),
            physics: const AlwaysScrollableScrollPhysics(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                LocalFirstStatusBanner(
                  status: resource.status,
                  lastUpdated: resource.lastUpdated,
                  onRefresh: _refreshDashboard,
                ),
                // 1. Top Bar / Header
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.gutter,
                    vertical: AppSpacing.xs,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                data.customerName.isNotEmpty
                                    ? 'Hi ${data.customerName}'
                                    : 'Welcome',
                                style: theme.textTheme.headlineSmall?.copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Text('👋', style: TextStyle(fontSize: 20)),
                            ],
                          ),
                          InkWell(
                            onTap: () => context.push('/explore/map'),
                            borderRadius: BorderRadius.circular(AppRadius.full),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 2),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.location_on_rounded,
                                    size: 16,
                                    color: AppColors.deepTeal,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Discover nearby stores',
                                    style: theme.textTheme.labelMedium
                                        ?.copyWith(
                                          fontWeight: FontWeight.bold,
                                          color: AppColors.textPrimary,
                                        ),
                                  ),
                                  const Icon(
                                    Icons.chevron_right_rounded,
                                    size: 16,
                                    color: AppColors.textSecondary,
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),

                      // Notification Button
                      IconButton(
                        onPressed: () => context.push('/notifications'),
                        icon: Container(
                          width: 40,
                          height: 40,
                          decoration: const BoxDecoration(
                            color: AppColors.surfaceContainerLow,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.notifications_outlined,
                            color: AppColors.textPrimary,
                            size: 22,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // 2. Search Bar
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.gutter,
                    vertical: AppSpacing.xs,
                  ),
                  child: SearchField(
                    hintText: 'Search cafés, stores, offers...',
                    controller: _searchController,
                    onChanged: (_) {},
                  ),
                ),

                const SizedBox(height: AppSpacing.xs),

                // 3. Category Filter Chips
                const _DashboardCategoryFilterChips(),

                const SizedBox(height: AppSpacing.md),

                // 4. Rewards Strip (renders only when rewards exist)
                if (data.rewards.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: InkWell(
                      onTap: () => context.push('/rewards'),
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      child: Container(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        decoration: BoxDecoration(
                          color: AppColors.saffron.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(AppRadius.lg),
                          border: Border.all(
                            color: AppColors.saffron.withValues(alpha: 0.4),
                          ),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              decoration: BoxDecoration(
                                color: AppColors.saffron,
                                borderRadius:
                                    BorderRadius.circular(AppRadius.md),
                              ),
                              child: const Center(
                                child:
                                    Text('🎁', style: TextStyle(fontSize: 20)),
                              ),
                            ),
                            const SizedBox(width: AppSpacing.sm),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${data.rewards.length} ${data.rewards.length == 1 ? 'reward' : 'rewards'} ready to use',
                                    style: theme.textTheme.titleSmall?.copyWith(
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.saffronDark,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${data.rewards.first.title} at ${data.rewards.first.businessName}',
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: AppColors.textPrimary,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                color: AppColors.saffron.withValues(alpha: 0.3),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.arrow_forward_rounded,
                                size: 18,
                                color: AppColors.saffronDark,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                if (data.rewards.isNotEmpty)
                  const SizedBox(height: AppSpacing.lg),

                // 5. Section: My Loyalty Cards (dynamic)
                SectionHeader(
                  title: 'My loyalty cards',
                  actionLabel: data.wallets.isNotEmpty
                      ? 'View all (${data.wallets.length})'
                      : '',
                  onAction: data.wallets.isNotEmpty
                      ? () => context.push('/loyalty-history')
                      : null,
                ),

                const SizedBox(height: AppSpacing.xs),

                if (data.wallets.isNotEmpty)
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Row(
                      children: data.wallets.map((wallet) {
                        final total =
                            wallet.target > 0 ? wallet.target : 10;
                        return Padding(
                          padding: const EdgeInsets.only(right: 14),
                          child: InkWell(
                            onTap: () => context.push(
                              '/wallet/cards/${wallet.businessId}',
                            ),
                            borderRadius:
                                BorderRadius.circular(AppRadius.lg),
                            child: _buildLoyaltyStampCard(
                              title: wallet.businessName,
                              distance: 'Member',
                              rating: '★ 4.8',
                              points: '+${wallet.points} pts',
                              currentStamps: wallet.stamps,
                              totalStamps: total,
                              perkText: wallet.rewardTitle.isNotEmpty
                                  ? wallet.rewardTitle
                                  : 'Collect stamps to unlock reward',
                              icon: wallet.loyaltyType == 'STAMPS'
                                  ? Icons.local_cafe_rounded
                                  : Icons.stars_rounded,
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  )
                else
                  _buildEmptyWalletsCard(context),

                const SizedBox(height: AppSpacing.lg),

                // 6. Section: Offers & Coupons (dynamic)
                SectionHeader(
                  title: 'Offers & coupons',
                  actionLabel:
                      data.coupons.isNotEmpty ? 'See all' : 'Browse',
                  onAction: () => context.push('/coupons'),
                ),

                const SizedBox(height: AppSpacing.xs),

                if (data.coupons.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Column(
                      children: data.coupons.map((coupon) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _buildOfferTile(
                            badge: coupon.claimed
                                ? 'Claimed'
                                : 'Special Offer',
                            title: coupon.title,
                            merchant: coupon.businessName,
                            meta: coupon.description,
                            icon: Icons.local_offer_rounded,
                            onTap: () =>
                                context.push('/coupons/${coupon.id}'),
                          ),
                        );
                      }).toList(),
                    ),
                  )
                else
                  _buildEmptyCouponsCard(context),

                const SizedBox(height: AppSpacing.lg),

                // 7. Section: Hotel Stays & Getaways
                SectionHeader(
                  title: 'Hotel stays & getaways',
                  actionLabel: 'Explore all',
                  onAction: () => context.push('/hotel/search'),
                ),

                const SizedBox(height: AppSpacing.xs),

                _buildHotelPromoCard(context),

                const SizedBox(height: AppSpacing.lg),

                // 8. Section: Recent Activity (dynamic)
                SectionHeader(
                  title: 'Recent activity',
                  actionLabel: '',
                  onAction: null,
                ),

                const SizedBox(height: AppSpacing.xs),

                if (data.recentVisits.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppColors.surfaceLight,
                        borderRadius: BorderRadius.circular(AppRadius.lg),
                        border: Border.all(color: AppColors.outlineVariant),
                      ),
                      child: Column(
                        children: data.recentVisits.map((visit) {
                          return _buildRecentVisitRow(
                            icon: Icons.storefront_rounded,
                            iconColor: AppColors.deepTeal,
                            title: visit.businessName,
                            subtitle:
                                '${visit.branchName} • ${visit.summary}',
                            pointsBadge: 'Visited',
                          );
                        }).toList(),
                      ),
                    ),
                  )
                else
                  _buildEmptyVisitsCard(context),

                const SizedBox(height: AppSpacing.xl),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLoyaltyStampCard({
    required String title,
    required String distance,
    required String rating,
    required String points,
    required int currentStamps,
    required int totalStamps,
    required String perkText,
    required IconData icon,
  }) {
    final theme = Theme.of(context);
    final percent = ((currentStamps / totalStamps) * 100).round();

    return Container(
      width: 280,
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.outlineVariant),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 4,
                      children: [
                        Text(
                          distance,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const Text(
                          '•',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                        const Icon(
                          Icons.star_rounded,
                          size: 14,
                          color: AppColors.saffronDark,
                        ),
                        Text(
                          rating,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: AppColors.saffronDark,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.saffron.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(AppRadius.full),
                ),
                child: Text(
                  points,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.saffronDark,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.sm),

          // Stamp progress container
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '$currentStamps/$totalStamps stamps',
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    Text(
                      '$percent%',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: AppColors.saffronDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: List.generate(totalStamps, (index) {
                    final isFilled = index < currentStamps;
                    final isTarget = index == totalStamps - 1;
                    return Container(
                      width: 26,
                      height: 26,
                      decoration: BoxDecoration(
                        color: isFilled
                            ? AppColors.saffron
                            : isTarget
                            ? AppColors.saffron.withValues(alpha: 0.2)
                            : AppColors.surfaceContainerHigh,
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: isFilled
                            ? const Icon(
                                Icons.check_rounded,
                                size: 14,
                                color: Colors.black,
                              )
                            : isTarget
                            ? Icon(icon, size: 14, color: AppColors.saffronDark)
                            : Container(
                                width: 4,
                                height: 4,
                                decoration: BoxDecoration(
                                  color: AppColors.outlineVariant,
                                  shape: BoxShape.circle,
                                ),
                              ),
                      ),
                    );
                  }),
                ),
              ],
            ),
          ),

          const SizedBox(height: 8),

          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.saffron.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.redeem_rounded,
                  size: 14,
                  color: AppColors.saffronDark,
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    perkText,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppColors.saffronDark,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOfferTile({
    required String badge,
    required String title,
    required String merchant,
    required String meta,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    final theme = Theme.of(context);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.outlineVariant),
        ),
        child: Row(
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: AppColors.coral.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppRadius.md),
              ),
              child: Icon(icon, color: AppColors.coral, size: 24),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.coral,
                          borderRadius: BorderRadius.circular(AppRadius.full),
                        ),
                        child: Text(
                          badge,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          meta,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    title,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    merchant,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              color: AppColors.deepTeal,
              size: 22,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRecentVisitRow({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String subtitle,
    required String pointsBadge,
  }) {
    final theme = Theme.of(context);

    return Padding(
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: iconColor.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 20),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.saffron.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(AppRadius.full),
                      ),
                      child: Text(
                        pointsBadge,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: AppColors.saffronDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyWalletsCard(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.lg),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.outlineVariant),
        ),
        child: Column(
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: AppColors.saffron.withValues(alpha: 0.15),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.qr_code_scanner_rounded,
                size: 28,
                color: AppColors.saffronDark,
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            const Text(
              'Collect Your First Stamp',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Scan a QR code at any participating café or store to earn loyalty stamps and unlock free perks.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            FilledButton.icon(
              onPressed: () => context.push('/scan'),
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.deepTeal,
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.lg,
                  vertical: 10,
                ),
              ),
              icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
              label: const Text('Scan Store QR'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyCouponsCard(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.outlineVariant),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: AppColors.coral.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppRadius.md),
              ),
              child: const Icon(
                Icons.discount_rounded,
                color: AppColors.coral,
                size: 24,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Exclusive Member Deals',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Special merchant vouchers and discounts will appear here.',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.xs),
            OutlinedButton(
              onPressed: () => context.push('/coupons'),
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                side: const BorderSide(color: AppColors.deepTeal),
              ),
              child: const Text('Browse', style: TextStyle(fontSize: 12)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHotelPromoCard(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: InkWell(
        onTap: () => context.push('/hotel/search'),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: Container(
          padding: const EdgeInsets.all(AppSpacing.md),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [AppColors.deepTeal, Color(0xFF0D5C58)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.hotel_rounded,
                  color: Colors.white,
                  size: 26,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Boutique Stays & Getaways',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Book verified resorts and earn extra loyalty points.',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.white70,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(
                Icons.arrow_forward_ios_rounded,
                color: Colors.white70,
                size: 16,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmptyVisitsCard(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.outlineVariant),
        ),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerHigh,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.receipt_long_rounded,
                color: AppColors.textSecondary,
                size: 20,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'No check-ins yet',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Your store visits and redemptions will show up here.',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildErrorState(BuildContext context, String? technicalMessage) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.gutter),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              size: 56,
              color: AppColors.textSecondary,
            ),
            const SizedBox(height: AppSpacing.md),
            const Text(
              'Unable to load dashboard',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            const Text(
              'Please check your internet connection and try again.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textSecondary),
            ),
            if (technicalMessage != null && technicalMessage.isNotEmpty) ...[
              const SizedBox(height: AppSpacing.sm),
              Text(
                technicalMessage,
                textAlign: TextAlign.center,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                FilledButton.icon(
                  onPressed: _refreshDashboard,
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.deepTeal,
                  ),
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('Retry'),
                ),
                const SizedBox(width: 12),
                OutlinedButton.icon(
                  onPressed: () => context.push('/login'),
                  icon: const Icon(Icons.login_rounded),
                  label: const Text('Log In'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

final class _DashboardCategoryFilterChips extends StatefulWidget {
  const _DashboardCategoryFilterChips();

  @override
  State<_DashboardCategoryFilterChips> createState() =>
      _DashboardCategoryFilterChipsState();
}

final class _DashboardCategoryFilterChipsState
    extends State<_DashboardCategoryFilterChips> {
  String _selectedCategory = 'Cafés';

  static const _categories = [
    ('Cafés', '☕', Icons.local_cafe_rounded),
    ('Restaurants', '🍽️', Icons.restaurant_rounded),
    ('Kirana', '🛒', Icons.storefront_rounded),
    ('Hotels', '🏨', Icons.hotel_rounded),
    ('Salons', '✂️', Icons.content_cut_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: Row(
        children: _categories.map((cat) {
          final isSelected = _selectedCategory == cat.$1;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: ChoiceChip(
              avatar: Text(cat.$2, style: const TextStyle(fontSize: 14)),
              label: Text(cat.$1),
              selected: isSelected,
              selectedColor: AppColors.deepTeal,
              backgroundColor: AppColors.surfaceLight,
              labelStyle: TextStyle(
                color: isSelected ? Colors.white : AppColors.textPrimary,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                fontSize: 13,
              ),
              onSelected: (selected) {
                if (selected) {
                  if (cat.$1 == 'Hotels') {
                    context.push('/hotel/search');
                  } else {
                    setState(() => _selectedCategory = cat.$1);
                  }
                }
              },
            ),
          );
        }).toList(),
      ),
    );
  }
}
