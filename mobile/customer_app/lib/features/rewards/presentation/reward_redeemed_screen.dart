import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class RewardRedeemedScreen extends StatefulWidget {
  final String rewardId;
  final String merchantName;
  final String location;
  final String rewardTitle;

  const RewardRedeemedScreen({
    super.key,
    this.rewardId = 'BP-RED-4491',
    this.merchantName = 'Masala Brew Café',
    this.location = 'Saheed Nagar',
    this.rewardTitle = 'Free Cold Coffee',
  });

  @override
  State<RewardRedeemedScreen> createState() => _RewardRedeemedScreenState();
}

final class _RewardRedeemedScreenState extends State<RewardRedeemedScreen> {
  int _userRating = 0;
  bool _reviewSubmitted = false;

  void _onRate(int rating) {
    setState(() {
      _userRating = rating;
      _reviewSubmitted = true;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Thanks for your review!'),
        duration: Duration(seconds: 1),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        slivers: [
          // 1. App Bar
          SliverAppBar(
            pinned: true,
            backgroundColor: AppColors.surface.withValues(alpha: 0.95),
            elevation: 1,
            leading: IconButton(
              icon: const Icon(Icons.close_rounded),
              color: AppColors.onSurface,
              onPressed: () {
                if (context.canPop()) {
                  context.pop();
                } else {
                  context.go('/rewards');
                }
              },
            ),
            title: Text(
              'Reward Redeemed',
              style: AppTypography.titleLarge.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            actions: [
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

          // 2. Body
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.screenMargin,
              AppSpacing.xs,
              AppSpacing.screenMargin,
              AppSpacing.xl,
            ),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // Hero Section
                _buildHeroHeader(),
                const SizedBox(height: 14),

                // Visual Image Accent
                _buildFoodImageAccent(),
                const SizedBox(height: 14),

                // New Loyalty Cycle Card
                _buildNewCycleCard(),
                const SizedBox(height: 14),

                // Redemption Summary
                _buildRedemptionSummary(),
                const SizedBox(height: 14),

                // Experience Rating
                _buildRatingCard(),
                const SizedBox(height: 18),

                // Action Buttons
                _buildActionButtons(context),
                const SizedBox(height: 24),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeroHeader() {
    return Column(
      children: [
        // Reward Stamp Badge with Glow
        Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            Container(
              width: 90,
              height: 90,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.saffronLight.withValues(alpha: 0.6),
              ),
            ),
            Container(
              width: 72,
              height: 72,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary,
              ),
              child: const Icon(
                Icons.local_cafe_rounded,
                size: 38,
                color: AppColors.primaryFixed,
              ),
            ),
            Positioned(
              top: -2,
              right: -2,
              child: Container(
                padding: const EdgeInsets.all(5),
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.saffronDark,
                ),
                child: const Icon(
                  Icons.auto_awesome_rounded,
                  size: 16,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Festive Headline
        Text(
          'Enjoy your ${widget.rewardTitle}!',
          textAlign: TextAlign.center,
          style: AppTypography.headlineMedium.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 4),

        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.storefront_rounded,
                size: 16, color: AppColors.primary),
            const SizedBox(width: 4),
            Text(
              '${widget.merchantName} · ${widget.location}',
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Savings Callout Badge
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          decoration: BoxDecoration(
            color: AppColors.saffronLight,
            borderRadius: AppRadius.fullBorder,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.04),
                blurRadius: 4,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: const [
              Icon(Icons.verified_rounded,
                  size: 16, color: AppColors.saffronDark),
              SizedBox(width: 6),
              Text(
                '₹120 saved with BharatPerks!',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: AppColors.saffronDark,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildFoodImageAccent() {
    return ClipRRect(
      borderRadius: AppRadius.cardBorder,
      child: Container(
        height: 130,
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
        ),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.network(
              'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80',
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(
                color: AppColors.surfaceContainer,
                child: const Icon(
                  Icons.local_cafe_rounded,
                  size: 40,
                  color: AppColors.primary,
                ),
              ),
            ),
            Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.transparent,
                    Colors.black.withValues(alpha: 0.6),
                  ],
                ),
              ),
            ),
            Positioned(
              left: 12,
              bottom: 12,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.95),
                  borderRadius: AppRadius.fullBorder,
                ),
                child: const Text(
                  'Freshly Handcrafted',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primary,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNewCycleCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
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
                      'FRESH CYCLE INITIATED',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.primary,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 0.8,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Your new card has started — 0/10 stamps',
                      style: AppTypography.titleSmall.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainer,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.restart_alt_rounded,
                    size: 18, color: AppColors.primary),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            'You’ve claimed your reward! Your next stamp journey for ${widget.merchantName} has begun. 10 more visits to unlock another free reward.',
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.onSurfaceVariant,
              fontSize: 11,
            ),
          ),
          const SizedBox(height: 12),

          // 10 Stamp Grid (2 rows of 5)
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: List.generate(5, (idx) => _buildStampCircle(idx + 1)),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: List.generate(
                    5,
                    (idx) => idx == 4
                        ? _buildMilestoneGiftCircle()
                        : _buildStampCircle(idx + 6),
                  ),
                ),
                const SizedBox(height: 10),

                // Progress Tracker
                ClipRRect(
                  borderRadius: AppRadius.fullBorder,
                  child: const LinearProgressIndicator(
                    value: 0.05,
                    minHeight: 6,
                    backgroundColor: AppColors.surfaceContainerHigh,
                    valueColor:
                        AlwaysStoppedAnimation<Color>(AppColors.primary),
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: const [
                    Text(
                      '0/10 completed',
                      style: TextStyle(
                          fontSize: 10, color: AppColors.onSurfaceVariant),
                    ),
                    Text(
                      '10 visits to next reward',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: AppColors.saffronDark,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStampCircle(int num) {
    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerHighest,
        shape: BoxShape.circle,
      ),
      child: Center(
        child: Text(
          '$num',
          style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.bold,
            color: AppColors.outline,
          ),
        ),
      ),
    );
  }

  Widget _buildMilestoneGiftCircle() {
    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: AppColors.saffronLight,
        shape: BoxShape.circle,
      ),
      child: const Center(
        child: Icon(
          Icons.card_giftcard_rounded,
          size: 20,
          color: AppColors.saffronDark,
        ),
      ),
    );
  }

  Widget _buildRedemptionSummary() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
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
              Text(
                'Redemption Summary',
                style: AppTypography.titleMedium.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainer,
                  borderRadius: AppRadius.fullBorder,
                ),
                child: const Text(
                  'Verified Bill',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          _buildSummaryRow('Redemption ID', '#${widget.rewardId}'),
          _buildSummaryRow('Date & Time', 'Today, 4:45 PM'),
          _buildSummaryRow(
              'Reward Claimed', '${widget.rewardTitle} (Regular)',
              isHighlight: true),
          _buildSummaryRow('Bill Deduction', '−₹120.00', isHighlight: true),
          const SizedBox(height: 8),

          // Wallet Balance strip
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      width: 22,
                      height: 22,
                      decoration: BoxDecoration(
                        color: AppColors.saffronLight,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.toll_rounded,
                          size: 13, color: AppColors.saffronDark),
                    ),
                    const SizedBox(width: 8),
                    const Text(
                      'Wallet Balance',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
                const Text(
                  '340 pts remaining',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: AppColors.saffronDark,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryRow(String label, String value,
      {bool isHighlight = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Text(
              label,
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              overflow: TextOverflow.ellipsis,
              style: AppTypography.bodySmall.copyWith(
                fontWeight: FontWeight.w600,
                color: isHighlight ? AppColors.primary : AppColors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRatingCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Text(
            'How was your experience today?',
            style: AppTypography.titleMedium.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            'Help ${widget.merchantName} keep delighting ${widget.location}!',
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 10),

          // 5 Stars
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(5, (idx) {
              final starIndex = idx + 1;
              final isSelected = starIndex <= _userRating;
              return IconButton(
                onPressed: () => _onRate(starIndex),
                icon: Icon(
                  Icons.star_rounded,
                  size: 32,
                  color: isSelected
                      ? AppColors.saffronDark
                      : AppColors.surfaceContainerHighest,
                ),
              );
            }),
          ),
          if (_reviewSubmitted)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                'Thanks for your review!',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 48,
          child: FilledButton.icon(
            onPressed: () => context.go('/wallet'),
            icon: const Icon(Icons.account_balance_wallet_rounded, size: 20),
            label: const Text('Back to wallet'),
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
          child: FilledButton.tonalIcon(
            onPressed: () => context.go('/order/menu/T4'),
            icon: const Icon(Icons.restaurant_menu_rounded, size: 20),
            label: Text('View ${widget.merchantName} menu'),
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.surfaceContainer,
              foregroundColor: AppColors.primary,
              shape: const StadiumBorder(),
            ),
          ),
        ),
      ],
    );
  }
}
