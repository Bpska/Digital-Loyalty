import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/explore/data/sample_explore_data.dart';
import 'package:scanloyal_customer/features/explore/domain/explore_models.dart';

final class BusinessPageScreen extends StatefulWidget {
  final String businessId;

  const BusinessPageScreen({super.key, required this.businessId});

  @override
  State<BusinessPageScreen> createState() => _BusinessPageScreenState();
}

final class _BusinessPageScreenState extends State<BusinessPageScreen> {
  int _selectedTabIndex = 0;
  bool _isBookmarked = false;
  final Set<int> _claimedOfferIndices = {};

  final List<String> _tabs = [
    'Offers (3)',
    'Menu',
    'Loyalty',
    'Reviews (148)',
  ];

  @override
  Widget build(BuildContext context) {
    final merchant = SampleExploreData.merchants.firstWhere(
      (m) => m.id == widget.businessId,
      orElse: () => SampleExploreData.merchants.first,
    );

    return AppScaffold(
      backgroundColor: AppColors.background,
      body: Column(
        children: [
          // 1. App Bar Header
          _buildAppBar(context, merchant),

          // 2. Scrollable Body
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Cover Media Banner
                  _buildCoverBanner(merchant),

                  // Overlapping Profile Card
                  _buildProfileCard(merchant),

                  // Quick Action Buttons (Directions, Call, Share, Save)
                  _buildQuickActions(context, merchant),

                  // User Loyalty Strip (Cold Coffee Pass)
                  _buildLoyaltyStrip(context, merchant),

                  // Segmented Tabs
                  _buildTabs(),

                  // Tab Content
                  _buildTabContent(context, merchant),

                  // Table Standee QR Helper Banner
                  _buildTableStandeeBanner(context),

                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),

          // 3. Bottom Sticky Bar: "Check in here" CTA
          _buildBottomBar(context, merchant),
        ],
      ),
    );
  }

  Widget _buildAppBar(BuildContext context, ExploreMerchant merchant) {
    return Container(
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 4,
        bottom: 8,
        left: AppSpacing.xs,
        right: AppSpacing.xs,
      ),
      color: AppColors.surface,
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.arrow_back_rounded),
            color: AppColors.onSurface,
            onPressed: () {
              if (context.canPop()) {
                context.pop();
              } else {
                context.go('/explore');
              }
            },
          ),
          Expanded(
            child: Text(
              'Business Page (${merchant.name})',
              style: AppTypography.headlineSmall.copyWith(
                fontWeight: FontWeight.bold,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          IconButton(
            icon: const Icon(Icons.share_outlined),
            color: AppColors.onSurfaceVariant,
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('Sharing ${merchant.name} link...'),
                  duration: const Duration(seconds: 1),
                ),
              );
            },
          ),
          IconButton(
            icon: Icon(
              _isBookmarked
                  ? Icons.bookmark_rounded
                  : Icons.bookmark_border_rounded,
              color: _isBookmarked ? AppColors.primary : AppColors.onSurfaceVariant,
            ),
            onPressed: () {
              setState(() => _isBookmarked = !_isBookmarked);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(
                    _isBookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks',
                  ),
                  duration: const Duration(seconds: 1),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildCoverBanner(ExploreMerchant merchant) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: ClipRRect(
        borderRadius: AppRadius.cardBorder,
        child: Container(
          height: 190,
          width: double.infinity,
          color: AppColors.surfaceContainerHigh,
          child: Stack(
            fit: StackFit.expand,
            children: [
              Center(
                child: Icon(
                  merchant.icon,
                  size: 64,
                  color: AppColors.outline.withValues(alpha: 0.5),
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
              // Top Left Badge
              Positioned(
                top: 12,
                left: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLowest.withValues(
                      alpha: 0.9,
                    ),
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.eco_rounded,
                        size: 14,
                        color: AppColors.primary,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Roastery & Bakehouse',
                        style: AppTypography.labelSmall.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              // Bottom Right Photo Count
              Positioned(
                bottom: 12,
                right: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.55),
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.photo_camera_rounded,
                        size: 13,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        '12 Photos',
                        style: AppTypography.labelSmall.copyWith(
                          color: Colors.white,
                          fontSize: 10,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProfileCard(ExploreMerchant merchant) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Transform.translate(
        offset: const Offset(0, -32),
        child: Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerLowest,
            borderRadius: AppRadius.cardBorder,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.08),
                blurRadius: 16,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 58,
                    height: 58,
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: AppRadius.mdBorder,
                    ),
                    child: Center(
                      child: Icon(
                        merchant.icon,
                        color: Colors.white,
                        size: 30,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                merchant.name,
                                style: AppTypography.titleLarge.copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 4),
                            const Icon(
                              Icons.verified_rounded,
                              size: 18,
                              color: AppColors.primary,
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${merchant.category} · ${merchant.area}',
                          style: AppTypography.bodySmall.copyWith(
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Metadata Pills
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainer,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.star_rounded,
                          size: 14,
                          color: AppColors.loyalty,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          merchant.rating.toString(),
                          style: AppTypography.labelSmall.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(width: 2),
                        Text(
                          '(${merchant.reviewsCount} reviews)',
                          style: AppTypography.bodySmall.copyWith(
                            fontSize: 10,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainer,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.near_me_rounded,
                          size: 13,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '${merchant.distanceKm} km',
                          style: AppTypography.labelSmall.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainer,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 6,
                          height: 6,
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Open now',
                          style: AppTypography.labelSmall.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(width: 2),
                        Text(
                          '· Till 11:00 PM',
                          style: AppTypography.bodySmall.copyWith(
                            fontSize: 10,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildQuickActions(BuildContext context, ExploreMerchant merchant) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Transform.translate(
        offset: const Offset(0, -18),
        child: Row(
          children: [
            _buildActionTile(
              icon: Icons.directions_rounded,
              label: 'Directions',
              isPrimary: true,
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('Starting GPS route to ${merchant.name}...'),
                    duration: const Duration(seconds: 1),
                  ),
                );
              },
            ),
            const SizedBox(width: 8),
            _buildActionTile(
              icon: Icons.call_rounded,
              label: 'Call',
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Calling +91 98610 23456...'),
                    duration: Duration(seconds: 1),
                  ),
                );
              },
            ),
            const SizedBox(width: 8),
            _buildActionTile(
              icon: Icons.share_rounded,
              label: 'Share',
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('Share link generated for ${merchant.name}'),
                    duration: const Duration(seconds: 1),
                  ),
                );
              },
            ),
            const SizedBox(width: 8),
            _buildActionTile(
              icon: Icons.bookmark_border_rounded,
              label: 'Save',
              onTap: () {
                setState(() => _isBookmarked = !_isBookmarked);
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionTile({
    required IconData icon,
    required String label,
    bool isPrimary = false,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: AppRadius.mdBorder,
        child: Container(
          height: 60,
          decoration: BoxDecoration(
            color: isPrimary
                ? AppColors.primaryContainer.withValues(alpha: 0.5)
                : AppColors.surfaceContainer,
            borderRadius: AppRadius.mdBorder,
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 22,
                color: isPrimary ? AppColors.primary : AppColors.onSurface,
              ),
              const SizedBox(height: 3),
              Text(
                label,
                style: AppTypography.labelSmall.copyWith(
                  color: isPrimary ? AppColors.primary : AppColors.onSurface,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLoyaltyStrip(BuildContext context, ExploreMerchant merchant) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              AppColors.loyaltyContainer,
              AppColors.loyaltyContainer.withValues(alpha: 0.6),
              AppColors.loyaltyContainer,
            ],
          ),
          borderRadius: AppRadius.cardBorder,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.stars_rounded,
                      color: AppColors.loyalty,
                      size: 22,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      'Cold Coffee Pass',
                      style: AppTypography.titleMedium.copyWith(
                        color: AppColors.onLoyaltyContainer,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.loyalty,
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.monetization_on_rounded,
                        size: 13,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        '340 pts available',
                        style: AppTypography.labelSmall.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              "⭐ You've collected 7/10 stamps. Only 3 more to your free signature cold brew!",
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.onLoyaltyContainer,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 10),

            // Mini Stamp Visualizer Grid
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLowest.withValues(alpha: 0.85),
                borderRadius: AppRadius.mdBorder,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // 7 Collected Coffee Stamps
                  ...List.generate(
                    7,
                    (_) => Container(
                      width: 26,
                      height: 26,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.loyalty,
                      ),
                      child: const Icon(
                        Icons.local_cafe_rounded,
                        color: Colors.white,
                        size: 14,
                      ),
                    ),
                  ),
                  // 2 Pending Numbers
                  Container(
                    width: 26,
                    height: 26,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.surfaceContainerHigh,
                    ),
                    child: Center(
                      child: Text(
                        '8',
                        style: AppTypography.labelSmall.copyWith(
                          fontWeight: FontWeight.bold,
                          color: AppColors.outline,
                        ),
                      ),
                    ),
                  ),
                  Container(
                    width: 26,
                    height: 26,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.surfaceContainerHigh,
                    ),
                    child: Center(
                      child: Text(
                        '9',
                        style: AppTypography.labelSmall.copyWith(
                          fontWeight: FontWeight.bold,
                          color: AppColors.outline,
                        ),
                      ),
                    ),
                  ),
                  // 10th Reward Redeem
                  Container(
                    width: 26,
                    height: 26,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.surfaceContainerHigh,
                    ),
                    child: const Icon(
                      Icons.redeem_rounded,
                      color: AppColors.loyalty,
                      size: 14,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 6),

            // Card details link
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: () => context.push('/wallet/cards/masala-brew-pass'),
                icon: const Icon(Icons.arrow_forward_rounded, size: 14),
                label: Text(
                  'View Card details',
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.loyalty,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.loyalty,
                  padding: EdgeInsets.zero,
                  visualDensity: VisualDensity.compact,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTabs() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: AppSpacing.sm,
      ),
      child: Row(
        children: List.generate(_tabs.length, (idx) {
          final isSelected = _selectedTabIndex == idx;
          IconData icon;
          switch (idx) {
            case 0:
              icon = Icons.local_offer_rounded;
              break;
            case 1:
              icon = Icons.restaurant_menu_rounded;
              break;
            case 2:
              icon = Icons.verified_rounded;
              break;
            default:
              icon = Icons.rate_review_rounded;
          }

          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: InkWell(
              onTap: () => setState(() => _selectedTabIndex = idx),
              borderRadius: AppRadius.fullBorder,
              child: Container(
                height: 38,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: isSelected
                      ? AppColors.primary
                      : AppColors.surfaceContainer,
                  borderRadius: AppRadius.fullBorder,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      icon,
                      size: 16,
                      color: isSelected
                          ? Colors.white
                          : AppColors.onSurfaceVariant,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      _tabs[idx],
                      style: AppTypography.labelMedium.copyWith(
                        color: isSelected
                            ? Colors.white
                            : AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildTabContent(BuildContext context, ExploreMerchant merchant) {
    if (_selectedTabIndex == 0) {
      return _buildOffersTabContent(context);
    } else if (_selectedTabIndex == 1) {
      return _buildMenuTabContent();
    } else if (_selectedTabIndex == 2) {
      return _buildLoyaltyTabContent();
    } else {
      return _buildReviewsTabContent();
    }
  }

  Widget _buildOffersTabContent(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Running Offers & Specials',
                  style: AppTypography.titleLarge.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '3 available',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Offer 1: 20% OFF
          _buildOfferCard(
            index: 0,
            badgeText: '20% OFF',
            badgeColor: AppColors.offer,
            statusBadge: 'ENDS TODAY',
            statusColor: AppColors.offerContainer,
            title: '20% OFF on all coffees & brews',
            subtitle:
                'Valid on cold brew, pour over, cappuccinos · Min bill ₹200',
            perkNote: '+1 bonus stamp on redemption',
            ctaText: 'Claim Offer',
          ),
          const SizedBox(height: 12),

          // Offer 2: BOGO
          _buildOfferCard(
            index: 1,
            badgeText: 'BOGO',
            badgeColor: AppColors.offer,
            statusBadge: 'Happy Hours',
            statusColor: AppColors.surfaceContainer,
            title: 'Buy 1 Get 1 on Sandwiches & Croissants',
            subtitle:
                'Valid Weekdays 3:00 PM – 6:00 PM · Dine-in & takeaway',
            perkNote: 'Expires in 3 days',
            ctaText: 'Claim Offer',
          ),
          const SizedBox(height: 12),

          // Offer 3: Weekend Special
          _buildOfferCard(
            index: 2,
            badgeText: 'WEEKEND SPECIAL',
            badgeColor: AppColors.loyalty,
            statusBadge: 'DOUBLE STAMPS',
            statusColor: AppColors.loyaltyContainer,
            title: 'Double Stamps on Weekend Visits',
            subtitle: 'Get 2 stamps per ₹150 spent this Saturday & Sunday',
            perkNote: 'Auto-applied upon QR check-in',
            ctaText: 'View details',
          ),
        ],
      ),
    );
  }

  Widget _buildOfferCard({
    required int index,
    required String badgeText,
    required Color badgeColor,
    required String statusBadge,
    required Color statusColor,
    required String title,
    required String subtitle,
    required String perkNote,
    required String ctaText,
  }) {
    final isClaimed = _claimedOfferIndices.contains(index);

    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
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
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: badgeColor,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      badgeText,
                      style: AppTypography.labelSmall.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: statusColor,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      statusBadge,
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.onSurface,
                        fontWeight: FontWeight.w600,
                        fontSize: 10,
                      ),
                    ),
                  ),
                ],
              ),
              const Icon(
                Icons.bolt_rounded,
                color: AppColors.offer,
                size: 20,
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            title,
            style: AppTypography.titleMedium.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.loyaltyContainer.withValues(alpha: 0.5),
              borderRadius: AppRadius.smBorder,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.add_circle_rounded,
                  size: 14,
                  color: AppColors.loyalty,
                ),
                const SizedBox(width: 4),
                Text(
                  perkNote,
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.onLoyaltyContainer,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Tap to apply at billing',
                style: AppTypography.bodySmall.copyWith(
                  color: AppColors.onSurfaceVariant,
                  fontSize: 11,
                ),
              ),
              FilledButton(
                onPressed: () {
                  setState(() {
                    if (isClaimed) {
                      _claimedOfferIndices.remove(index);
                    } else {
                      _claimedOfferIndices.add(index);
                    }
                  });
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        isClaimed
                            ? 'Offer removed'
                            : 'Offer claimed! Applied to your next check-in.',
                      ),
                      duration: const Duration(seconds: 1),
                    ),
                  );
                },
                style: FilledButton.styleFrom(
                  backgroundColor:
                      isClaimed ? AppColors.primaryContainer : AppColors.primary,
                  foregroundColor: isClaimed ? AppColors.onPrimaryContainer : Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  shape: const StadiumBorder(),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (isClaimed) ...[
                      const Icon(Icons.done_rounded, size: 16),
                      const SizedBox(width: 4),
                      const Text('Applied'),
                    ] else ...[
                      Text(ctaText),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMenuTabContent() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Specialty Drinks & Bites',
            style: AppTypography.titleLarge.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          _buildMenuItem(
            'Signature Cold Brew',
            '18h slow steeped with chicory hints',
            '₹180',
          ),
          _buildMenuItem(
            'Saffron Cardamom Latte',
            'Espresso, saffron syrup, steamed milk',
            '₹210',
          ),
          _buildMenuItem(
            'Almond Butter Croissant',
            'Freshly baked twice daily in bakehouse',
            '₹160',
          ),
        ],
      ),
    );
  }

  Widget _buildMenuItem(String title, String desc, String price) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.mdBorder,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: AppTypography.titleSmall.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(desc, style: AppTypography.bodySmall),
              ],
            ),
          ),
          Text(
            price,
            style: AppTypography.titleMedium.copyWith(
              color: AppColors.primary,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLoyaltyTabContent() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLowest,
          borderRadius: AppRadius.cardBorder,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'How BharatPerks Stamp Pass Works',
              style: AppTypography.titleMedium.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            const Text('• 1 stamp awarded per ₹150 minimum bill amount.'),
            const SizedBox(height: 4),
            const Text('• Collect 5 stamps to unlock a free Bakery Pastry.'),
            const SizedBox(height: 4),
            const Text('• Collect 10 stamps to unlock your Free Signature Latte.'),
          ],
        ),
      ),
    );
  }

  Widget _buildReviewsTabContent() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLowest,
          borderRadius: AppRadius.cardBorder,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.star_rounded,
                  color: AppColors.loyalty,
                  size: 24,
                ),
                const SizedBox(width: 6),
                Text(
                  '4.5 out of 5',
                  style: AppTypography.titleMedium.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const Spacer(),
                Text(
                  '148 Verified Ratings',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
            const Divider(height: 20),
            Text(
              '"Best artisanal coffee place in Saheed Nagar! The Cold Brew Pass saves me so much money every week."',
              style: AppTypography.bodyMedium.copyWith(
                fontStyle: FontStyle.italic,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '— Ananya Mishra, Regular Visitor',
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTableStandeeBanner(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        margin: const EdgeInsets.only(top: 16),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
          borderRadius: AppRadius.mdBorder,
        ),
        child: Row(
          children: [
            const Icon(
              Icons.qr_code_scanner_rounded,
              color: AppColors.primary,
              size: 22,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'At the café? Scan table standee to claim automatically',
                style: AppTypography.bodySmall.copyWith(
                  color: AppColors.onSurface,
                ),
              ),
            ),
            Text(
              'Instant',
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomBar(BuildContext context, ExploreMerchant merchant) {
    return Container(
      padding: EdgeInsets.only(
        left: AppSpacing.screenMargin,
        right: AppSpacing.screenMargin,
        top: 12,
        bottom: MediaQuery.of(context).padding.bottom + 12,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface.withValues(alpha: 0.95),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SizedBox(
        width: double.infinity,
        height: 48,
        child: FilledButton.icon(
          onPressed: () {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Checking in at ${merchant.name}...'),
                duration: const Duration(seconds: 1),
              ),
            );
          },
          icon: const Icon(Icons.verified_rounded, size: 20),
          label: Text(
            'Check in here',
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
    );
  }
}
