import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Screen 46 — Activity History
/// Chronological feed of all user activity (visits, orders, bookings,
/// coin events) grouped by date, with filter chips and monthly stats.
final class ActivityFeedScreen extends StatefulWidget {
  const ActivityFeedScreen({super.key});

  @override
  State<ActivityFeedScreen> createState() => _ActivityFeedScreenState();
}

// ─────────────────────────────────────────────────────────────────────────────
// Data models
// ─────────────────────────────────────────────────────────────────────────────

enum _ActivityCategory { all, visits, orders, points, bookings }

typedef _FilterChip = ({
  _ActivityCategory category,
  String label,
  IconData icon,
  int count,
});

typedef _ActivityItem = ({
  String title,
  String subtitle,
  String? detail,
  String timeOrBadge,
  IconData icon,
  Color iconBg,
  Color iconColor,
  String? amountLabel,
  String? amountSub,
  String? badgeLabel,
  Color? badgeColor,
  bool showReceiptLink,
  _ActivityCategory category,
});

// ─────────────────────────────────────────────────────────────────────────────

final class _ActivityFeedScreenState extends State<ActivityFeedScreen> {
  _ActivityCategory _activeCategory = _ActivityCategory.all;

  static const List<_FilterChip> _chips = [
    (
      category: _ActivityCategory.all,
      label: 'All',
      icon: Icons.apps,
      count: 28,
    ),
    (
      category: _ActivityCategory.visits,
      label: 'Visits',
      icon: Icons.storefront_outlined,
      count: 0,
    ),
    (
      category: _ActivityCategory.orders,
      label: 'Orders',
      icon: Icons.receipt_long_outlined,
      count: 0,
    ),
    (
      category: _ActivityCategory.points,
      label: 'Points',
      icon: Icons.monetization_on_outlined,
      count: 0,
    ),
    (
      category: _ActivityCategory.bookings,
      label: 'Bookings',
      icon: Icons.hotel_outlined,
      count: 0,
    ),
  ];

  static const List<_ActivityItem> _todayItems = [
    (
      title: 'Hotel Booking Confirmed',
      subtitle: 'Hotel Kalinga Residency, Puri · 2 Nights',
      detail: null,
      timeOrBadge: '',
      icon: Icons.hotel_outlined,
      iconBg: AppColors.primaryFixed,
      iconColor: AppColors.primary,
      amountLabel: '₹6,494',
      amountSub: 'via UPI',
      badgeLabel: '+260 Coins (Pending checkout)',
      badgeColor: null,
      showReceiptLink: false,
      category: _ActivityCategory.bookings,
    ),
    (
      title: 'Reward Redeemed',
      subtitle: 'Masala Brew Café · Saheed Nagar',
      detail: 'Free Cold Coffee (Regular) · Saved ₹120',
      timeOrBadge: '',
      icon: Icons.redeem_outlined,
      iconBg: AppColors.loyaltyContainer,
      iconColor: AppColors.loyalty,
      amountLabel: '-1 Free Reward',
      amountSub: '0/10 Stamps reset',
      badgeLabel: null,
      badgeColor: null,
      showReceiptLink: false,
      category: _ActivityCategory.visits,
    ),
    (
      title: 'Dine-in Order #A112',
      subtitle: 'Masala Brew Café · Table T4',
      detail: 'Cold Coffee, Masala Chai, Veg Sandwich',
      timeOrBadge: '04:12 PM',
      icon: Icons.restaurant_outlined,
      iconBg: AppColors.primaryFixed,
      iconColor: AppColors.primary,
      amountLabel: '₹270',
      amountSub: null,
      badgeLabel: '+27 BP Coins',
      badgeColor: null,
      showReceiptLink: true,
      category: _ActivityCategory.orders,
    ),
    (
      title: 'Check-in Approved',
      subtitle: 'Masala Brew Café · Saheed Nagar',
      detail: '03:45 PM · Verified by cashier',
      timeOrBadge: 'Stamp #7/10',
      icon: Icons.qr_code_scanner_outlined,
      iconBg: AppColors.primaryFixed,
      iconColor: AppColors.primaryContainer,
      amountLabel: null,
      amountSub: null,
      badgeLabel: null,
      badgeColor: null,
      showReceiptLink: false,
      category: _ActivityCategory.visits,
    ),
  ];

  static const List<_ActivityItem> _yesterdayItems = [
    (
      title: 'Cashback Coins Credited',
      subtitle: 'Spice Route Kitchen · Jaydev Vihar',
      detail: 'Bill payment ₹450',
      timeOrBadge: '',
      icon: Icons.stars_outlined,
      iconBg: AppColors.loyaltyContainer,
      iconColor: AppColors.loyalty,
      amountLabel: '+45 Coins',
      amountSub: '10% Instant',
      badgeLabel: null,
      badgeColor: null,
      showReceiptLink: false,
      category: _ActivityCategory.points,
    ),
    (
      title: 'Store Visit',
      subtitle: 'Glow Studio Salon · Bhubaneswar',
      detail: 'Stamp card updated',
      timeOrBadge: 'Stamp #4/6',
      icon: Icons.location_on_outlined,
      iconBg: AppColors.primaryFixed,
      iconColor: AppColors.primary,
      amountLabel: null,
      amountSub: null,
      badgeLabel: null,
      badgeColor: null,
      showReceiptLink: false,
      category: _ActivityCategory.visits,
    ),
  ];

  List<_ActivityItem> _filtered(List<_ActivityItem> items) {
    if (_activeCategory == _ActivityCategory.all) return items;
    return items.where((i) => i.category == _activeCategory).toList();
  }

  // ── filter chips ──────────────────────────────────────────────────────────

  Widget _buildFilterChips() {
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
        itemCount: _chips.length,
        separatorBuilder: (_, __) =>
            const SizedBox(width: AppSpacing.xs),
        itemBuilder: (_, i) {
          final chip = _chips[i];
          final isActive = _activeCategory == chip.category;
          return GestureDetector(
            onTap: () => setState(() => _activeCategory = chip.category),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: isActive
                    ? AppColors.primary
                    : AppColors.surfaceContainer,
                borderRadius: AppRadius.pillBorder,
                boxShadow: isActive
                    ? [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.25),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ]
                    : null,
              ),
              child: Row(
                children: [
                  if (chip.category != _ActivityCategory.all) ...[
                    Icon(chip.icon,
                        size: 18,
                        color: isActive
                            ? AppColors.onPrimary
                            : AppColors.onSurfaceVariant),
                    const SizedBox(width: 6),
                  ],
                  Text(
                    chip.label,
                    style: AppTypography.labelLarge.copyWith(
                      color: isActive
                          ? AppColors.onPrimary
                          : AppColors.onSurfaceVariant,
                    ),
                  ),
                  if (chip.category == _ActivityCategory.all) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: isActive
                            ? AppColors.onPrimary.withValues(alpha: 0.20)
                            : AppColors.surfaceContainerHigh,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text(
                        '${chip.count}',
                        style: AppTypography.labelSmall.copyWith(
                          color: isActive
                              ? AppColors.onPrimary
                              : AppColors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  // ── monthly stats card ────────────────────────────────────────────────────

  Widget _buildMonthCard() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLowest,
          borderRadius: AppRadius.cardBorder,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 6,
              offset: const Offset(0, 1),
            ),
          ],
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Text('October 2023', style: AppTypography.headlineSmall),
                    const SizedBox(width: 4),
                    const Icon(Icons.expand_more,
                        color: AppColors.primary, size: 20),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primaryFixed.withValues(alpha: 0.40),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: Text(
                    'Active Cycle',
                    style: AppTypography.labelSmall.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: const BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: AppRadius.cardBorder,
              ),
              child: Row(
                children: [
                  Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: AppColors.loyaltyContainer.withValues(alpha: 0.5),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.insights_outlined,
                        size: 18, color: AppColors.loyalty),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Cycle Summary',
                            style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant)),
                        const SizedBox(height: 2),
                        Wrap(
                          spacing: 6,
                          children: [
                            Text('₹6,764 Spent',
                                style: AppTypography.labelMedium.copyWith(
                                    fontWeight: FontWeight.w600)),
                            Text('•',
                                style: AppTypography.labelMedium.copyWith(
                                    color: AppColors.outline)),
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.stars,
                                    size: 14,
                                    color: AppColors.loyalty),
                                const SizedBox(width: 3),
                                Text('+287 Coins',
                                    style: AppTypography.labelMedium.copyWith(
                                        color: AppColors.loyalty,
                                        fontWeight: FontWeight.bold)),
                              ],
                            ),
                            Text('•',
                                style: AppTypography.labelMedium.copyWith(
                                    color: AppColors.outline)),
                            Text('4 Visits',
                                style: AppTypography.labelMedium),
                          ],
                        ),
                      ],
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

  // ── activity item card ────────────────────────────────────────────────────

  Widget _buildActivityCard(_ActivityItem item) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 4,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // icon circle
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: item.iconBg,
              shape: BoxShape.circle,
            ),
            child: Icon(item.icon, color: item.iconColor, size: 22),
          ),
          const SizedBox(width: AppSpacing.sm),
          // body
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.title,
                              style: AppTypography.titleLarge.copyWith(
                                  fontWeight: FontWeight.bold)),
                          const SizedBox(height: 2),
                          Text(item.subtitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTypography.bodyMedium.copyWith(
                                  color: AppColors.onSurfaceVariant)),
                          if (item.detail != null) ...[
                            const SizedBox(height: 2),
                            Text(item.detail!,
                                style: AppTypography.bodySmall.copyWith(
                                  color: item.title.contains('Reward')
                                      ? AppColors.error
                                      : AppColors.onSurfaceVariant,
                                  fontWeight: item.title.contains('Reward')
                                      ? FontWeight.w600
                                      : FontWeight.normal,
                                )),
                          ],
                        ],
                      ),
                    ),
                    // right amount / badge
                    if (item.amountLabel != null)
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            item.amountLabel!,
                            style: AppTypography.headlineSmall.copyWith(
                              fontWeight: FontWeight.bold,
                              color: item.amountLabel!.startsWith('+') &&
                                      item.amountLabel!.contains('Coins')
                                  ? AppColors.loyalty
                                  : item.amountLabel!.startsWith('-')
                                      ? AppColors.error
                                      : AppColors.onSurface,
                            ),
                          ),
                          if (item.amountSub != null)
                            Text(item.amountSub!,
                                style: AppTypography.labelSmall.copyWith(
                                    color: item.amountSub == '10% Instant'
                                        ? AppColors.primary
                                        : AppColors.onSurfaceVariant,
                                    fontWeight:
                                        item.amountSub == '10% Instant'
                                            ? FontWeight.w600
                                            : FontWeight.normal)),
                        ],
                      ),
                    // stamp badge
                    if (item.timeOrBadge.startsWith('Stamp'))
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.loyaltyContainer.withValues(alpha: 0.4),
                          borderRadius: AppRadius.pillBorder,
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.loyalty_outlined,
                                size: 14, color: AppColors.loyalty),
                            const SizedBox(width: 4),
                            Text(item.timeOrBadge,
                                style: AppTypography.labelMedium.copyWith(
                                    color: AppColors.loyalty,
                                    fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                  ],
                ),
                // coins badge row
                if (item.badgeLabel != null || item.showReceiptLink) ...[
                  const SizedBox(height: AppSpacing.sm),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      if (item.badgeLabel != null)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color:
                                AppColors.loyaltyContainer.withValues(alpha: 0.5),
                            borderRadius: AppRadius.pillBorder,
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.stars_outlined,
                                  size: 13, color: AppColors.loyalty),
                              const SizedBox(width: 4),
                              Text(item.badgeLabel!,
                                  style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.loyalty,
                                      fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                      if (item.badgeLabel == null &&
                          item.showReceiptLink)
                        const SizedBox(),
                      if (item.showReceiptLink)
                        Row(
                          children: [
                            Text('View Tax Invoice & Receipt',
                                style: AppTypography.labelMedium.copyWith(
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.w600)),
                            const SizedBox(width: 2),
                            const Icon(Icons.chevron_right,
                                size: 16, color: AppColors.primary),
                          ],
                        ),
                      if (!item.showReceiptLink &&
                          item.timeOrBadge.isNotEmpty &&
                          !item.timeOrBadge.startsWith('Stamp'))
                        Text(item.timeOrBadge,
                            style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant)),
                    ],
                  ),
                ],
                // confirmed badge for bookings
                if (item.category == _ActivityCategory.bookings) ...[
                  const SizedBox(height: AppSpacing.sm),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.primary.withValues(alpha: 0.10),
                          borderRadius: AppRadius.pillBorder,
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.verified_outlined,
                                size: 13, color: AppColors.primary),
                            const SizedBox(width: 4),
                            Text('Assured Booking',
                                style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      if (item.badgeLabel != null)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppColors.loyaltyContainer.withValues(alpha: 0.5),
                            borderRadius: AppRadius.pillBorder,
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.monetization_on_outlined,
                                  size: 13, color: AppColors.loyalty),
                              const SizedBox(width: 4),
                              Text(item.badgeLabel!,
                                  style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.loyalty,
                                      fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── date group header ─────────────────────────────────────────────────────

  Widget _buildDateHeader(String label, int count) {
    return Container(
      color: AppColors.surface.withValues(alpha: 0.90),
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label,
              style: AppTypography.titleLarge
                  .copyWith(fontWeight: FontWeight.bold)),
          Text('$count activities',
              style: AppTypography.labelSmall
                  .copyWith(color: AppColors.onSurfaceVariant)),
        ],
      ),
    );
  }

  // ── footer ────────────────────────────────────────────────────────────────

  Widget _buildFooter() {
    return Padding(
      padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.screenMargin, vertical: AppSpacing.lg),
      child: Column(
        children: [
          Row(
            children: [
              const Expanded(
                child: Divider(
                    color: AppColors.surfaceContainerHighest, height: 1),
              ),
              const SizedBox(width: 12),
              Text('End of October activities',
                  style: AppTypography.labelMedium
                      .copyWith(color: AppColors.onSurfaceVariant)),
              const SizedBox(width: 12),
              const Expanded(
                child: Divider(
                    color: AppColors.surfaceContainerHighest, height: 1),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.download_outlined, size: 20),
              label: const Text('Download October Statement (PDF)'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primary,
                side: BorderSide.none,
                backgroundColor: AppColors.surfaceContainerLowest,
                shape: const RoundedRectangleBorder(
                    borderRadius: AppRadius.pillBorder),
                elevation: 1,
                shadowColor: Colors.black.withValues(alpha: 0.06),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── build ─────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final today = _filtered(_todayItems);
    final yesterday = _filtered(_yesterdayItems);

    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.92),
        elevation: 0,
        shadowColor: Colors.black.withValues(alpha: 0.04),
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          color: AppColors.onSurface,
          onPressed: () =>
              context.canPop() ? context.pop() : context.go('/home'),
        ),
        title: Text('Activity History', style: AppTypography.headlineSmall),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_outlined),
            color: AppColors.onSurfaceVariant,
            onPressed: () {},
          ),
          Container(
            width: 32,
            height: 32,
            margin: const EdgeInsets.only(right: 8),
            decoration: const BoxDecoration(
              color: AppColors.primary,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.person_outlined,
                color: AppColors.onPrimary, size: 18),
          ),
        ],
      ),
      body: CustomScrollView(
        slivers: [
          // filter chips
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(
                  top: AppSpacing.xs,
                  bottom: AppSpacing.sm),
              child: _buildFilterChips(),
            ),
          ),
          // monthly stats
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.sm),
              child: _buildMonthCard(),
            ),
          ),
          // TODAY group
          if (today.isNotEmpty) ...[
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.screenMargin),
                child: _buildDateHeader('Today, 14 Oct', today.length),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin),
              sliver: SliverList.separated(
                itemCount: today.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(height: AppSpacing.sm),
                itemBuilder: (_, i) => _buildActivityCard(today[i]),
              ),
            ),
          ],
          // YESTERDAY group
          if (yesterday.isNotEmpty) ...[
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.screenMargin,
                    vertical: AppSpacing.md),
                child: _buildDateHeader(
                    'Yesterday, 13 Oct', yesterday.length),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin),
              sliver: SliverList.separated(
                itemCount: yesterday.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(height: AppSpacing.sm),
                itemBuilder: (_, i) =>
                    _buildActivityCard(yesterday[i]),
              ),
            ),
          ],
          // footer
          SliverToBoxAdapter(child: _buildFooter()),
        ],
      ),
    );
  }
}
