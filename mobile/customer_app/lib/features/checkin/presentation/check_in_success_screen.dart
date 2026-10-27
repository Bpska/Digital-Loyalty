import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class CheckInSuccessScreen extends StatelessWidget {
  final String merchantName;
  final String location;
  final String tableNumber;
  final int pointsEarned;
  final int totalPoints;

  const CheckInSuccessScreen({
    super.key,
    this.merchantName = 'Masala Brew Café',
    this.location = 'Saheed Nagar, Bhubaneswar',
    this.tableNumber = 'Table 4',
    this.pointsEarned = 25,
    this.totalPoints = 365,
  });

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        slivers: [
          // 1. App Bar Header
          SliverAppBar(
            pinned: true,
            backgroundColor: AppColors.surface.withValues(alpha: 0.95),
            elevation: 1,
            leading: IconButton(
              icon: const Icon(Icons.close_rounded),
              color: AppColors.onSurface,
              onPressed: () => context.go('/home'),
            ),
            title: Text(
              'Check In Success',
              style: AppTypography.headlineSmall.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.help_outline_rounded),
                color: AppColors.onSurfaceVariant,
                onPressed: () {},
              ),
              Padding(
                padding: const EdgeInsets.only(right: AppSpacing.screenMargin),
                child: Container(
                  width: 32,
                  height: 32,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppColors.primary,
                  ),
                  child: const Icon(
                    Icons.person_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                ),
              ),
            ],
          ),

          // 2. Body Content
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.sm,
              ),
              child: Column(
                children: [
                  // Celebration Header Animation
                  _buildCelebrationHeader(),
                  const SizedBox(height: 12),

                  // Merchant Details & Status
                  _buildStatusDetails(),
                  const SizedBox(height: 16),

                  // Active Promo / Bonus Banner
                  _buildPromoBanner(),
                  const SizedBox(height: 16),

                  // Loyalty Milestone Card with 10 Stamps
                  _buildLoyaltyMilestoneCard(context),
                  const SizedBox(height: 16),

                  // Merchant Photos / Ambience Mosaic
                  _buildAmbienceMosaic(),
                  const SizedBox(height: 24),

                  // Action Buttons
                  _buildActionButtons(context),
                  const SizedBox(height: 32),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCelebrationHeader() {
    return SizedBox(
      width: 120,
      height: 120,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Ambient Glow
          Container(
            width: 110,
            height: 110,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primaryFixedDim.withValues(alpha: 0.35),
            ),
          ),
          // Concentric Outer Circle
          Container(
            width: 88,
            height: 88,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.surfaceContainerLowest,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.08),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
          ),
          // Primary Center Circle
          Container(
            width: 62,
            height: 62,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primary,
            ),
            child: const Icon(
              Icons.check_circle_rounded,
              color: Colors.white,
              size: 38,
            ),
          ),
          // Festive Accent Badges
          Positioned(
            top: 4,
            right: 4,
            child: Container(
              width: 28,
              height: 28,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.loyaltyContainer,
              ),
              child: const Icon(
                Icons.auto_awesome_rounded,
                size: 16,
                color: AppColors.onLoyaltyContainer,
              ),
            ),
          ),
          Positioned(
            bottom: 4,
            left: 4,
            child: Container(
              width: 26,
              height: 26,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primaryFixed,
              ),
              child: const Icon(
                Icons.celebration_rounded,
                size: 15,
                color: AppColors.onPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusDetails() {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerHigh,
            borderRadius: AppRadius.fullBorder,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.schedule_rounded,
                size: 13,
                color: AppColors.primary,
              ),
              const SizedBox(width: 4),
              Text(
                'Just now',
                style: AppTypography.labelSmall.copyWith(
                  fontWeight: FontWeight.w600,
                  color: AppColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Text(
          'Checked in at $merchantName',
          style: AppTypography.headlineMedium.copyWith(
            fontWeight: FontWeight.bold,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 4),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.location_on_rounded,
              size: 16,
              color: AppColors.primary,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                '$location • $tableNumber',
                style: AppTypography.bodyMedium.copyWith(
                  color: AppColors.onSurfaceVariant,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildPromoBanner() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer.withValues(alpha: 0.65),
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.loyalty,
            ),
            child: const Icon(
              Icons.star_rounded,
              color: Colors.white,
              size: 20,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Double stamp applied!',
                  style: AppTypography.titleSmall.copyWith(
                    fontWeight: FontWeight.bold,
                    color: AppColors.onLoyaltyContainer,
                  ),
                ),
                Text(
                  'Weekend neighborhood bonus active',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onLoyaltyContainer,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          const Icon(
            Icons.bolt_rounded,
            color: AppColors.loyalty,
            size: 24,
          ),
        ],
      ),
    );
  }

  Widget _buildLoyaltyMilestoneCard(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          // Rewards Earned Strip
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: AppColors.loyaltyContainer,
                      borderRadius: AppRadius.mdBorder,
                    ),
                    child: const Icon(
                      Icons.loyalty_rounded,
                      color: AppColors.loyalty,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.loyaltyContainer,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Text(
                          '+1 visit added',
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.onLoyaltyContainer,
                            fontWeight: FontWeight.bold,
                            fontSize: 10,
                          ),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Masala Brew Club',
                        style: AppTypography.titleMedium.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    'Reward Points',
                    style: AppTypography.labelSmall.copyWith(
                      color: AppColors.onSurfaceVariant,
                      fontSize: 10,
                    ),
                  ),
                  Row(
                    children: [
                      const Icon(
                        Icons.monetization_on_rounded,
                        size: 16,
                        color: AppColors.loyalty,
                      ),
                      const SizedBox(width: 2),
                      Text(
                        '+$pointsEarned',
                        style: AppTypography.titleLarge.copyWith(
                          color: AppColors.loyalty,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),

          // 10 Stamp Grid Visualizer
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.cardBorder,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'LOYALTY PASS',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 0.6,
                      ),
                    ),
                    Text(
                      'Tier 1 • Regulars',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // 2 Rows of 5 Stamps
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: List.generate(5, (idx) {
                    final stampNum = idx + 1;
                    return _buildStampDot(stampNum: stampNum, isFilled: true);
                  }),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildStampDot(stampNum: 6, isFilled: true),
                    _buildStampDot(stampNum: 7, isFilled: true),
                    _buildStampDot(stampNum: 8, isFilled: true, isNew: true),
                    _buildStampDot(stampNum: 9, isFilled: false),
                    _buildStampDot(stampNum: 10, isFilled: false, isGift: true),
                  ],
                ),
                const SizedBox(height: 14),

                // Progress Summary
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '8/10 completed',
                      style: AppTypography.titleMedium.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.loyaltyContainer,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: Text(
                        '2 more visits!',
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.onLoyaltyContainer,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Unlock your complimentary Iced Cold Coffee on 10th stamp.',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 8),

                // 80% Linear Progress Bar
                ClipRRect(
                  borderRadius: AppRadius.fullBorder,
                  child: LinearProgressIndicator(
                    value: 0.8,
                    minHeight: 8,
                    backgroundColor: AppColors.surfaceContainerHigh,
                    color: AppColors.loyalty,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Link to Full Card
          Align(
            alignment: Alignment.center,
            child: TextButton.icon(
              onPressed: () => context.push('/wallet/cards/masala-brew'),
              icon: const Icon(Icons.arrow_forward_rounded, size: 16),
              label: Text(
                'View full loyalty pass',
                style: AppTypography.labelMedium.copyWith(
                  color: AppColors.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStampDot({
    required int stampNum,
    required bool isFilled,
    bool isNew = false,
    bool isGift = false,
  }) {
    return Column(
      children: [
        Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: isFilled
                    ? AppColors.loyalty
                    : AppColors.surfaceContainer,
                boxShadow: isNew
                    ? [
                        BoxShadow(
                          color: AppColors.loyalty.withValues(alpha: 0.5),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ]
                    : null,
              ),
              child: Icon(
                isGift
                    ? Icons.redeem_rounded
                    : Icons.local_cafe_rounded,
                size: 20,
                color: isFilled ? Colors.white : AppColors.outline,
              ),
            ),
            if (isNew)
              Positioned(
                top: -8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                  decoration: BoxDecoration(
                    color: AppColors.offer,
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Text(
                    'NEW',
                    style: AppTypography.labelSmall.copyWith(
                      color: Colors.white,
                      fontSize: 9,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          isGift ? 'Gift' : stampNum.toString(),
          style: AppTypography.labelSmall.copyWith(
            fontWeight: isNew ? FontWeight.bold : FontWeight.w500,
            color: isNew ? AppColors.loyalty : AppColors.onSurfaceVariant,
          ),
        ),
      ],
    );
  }

  Widget _buildAmbienceMosaic() {
    return Row(
      children: [
        Expanded(
          child: Container(
            height: 90,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerHigh,
              borderRadius: AppRadius.cardBorder,
            ),
            child: Stack(
              children: [
                Center(
                  child: Icon(
                    Icons.local_cafe_rounded,
                    size: 36,
                    color: AppColors.outline.withValues(alpha: 0.5),
                  ),
                ),
                Positioned(
                  bottom: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.65),
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      'Signature Brew',
                      style: AppTypography.labelSmall.copyWith(
                        color: Colors.white,
                        fontSize: 10,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Container(
            height: 90,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerHigh,
              borderRadius: AppRadius.cardBorder,
            ),
            child: Stack(
              children: [
                Center(
                  child: Icon(
                    Icons.bakery_dining_rounded,
                    size: 36,
                    color: AppColors.outline.withValues(alpha: 0.5),
                  ),
                ),
                Positioned(
                  bottom: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.65),
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      'Fresh Bakes',
                      style: AppTypography.labelSmall.copyWith(
                        color: Colors.white,
                        fontSize: 10,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildActionButtons(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 48,
          child: FilledButton.icon(
            onPressed: () => context.go('/home'),
            icon: const Icon(Icons.check_rounded, size: 20),
            label: Text(
              'Done',
              style: AppTypography.labelLarge.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: Colors.white,
              shape: const StadiumBorder(),
            ),
          ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          height: 48,
          child: OutlinedButton.icon(
            onPressed: () => context.push('/reviews/visit/masala-brew'),
            icon: const Icon(Icons.star_rate_rounded, size: 20),
            label: Text(
              'Rate your visit',
              style: AppTypography.labelLarge.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.bold,
              ),
            ),
            style: OutlinedButton.styleFrom(
              backgroundColor: AppColors.surfaceContainerLowest,
              side: BorderSide(
                color: AppColors.outline.withValues(alpha: 0.3),
              ),
              shape: const StadiumBorder(),
            ),
          ),
        ),
      ],
    );
  }
}
