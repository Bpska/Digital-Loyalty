import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_shadows.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/theme/custom_theme_extension.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';

class WalletScreen extends ConsumerStatefulWidget {
  const WalletScreen({super.key});

  @override
  ConsumerState<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends ConsumerState<WalletScreen> {
  int _selectedTabIndex = 0;
  String _selectedFilter = 'closest';

  final List<_LoyaltyCardData> _cards = const [
    _LoyaltyCardData(
      id: 'masala-brew',
      businessName: 'Masala Brew Café',
      distance: '0.8 km',
      category: 'Café',
      locality: 'Indiranagar',
      points: 340,
      collectedStamps: 7,
      totalStamps: 10,
      rewardText: '3 more visits to a free Cold Coffee',
      targetPerkIcon: Icons.coffee_rounded,
      daysToReset: 12,
      progressPercentage: 70,
      icon: Icons.local_cafe_rounded,
      iconColor: AppColors.primary,
    ),
    _LoyaltyCardData(
      id: 'fresh-basket',
      businessName: 'Fresh Basket Mart',
      distance: '0.5 km',
      category: 'Kirana',
      locality: '12th Main',
      points: 180,
      collectedStamps: 3,
      totalStamps: 8,
      rewardText: '5 more visits to ₹50 grocery voucher',
      targetPerkIcon: Icons.shopping_bag_rounded,
      daysToReset: 24,
      progressPercentage: 37,
      icon: Icons.storefront_rounded,
      iconColor: AppColors.primary,
    ),
    _LoyaltyCardData(
      id: 'spice-route',
      businessName: 'Spice Route Kitchen',
      distance: '1.2 km',
      category: 'Dining',
      locality: 'Koramangala',
      points: 520,
      collectedStamps: 4,
      totalStamps: 5,
      rewardText: '1 more visit to Chef\'s Special Dessert',
      targetPerkIcon: Icons.cake_rounded,
      daysToReset: 5,
      progressPercentage: 80,
      icon: Icons.restaurant_rounded,
      iconColor: AppColors.error,
    ),
    _LoyaltyCardData(
      id: 'glow-studio',
      businessName: 'Glow Studio Salon',
      distance: '2.1 km',
      category: 'Wellness',
      locality: 'Indiranagar',
      points: 200,
      collectedStamps: 2,
      totalStamps: 6,
      rewardText: '4 more visits to Free Hair Spa',
      targetPerkIcon: Icons.spa_rounded,
      daysToReset: 30,
      progressPercentage: 33,
      icon: Icons.spa_rounded,
      iconColor: AppColors.secondary,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final customColors = context.customColors;
    final dashboardAsync = ref.watch(dashboardControllerProvider);
    final userWallets = dashboardAsync.value?.wallets ?? [];

    final displayCards = userWallets.isNotEmpty
        ? userWallets.map((w) {
            final pts = w.points;
            final stamps = (pts ~/ 50).clamp(1, 10);
            return _LoyaltyCardData(
              id: w.businessId,
              businessName: w.businessName,
              distance: '0.8 km',
              category: w.rewardTitle.isNotEmpty ? w.rewardTitle : 'Restaurant',
              locality: 'Local Area',
              points: pts,
              collectedStamps: stamps,
              totalStamps: 10,
              rewardText: '${10 - stamps} more visits to reward voucher',
              targetPerkIcon: Icons.loyalty_rounded,
              daysToReset: 30,
              progressPercentage: (stamps * 10).clamp(10, 100),
              icon: Icons.storefront_rounded,
              iconColor: AppColors.primary,
            );
          }).toList()
        : _cards;

    final totalPoints = displayCards.fold<int>(0, (sum, c) => sum + c.points);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.background,
        elevation: 0,
        scrolledUnderElevation: 0,
        title: Text(
          'Wallet',
          style: AppTypography.headlineSmall.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        actions: [
          IconButton(
            onPressed: () => context.push('/notifications'),
            icon: const Icon(Icons.notifications_outlined),
            tooltip: 'Notifications',
          ),
          IconButton(
            onPressed: () => context.push('/wallet/offline'),
            icon: const Icon(Icons.wifi_off_rounded),
            tooltip: 'Offline Wallet',
          ),
        ],
      ),
      body: SingleChildScrollView(
        key: const PageStorageKey('wallet_screen_scroll_key'),
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.screenMargin,
          vertical: AppSpacing.sm,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Top Passbook Banner (Saffron Gradient)
            _buildPassbookBanner(context, customColors, totalPoints, displayCards.length),

            const SizedBox(height: AppSpacing.md),

            // Segmented Tabs
            _buildSegmentedTabs(),

            const SizedBox(height: AppSpacing.sm),

            // Filter Chips Strip
            _buildFilterStrip(),

            const SizedBox(height: AppSpacing.md),

            // Tab Content
            if (_selectedTabIndex == 0) ...[
              // Loyalty Cards List
              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: displayCards.length,
                itemBuilder: (context, index) =>
                    _buildLoyaltyCard(context, displayCards[index]),
              ),
            ] else if (_selectedTabIndex == 1) ...[
              _buildRewardsTabPlaceholder(context),
            ] else ...[
              _buildCouponsTabPlaceholder(context),
            ],

            const SizedBox(height: AppSpacing.lg),

            // Offline Access Quick Action Card
            _buildOfflineCard(context),

            const SizedBox(height: AppSpacing.md),

            // UPI Auto-stamp tip
            _buildUpiTipCard(),

            const SizedBox(height: AppSpacing.xxl),
          ],
        ),
      ),
    );
  }

  Widget _buildPassbookBanner(
    BuildContext context,
    AppCustomColors customColors, [
    int totalPoints = 1240,
    int spotCount = 4,
  ]) {
    return Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [
            Color(0xFFF59E0B),
            Color(0xFFD97706),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.card,
      ),
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Stack(
        children: [
          // Ambient Sparkles Background Icon
          Positioned(
            right: -10,
            bottom: -15,
            child: Opacity(
              opacity: 0.15,
              child: Icon(
                Icons.stars_rounded,
                size: 140,
                color: Colors.white,
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Passbook Header Row
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.sm,
                      vertical: AppSpacing.xxs,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.25),
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.stars_rounded,
                          size: 14,
                          color: Colors.white,
                        ),
                        SizedBox(width: 4),
                        Text(
                          'PASSBOOK BALANCE',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => context.push('/wallet/history'),
                    icon: const Icon(Icons.receipt_long_rounded),
                    color: Colors.white,
                    style: IconButton.styleFrom(
                      backgroundColor: Colors.white.withValues(alpha: 0.2),
                    ),
                    tooltip: 'Passbook Details',
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.xs),
              Text(
                'Total balance across $spotCount local spots',
                style: AppTypography.bodySmall.copyWith(
                  color: Colors.white.withValues(alpha: 0.9),
                ),
              ),
              const SizedBox(height: 2),
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(
                    NumberFormat.decimalPattern('en_IN').format(totalPoints),
                    style: AppTypography.displayLarge.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w800,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Text(
                    'pts',
                    style: AppTypography.titleLarge.copyWith(
                      color: Colors.white.withValues(alpha: 0.95),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              // Quick Metrics
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(AppSpacing.xs),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.12),
                        borderRadius: AppRadius.buttonBorder,
                      ),
                      child: const Row(
                        children: [
                          CircleAvatar(
                            radius: 14,
                            backgroundColor: Colors.white24,
                            child: Icon(
                              Icons.loyalty_rounded,
                              size: 15,
                              color: Colors.white,
                            ),
                          ),
                          SizedBox(width: AppSpacing.xs),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '4 Active',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 12,
                                ),
                              ),
                              Text(
                                'Cards tracked',
                                style: TextStyle(
                                  color: Colors.white70,
                                  fontSize: 10,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(AppSpacing.xs),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.12),
                        borderRadius: AppRadius.buttonBorder,
                      ),
                      child: const Row(
                        children: [
                          CircleAvatar(
                            radius: 14,
                            backgroundColor: Colors.white24,
                            child: Icon(
                              Icons.redeem_rounded,
                              size: 15,
                              color: Colors.white,
                            ),
                          ),
                          SizedBox(width: AppSpacing.xs),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '2 Ready',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 12,
                                ),
                              ),
                              Text(
                                'Perks unlockable',
                                style: TextStyle(
                                  color: Colors.white70,
                                  fontSize: 10,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.sm),
              // View History Tap Link
              InkWell(
                onTap: () => context.push('/wallet/history'),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.history_rounded,
                            size: 16,
                            color: Colors.white,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'View Points & Stamp History',
                            style: AppTypography.labelMedium.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      const Icon(
                        Icons.arrow_forward_rounded,
                        size: 16,
                        color: Colors.white,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSegmentedTabs() {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: AppRadius.fullBorder,
      ),
      child: Row(
        children: [
          _buildTabItem(0, 'Loyalty Cards (4)'),
          _buildTabItem(1, 'Rewards (2)'),
          _buildTabItem(2, 'Coupons (5)'),
        ],
      ),
    );
  }

  Widget _buildTabItem(int index, String label) {
    final isSelected = _selectedTabIndex == index;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedTabIndex = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
          decoration: BoxDecoration(
            color: isSelected ? Colors.white : Colors.transparent,
            borderRadius: AppRadius.fullBorder,
            boxShadow: isSelected ? AppShadows.subtle : null,
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: AppTypography.labelMedium.copyWith(
              color: isSelected ? AppColors.primary : AppColors.textSecondary,
              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildFilterStrip() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          FilterChip(
            selected: _selectedFilter == 'closest',
            label: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.sort_rounded, size: 14),
                SizedBox(width: 4),
                Text('Closest to reward'),
              ],
            ),
            onSelected: (_) => setState(() => _selectedFilter = 'closest'),
            selectedColor: AppColors.saffronLight,
            checkmarkColor: AppColors.saffronDark,
            backgroundColor: AppColors.surfaceContainerLow,
            shape: const StadiumBorder(),
          ),
          const SizedBox(width: AppSpacing.xs),
          FilterChip(
            selected: _selectedFilter == 'all',
            label: const Text('All Categories'),
            onSelected: (_) => setState(() => _selectedFilter = 'all'),
            selectedColor: AppColors.primaryFixed,
            backgroundColor: AppColors.surfaceContainerLow,
            shape: const StadiumBorder(),
          ),
          const SizedBox(width: AppSpacing.xs),
          FilterChip(
            selected: _selectedFilter == 'expiring',
            label: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.timer_outlined, size: 14),
                SizedBox(width: 4),
                Text('Expiring soon'),
              ],
            ),
            onSelected: (_) => setState(() => _selectedFilter = 'expiring'),
            selectedColor: AppColors.primaryFixed,
            backgroundColor: AppColors.surfaceContainerLow,
            shape: const StadiumBorder(),
          ),
        ],
      ),
    );
  }

  Widget _buildLoyaltyCard(BuildContext context, _LoyaltyCardData card) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.card,
        border: Border.all(
          color: AppColors.outlineVariant.withValues(alpha: 0.3),
        ),
      ),
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainer,
                  borderRadius: AppRadius.buttonBorder,
                ),
                child: Icon(card.icon, color: card.iconColor, size: 24),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      card.businessName,
                      style: AppTypography.titleLarge.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${card.distance} • ${card.locality} · ${card.category}',
                      style: AppTypography.bodySmall.copyWith(
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.xs,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: AppColors.saffronLight,
                  borderRadius: AppRadius.fullBorder,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.monetization_on,
                      size: 13,
                      color: AppColors.saffronDark,
                    ),
                    const SizedBox(width: 3),
                    Text(
                      '+${card.points} pts',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppColors.saffronDark,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.md),

          // Stamp Progress Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'STAMP PROGRESS',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.textSecondary,
                  letterSpacing: 0.6,
                ),
              ),
              Text(
                '${card.collectedStamps} / ${card.totalStamps} Collected',
                style: AppTypography.labelMedium.copyWith(
                  color: AppColors.secondary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.xs),

          // Stamp Grid Row
          _buildInlineStampGrid(card),

          const SizedBox(height: AppSpacing.sm),

          // Reward Progress Callout Box
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.buttonBorder,
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          const Text('🎁', style: TextStyle(fontSize: 14)),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              card.rewardText,
                              style: AppTypography.bodySmall.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      '${card.progressPercentage}%',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),
                ClipRRect(
                  borderRadius: AppRadius.fullBorder,
                  child: LinearProgressIndicator(
                    value: card.collectedStamps / card.totalStamps,
                    backgroundColor: AppColors.surfaceVariant,
                    valueColor: const AlwaysStoppedAnimation(AppColors.primary),
                    minHeight: 6,
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: AppSpacing.sm),

          // Footer
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(
                    Icons.schedule_rounded,
                    size: 15,
                    color: AppColors.textSecondary,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    'Card resets in ${card.daysToReset} days',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
              TextButton.icon(
                onPressed: () => context.push('/wallet/cards/${card.id}'),
                iconAlignment: IconAlignment.end,
                icon: const Icon(Icons.chevron_right_rounded, size: 18),
                label: const Text('View Card'),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.primary,
                  textStyle: const TextStyle(fontWeight: FontWeight.w700),
                  padding: EdgeInsets.zero,
                  visualDensity: VisualDensity.compact,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildInlineStampGrid(_LoyaltyCardData card) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final total = card.totalStamps;
        return Wrap(
          spacing: 6,
          runSpacing: 6,
          children: List.generate(total, (index) {
            final stampNumber = index + 1;
            final isCollected = stampNumber <= card.collectedStamps;
            final isTargetPerk = stampNumber == total;

            if (isCollected) {
              return Container(
                width: 32,
                height: 32,
                decoration: const BoxDecoration(
                  color: AppColors.saffron,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.check_rounded,
                  size: 18,
                  color: Colors.white,
                ),
              );
            } else if (isTargetPerk) {
              return Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: AppColors.saffronLight,
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.saffron),
                ),
                child: Icon(
                  card.targetPerkIcon,
                  size: 16,
                  color: AppColors.saffronDark,
                ),
              );
            } else {
              return Container(
                width: 32,
                height: 32,
                decoration: const BoxDecoration(
                  color: AppColors.surfaceContainer,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Text(
                  '$stampNumber',
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              );
            }
          }),
        );
      },
    );
  }

  Widget _buildRewardsTabPlaceholder(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.subtle,
      ),
      child: Column(
        children: [
          const Icon(
            Icons.card_giftcard_rounded,
            size: 48,
            color: AppColors.primary,
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            '2 Unlocked Rewards Ready',
            style: AppTypography.titleLarge.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            'You have ready-to-redeem rewards at Masala Brew Café and Spice Route Kitchen.',
            textAlign: TextAlign.center,
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          FilledButton(
            onPressed: () => context.push('/rewards'),
            child: const Text('Browse All Rewards'),
          ),
        ],
      ),
    );
  }

  Widget _buildCouponsTabPlaceholder(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.subtle,
      ),
      child: Column(
        children: [
          const Icon(
            Icons.local_offer_rounded,
            size: 48,
            color: AppColors.secondary,
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            '5 Active Discount Coupons',
            style: AppTypography.titleLarge.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            'Exclusive deals saved to your account for quick counter checkout.',
            textAlign: TextAlign.center,
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          FilledButton.tonal(
            onPressed: () => context.push('/coupons'),
            child: const Text('View Saved Coupons'),
          ),
        ],
      ),
    );
  }

  Widget _buildOfflineCard(BuildContext context) {
    return InkWell(
      onTap: () => context.push('/wallet/offline'),
      borderRadius: AppRadius.cardBorder,
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
          borderRadius: AppRadius.cardBorder,
          border: Border.all(
            color: AppColors.outlineVariant.withValues(alpha: 0.5),
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: const BoxDecoration(
                color: AppColors.surfaceContainerHighest,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.wifi_off_rounded,
                color: AppColors.primary,
                size: 22,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Offline Passbook & Vouchers',
                    style: AppTypography.titleMedium.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Access cryptographically cached QR passes without internet',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              color: AppColors.textSecondary,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildUpiTipCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.buttonBorder,
        border: Border.all(
          color: AppColors.outlineVariant.withValues(alpha: 0.4),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.lightbulb_outline_rounded,
            size: 18,
            color: AppColors.saffronDark,
          ),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Text(
              'UPI Auto-Stamp: Pay via any UPI app at registered QR counters to collect loyalty points instantly.',
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.textSecondary,
                fontSize: 12,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LoyaltyCardData {
  const _LoyaltyCardData({
    required this.id,
    required this.businessName,
    required this.distance,
    required this.category,
    required this.locality,
    required this.points,
    required this.collectedStamps,
    required this.totalStamps,
    required this.rewardText,
    required this.targetPerkIcon,
    required this.daysToReset,
    required this.progressPercentage,
    required this.icon,
    required this.iconColor,
  });

  final String id;
  final String businessName;
  final String distance;
  final String category;
  final String locality;
  final int points;
  final int collectedStamps;
  final int totalStamps;
  final String rewardText;
  final IconData targetPerkIcon;
  final int daysToReset;
  final int progressPercentage;
  final IconData icon;
  final Color iconColor;
}
