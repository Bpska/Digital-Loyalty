import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_shadows.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

class PointsHistoryScreen extends StatefulWidget {
  const PointsHistoryScreen({super.key});

  @override
  State<PointsHistoryScreen> createState() => _PointsHistoryScreenState();
}

class _PointsHistoryScreenState extends State<PointsHistoryScreen> {
  String _selectedFilter = 'all';

  final List<_LedgerItem> _allItems = const [
    _LedgerItem(
      dateGroup: 'Today, 14 Oct 2023',
      groupNetPoints: '+70 pts net',
      title: 'Masala Brew Café',
      subtitle: 'Bill ₹400 · Table 4 · 4:15 PM',
      tag: 'Dine-in',
      pointsDelta: '+40 pts',
      type: _TransactionType.earned,
      icon: Icons.local_cafe_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Today, 14 Oct 2023',
      groupNetPoints: '+70 pts net',
      title: 'Fresh Basket Mart',
      subtitle: 'Bill ₹300 · Counter 2 · 11:20 AM',
      tag: 'Kirana',
      pointsDelta: '+30 pts',
      type: _TransactionType.earned,
      icon: Icons.storefront_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Yesterday, 13 Oct 2023',
      groupNetPoints: '−200 pts net',
      title: 'Masala Brew Café',
      subtitle: 'Free Cold Coffee Redeemed · 5:30 PM',
      tag: 'Reward Claim',
      pointsDelta: '−200 pts',
      type: _TransactionType.redeemed,
      icon: Icons.redeem_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Earlier this month',
      groupNetPoints: '+330 pts net',
      title: 'Spice Route Kitchen',
      subtitle: 'Bill ₹1,200 · Dinner · 08 Oct',
      tag: 'Dining',
      pointsDelta: '+120 pts',
      type: _TransactionType.earned,
      icon: Icons.restaurant_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Earlier this month',
      groupNetPoints: '+330 pts net',
      title: 'Glow Studio Salon',
      subtitle: 'Bill ₹800 · Haircut · 02 Oct',
      tag: 'Salon',
      pointsDelta: '+80 pts',
      type: _TransactionType.earned,
      icon: Icons.spa_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Earlier this month',
      groupNetPoints: '+330 pts net',
      title: 'Promotional Bonus',
      subtitle: 'Welcome Sign-up Perk · 01 Oct',
      tag: 'Bonus',
      pointsDelta: '+150 pts',
      type: _TransactionType.earned,
      icon: Icons.stars_rounded,
    ),
    _LedgerItem(
      dateGroup: 'Earlier this month',
      groupNetPoints: '+330 pts net',
      title: 'Quarterly Expiry',
      subtitle: 'Point auto-expiry policy · 30 Sep',
      tag: 'Expired',
      pointsDelta: '−20 pts',
      type: _TransactionType.expired,
      icon: Icons.history_toggle_off_rounded,
    ),
  ];

  List<_LedgerItem> get _filteredItems {
    if (_selectedFilter == 'all') return _allItems;
    if (_selectedFilter == 'earned') {
      return _allItems.where((i) => i.type == _TransactionType.earned).toList();
    }
    if (_selectedFilter == 'redeemed') {
      return _allItems
          .where((i) => i.type == _TransactionType.redeemed)
          .toList();
    }
    if (_selectedFilter == 'expired') {
      return _allItems
          .where((i) => i.type == _TransactionType.expired)
          .toList();
    }
    return _allItems;
  }

  @override
  Widget build(BuildContext context) {
    // Group filtered items by dateGroup
    final Map<String, List<_LedgerItem>> grouped = {};
    for (final item in _filteredItems) {
      grouped.putIfAbsent(item.dateGroup, () => []).add(item);
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.background,
        elevation: 0,
        scrolledUnderElevation: 0,
        leading: IconButton(
          onPressed: () => context.pop(),
          icon: const Icon(Icons.arrow_back_rounded),
        ),
        title: Text(
          'Points History',
          style: AppTypography.headlineSmall.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        actions: [
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Filter & export options')),
              );
            },
            icon: const Icon(Icons.more_vert_rounded),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.screenMargin,
          vertical: AppSpacing.sm,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Running Total Balance Card
            _buildBalanceCard(context),

            const SizedBox(height: AppSpacing.md),

            // Horizontal Filter Chips
            _buildFilterChips(),

            const SizedBox(height: AppSpacing.md),

            // Timeline Groups
            if (grouped.isEmpty) ...[
              _buildEmptyState(),
            ] else ...[
              ...grouped.entries.map((entry) => _buildDateGroup(
                    entry.key,
                    entry.value.first.groupNetPoints,
                    entry.value,
                  )),
            ],

            const SizedBox(height: AppSpacing.xxl),
          ],
        ),
      ),
    );
  }

  Widget _buildBalanceCard(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.card,
      ),
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: const BoxDecoration(
                      color: AppColors.saffronLight,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.monetization_on_rounded,
                      color: AppColors.saffronDark,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Text(
                    'AVAILABLE BALANCE',
                    style: AppTypography.labelSmall.copyWith(
                      color: AppColors.textSecondary,
                      letterSpacing: 0.6,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              OutlinedButton.icon(
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Downloading account statement PDF...'),
                    ),
                  );
                },
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  shape: const StadiumBorder(),
                  visualDensity: VisualDensity.compact,
                ),
                icon: const Icon(Icons.download_rounded, size: 15),
                label: const Text('Statement'),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(
                '1,240',
                style: AppTypography.displayLarge.copyWith(
                  fontWeight: FontWeight.w800,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Text(
                'pts',
                style: AppTypography.headlineSmall.copyWith(
                  color: AppColors.secondary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          // Mini Metrics Bar
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.buttonBorder,
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Earned',
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      const Text(
                        '+2,180',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary,
                          fontFeatures: [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  width: 1,
                  height: 28,
                  color: AppColors.outlineVariant.withValues(alpha: 0.4),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(left: AppSpacing.sm),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Redeemed',
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          '−920',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: AppColors.textPrimary,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Container(
                  width: 1,
                  height: 28,
                  color: AppColors.outlineVariant.withValues(alpha: 0.4),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(left: AppSpacing.sm),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Expired',
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          '−20',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: AppColors.error,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChips() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          FilterChip(
            selected: _selectedFilter == 'all',
            label: const Text('All'),
            onSelected: (_) => setState(() => _selectedFilter = 'all'),
            selectedColor: AppColors.primary,
            labelStyle: TextStyle(
              color:
                  _selectedFilter == 'all' ? Colors.white : AppColors.textPrimary,
              fontWeight: FontWeight.w600,
            ),
            backgroundColor: AppColors.surfaceContainer,
            shape: const StadiumBorder(),
            showCheckmark: false,
          ),
          const SizedBox(width: AppSpacing.xs),
          FilterChip(
            selected: _selectedFilter == 'earned',
            label: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.add_circle_outline_rounded,
                    size: 15, color: AppColors.primary),
                SizedBox(width: 4),
                Text('Earned (+)'),
              ],
            ),
            onSelected: (_) => setState(() => _selectedFilter = 'earned'),
            selectedColor: AppColors.primaryFixed,
            backgroundColor: AppColors.surfaceContainer,
            shape: const StadiumBorder(),
            showCheckmark: false,
          ),
          const SizedBox(width: AppSpacing.xs),
          FilterChip(
            selected: _selectedFilter == 'redeemed',
            label: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.redeem_rounded,
                    size: 15, color: AppColors.secondary),
                SizedBox(width: 4),
                Text('Redeemed (−)'),
              ],
            ),
            onSelected: (_) => setState(() => _selectedFilter = 'redeemed'),
            selectedColor: AppColors.saffronLight,
            backgroundColor: AppColors.surfaceContainer,
            shape: const StadiumBorder(),
            showCheckmark: false,
          ),
          const SizedBox(width: AppSpacing.xs),
          FilterChip(
            selected: _selectedFilter == 'expired',
            label: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.history_toggle_off_rounded,
                    size: 15, color: AppColors.error),
                SizedBox(width: 4),
                Text('Expired'),
              ],
            ),
            onSelected: (_) => setState(() => _selectedFilter = 'expired'),
            selectedColor: AppColors.error.withValues(alpha: 0.15),
            backgroundColor: AppColors.surfaceContainer,
            shape: const StadiumBorder(),
            showCheckmark: false,
          ),
        ],
      ),
    );
  }

  Widget _buildDateGroup(
    String groupTitle,
    String groupNet,
    List<_LedgerItem> items,
  ) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  groupTitle.toUpperCase(),
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.textSecondary,
                    letterSpacing: 0.8,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  groupNet,
                  style: AppTypography.labelSmall.copyWith(
                    color: groupNet.startsWith('+')
                        ? AppColors.primary
                        : AppColors.textSecondary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          ...items.map((item) => _buildLedgerTile(item)),
        ],
      ),
    );
  }

  Widget _buildLedgerTile(_LedgerItem item) {
    Color deltaColor;
    switch (item.type) {
      case _TransactionType.earned:
        deltaColor = AppColors.secondary;
        break;
      case _TransactionType.redeemed:
        deltaColor = AppColors.textPrimary;
        break;
      case _TransactionType.expired:
        deltaColor = AppColors.error;
        break;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.xs),
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.subtle,
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: item.type == _TransactionType.earned
                  ? AppColors.saffronLight
                  : AppColors.surfaceContainerHigh,
              shape: BoxShape.circle,
            ),
            child: Icon(
              item.icon,
              size: 20,
              color: item.type == _TransactionType.earned
                  ? AppColors.saffronDark
                  : AppColors.textSecondary,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.title,
                  style: AppTypography.titleSmall.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  item.subtitle,
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.textSecondary,
                    fontSize: 11,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                item.pointsDelta,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: deltaColor,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 2),
              Text(
                item.tag,
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.textSecondary,
                  fontSize: 10,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xl),
      alignment: Alignment.center,
      child: Column(
        children: [
          const Icon(
            Icons.receipt_long_outlined,
            size: 48,
            color: AppColors.outlineVariant,
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'No transactions in this category',
            style: AppTypography.titleMedium.copyWith(
              fontWeight: FontWeight.w600,
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

enum _TransactionType { earned, redeemed, expired }

class _LedgerItem {
  const _LedgerItem({
    required this.dateGroup,
    required this.groupNetPoints,
    required this.title,
    required this.subtitle,
    required this.tag,
    required this.pointsDelta,
    required this.type,
    required this.icon,
  });

  final String dateGroup;
  final String groupNetPoints;
  final String title;
  final String subtitle;
  final String tag;
  final String pointsDelta;
  final _TransactionType type;
  final IconData icon;
}
