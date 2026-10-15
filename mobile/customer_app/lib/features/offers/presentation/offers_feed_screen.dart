import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_shadows.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

class OffersFeedScreen extends StatefulWidget {
  const OffersFeedScreen({super.key});

  @override
  State<OffersFeedScreen> createState() => _OffersFeedScreenState();
}

class _OffersFeedScreenState extends State<OffersFeedScreen> {
  String _selectedFilter = 'Near me';
  bool _onlySavedPlaces = false;
  final TextEditingController _searchController = TextEditingController();
  final Set<String> _bookmarkedOfferIds = {};

  final List<_MerchantOffersGroup> _merchantGroups = const [
    _MerchantOffersGroup(
      merchantId: 'masala-brew',
      name: 'Masala Brew Café',
      isOpen: true,
      rating: '4.5',
      location: '0.8 km · Saheed Nagar',
      category: 'Cafés',
      icon: Icons.local_cafe_rounded,
      iconColor: AppColors.primary,
      deals: [
        _DealItem(
          id: 'mbrew-20off',
          tag: 'ENDS TODAY',
          tagColor: AppColors.error,
          bonusText: '+1 bonus stamp',
          title: '20% OFF all coffees',
          subtitle: 'Min bill ₹200 · Ends today 11:59 PM',
          badgeText: 'Flash Deal',
          badgeIcon: Icons.bolt_rounded,
          isPrimaryCta: true,
          ctaText: 'Claim',
        ),
        _DealItem(
          id: 'mbrew-bogo',
          tag: 'BOGO',
          tagColor: AppColors.error,
          bonusText: null,
          title: 'Buy 1 Get 1 on sandwiches',
          subtitle: 'Weekdays 3–6 PM · Valid on gourmet menu',
          badgeText: 'Dine-in & Takeaway',
          badgeIcon: Icons.store_rounded,
          isPrimaryCta: false,
          ctaText: 'Claim',
        ),
        _DealItem(
          id: 'mbrew-double-stamps',
          tag: 'DOUBLE STAMPS',
          tagColor: AppColors.saffronDark,
          bonusText: null,
          title: 'Double stamps this weekend',
          subtitle: 'Get 2x stamp progress on all takeaway orders',
          badgeText: 'Member Exclusive',
          badgeIcon: Icons.workspace_premium_rounded,
          isPrimaryCta: false,
          ctaText: 'Activate',
          isSaffronCta: true,
        ),
      ],
    ),
    _MerchantOffersGroup(
      merchantId: 'spice-route',
      name: 'Spice Route Kitchen',
      isOpen: true,
      rating: '4.3',
      location: '1.2 km · Jaydev Vihar',
      category: 'Restaurants',
      icon: Icons.dinner_dining_rounded,
      iconColor: AppColors.primary,
      deals: [
        _DealItem(
          id: 'srk-flat-150',
          tag: 'FLAT ₹150 OFF',
          tagColor: AppColors.error,
          bonusText: null,
          title: 'Flat ₹150 OFF on dinner bill',
          subtitle: 'Min bill ₹600 · Valid till Sunday',
          badgeText: 'Dinner Only',
          badgeIcon: Icons.nightlife_rounded,
          isPrimaryCta: true,
          ctaText: 'Claim',
        ),
        _DealItem(
          id: 'srk-free-dessert',
          tag: 'FREE DESSERT',
          tagColor: AppColors.secondary,
          bonusText: null,
          title: 'Free dessert with any dinner thali',
          subtitle: 'Choice of Gulab Jamun or Rasmalai',
          badgeText: 'Dining Special',
          badgeIcon: Icons.bakery_dining_rounded,
          isPrimaryCta: false,
          ctaText: 'Claim',
        ),
      ],
    ),
    _MerchantOffersGroup(
      merchantId: 'fresh-basket',
      name: 'Fresh Basket Mart',
      isOpen: true,
      rating: '4.7',
      location: '0.5 km · 12th Main',
      category: 'Kirana',
      icon: Icons.storefront_rounded,
      iconColor: AppColors.primary,
      deals: [
        _DealItem(
          id: 'fbm-cashback-50',
          tag: 'CASHBACK',
          tagColor: AppColors.primary,
          bonusText: null,
          title: '₹50 instant voucher on ₹500 grocery',
          subtitle: 'Valid on daily staples & pantry items',
          badgeText: 'Instant Voucher',
          badgeIcon: Icons.local_offer_rounded,
          isPrimaryCta: true,
          ctaText: 'Claim',
        ),
      ],
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _toggleBookmark(String dealId) {
    setState(() {
      if (_bookmarkedOfferIds.contains(dealId)) {
        _bookmarkedOfferIds.remove(dealId);
      } else {
        _bookmarkedOfferIds.add(dealId);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Deal bookmarked to your wallet!'),
            duration: Duration(seconds: 1),
          ),
        );
      }
    });
  }

  List<_MerchantOffersGroup> get _filteredGroups {
    final query = _searchController.text.trim().toLowerCase();
    return _merchantGroups.where((group) {
      if (_onlySavedPlaces && group.merchantId != 'masala-brew') {
        return false;
      }
      if (_selectedFilter != 'Near me' && _selectedFilter != 'Ending soon') {
        if (!group.category.toLowerCase().contains(_selectedFilter.toLowerCase())) {
          return false;
        }
      }
      if (query.isNotEmpty) {
        final matchesMerchant = group.name.toLowerCase().contains(query);
        final matchesDeals = group.deals.any(
          (d) =>
              d.title.toLowerCase().contains(query) ||
              d.subtitle.toLowerCase().contains(query),
        );
        return matchesMerchant || matchesDeals;
      }
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.background,
        elevation: 0,
        scrolledUnderElevation: 0,
        leading: Container(
          margin: const EdgeInsets.only(left: AppSpacing.sm),
          child: const CircleAvatar(
            backgroundColor: AppColors.primaryContainer,
            child: Icon(
              Icons.location_on_rounded,
              color: AppColors.primary,
              size: 20,
            ),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'BHUBANESWAR',
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.textSecondary,
                letterSpacing: 0.8,
                fontWeight: FontWeight.w700,
              ),
            ),
            Text(
              'Offers Feed',
              style: AppTypography.headlineSmall.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => context.push('/notifications'),
            icon: const Icon(Icons.notifications_outlined),
          ),
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.sm),
            child: GestureDetector(
              onTap: () => context.push('/profile'),
              child: const CircleAvatar(
                radius: 16,
                backgroundColor: AppColors.primary,
                child: Icon(Icons.person, color: Colors.white, size: 18),
              ),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Search & Context Banner
            _buildSearchBanner(),

            const SizedBox(height: AppSpacing.xs),

            // Horizontal Filter Chips
            _buildFilterChips(),

            const SizedBox(height: AppSpacing.xs),

            // "Only places I visit" Switch Row
            _buildSavedPlacesSwitch(),

            const SizedBox(height: AppSpacing.sm),

            // Merchant Groups & Deals
            if (_filteredGroups.isEmpty) ...[
              _buildEmptyState(),
            ] else ...[
              ..._filteredGroups.map((group) => _buildMerchantGroup(group)),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildSearchBanner() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.explore_rounded,
                size: 16,
                color: AppColors.primary,
              ),
              const SizedBox(width: 4),
              Text(
                'Discover active deals & member perks in Bhubaneswar',
                style: AppTypography.bodySmall.copyWith(
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          Container(
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: AppRadius.fullBorder,
              boxShadow: AppShadows.card,
              border: Border.all(
                color: AppColors.outlineVariant.withValues(alpha: 0.4),
              ),
            ),
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                hintText: 'Search deals, cafés, discounts...',
                hintStyle: AppTypography.bodyMedium.copyWith(
                  color: AppColors.outline,
                ),
                prefixIcon: const Icon(Icons.search_rounded, color: AppColors.outline),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear_rounded, size: 18),
                        onPressed: () {
                          _searchController.clear();
                          setState(() {});
                        },
                      )
                    : const Icon(Icons.mic_none_rounded, color: AppColors.outline),
                border: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChips() {
    final chips = [
      'Near me',
      'Ending soon',
      'Cafés',
      'Restaurants',
      'Kirana',
      'Salons',
      'Hotels',
      '% Off',
    ];

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: 4,
      ),
      child: Row(
        children: chips.map((chip) {
          final isSelected = _selectedFilter == chip;
          final isEndingSoon = chip == 'Ending soon';

          return Padding(
            padding: const EdgeInsets.only(right: AppSpacing.xs),
            child: FilterChip(
              selected: isSelected,
              onSelected: (_) => setState(() => _selectedFilter = chip),
              label: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (chip == 'Near me') ...[
                    const Icon(Icons.near_me_rounded, size: 14),
                    const SizedBox(width: 4),
                  ] else if (isEndingSoon) ...[
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: AppColors.error,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                  ],
                  Text(chip),
                ],
              ),
              selectedColor: isEndingSoon ? AppColors.errorContainer : AppColors.primary,
              labelStyle: TextStyle(
                color: isSelected
                    ? (isEndingSoon ? AppColors.onErrorContainer : Colors.white)
                    : AppColors.textPrimary,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                fontSize: 12,
              ),
              backgroundColor: AppColors.surfaceContainerLow,
              shape: const StadiumBorder(),
              showCheckmark: false,
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildSavedPlacesSwitch() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
          borderRadius: AppRadius.cardBorder,
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: AppColors.primaryContainer.withValues(alpha: 0.3),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.loyalty_rounded,
                color: AppColors.primary,
                size: 18,
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Only places I visit',
                    style: AppTypography.titleSmall.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    'Show deals from your saved loyalty cards',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.textSecondary,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
            Switch(
              value: _onlySavedPlaces,
              onChanged: (val) => setState(() => _onlySavedPlaces = val),
              activeThumbColor: AppColors.primary,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMerchantGroup(_MerchantOffersGroup group) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.md,
        AppSpacing.screenMargin,
        0,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Merchant Header
          InkWell(
            onTap: () => context.push('/wallet/cards/${group.merchantId}'),
            borderRadius: AppRadius.buttonBorder,
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerHigh,
                    borderRadius: AppRadius.buttonBorder,
                  ),
                  child: Icon(group.icon, color: group.iconColor, size: 24),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              group.name,
                              style: AppTypography.titleMedium.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.primaryFixed,
                              borderRadius: AppRadius.fullBorder,
                            ),
                            child: const Text(
                              'Open now',
                              style: TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w800,
                                color: AppColors.primary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          const Icon(
                            Icons.star_rounded,
                            size: 14,
                            color: AppColors.saffronDark,
                          ),
                          const SizedBox(width: 2),
                          Text(
                            group.rating,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.saffronDark,
                            ),
                          ),
                          const SizedBox(width: 4),
                          const Text('•', style: TextStyle(color: AppColors.textSecondary)),
                          const SizedBox(width: 4),
                          Text(
                            group.location,
                            style: AppTypography.bodySmall.copyWith(
                              color: AppColors.textSecondary,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const Icon(
                  Icons.chevron_right_rounded,
                  color: AppColors.outline,
                ),
              ],
            ),
          ),

          const SizedBox(height: AppSpacing.sm),

          // Deals
          ...group.deals.map((deal) => _buildDealCard(deal, group)),
        ],
      ),
    );
  }

  Widget _buildDealCard(_DealItem deal, _MerchantOffersGroup group) {
    final isBookmarked = _bookmarkedOfferIds.contains(deal.id);

    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.xs),
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.subtle,
        border: Border.all(
          color: AppColors.outlineVariant.withValues(alpha: 0.3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Tags & Bookmark row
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
                      color: deal.tagColor.withValues(alpha: 0.15),
                      borderRadius: AppRadius.buttonBorder,
                    ),
                    child: Text(
                      deal.tag,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: deal.tagColor,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                  if (deal.bonusText != null) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.saffronLight,
                        borderRadius: AppRadius.buttonBorder,
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.stars_rounded,
                            size: 13,
                            color: AppColors.saffronDark,
                          ),
                          const SizedBox(width: 3),
                          Text(
                            deal.bonusText!,
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: AppColors.saffronDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
              IconButton(
                onPressed: () => _toggleBookmark(deal.id),
                icon: Icon(
                  isBookmarked
                      ? Icons.bookmark_rounded
                      : Icons.bookmark_border_rounded,
                  color: isBookmarked ? AppColors.primary : AppColors.outline,
                  size: 20,
                ),
                visualDensity: VisualDensity.compact,
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.xs),

          // Title & Subtitle (Tappable to detail)
          InkWell(
            onTap: () => context.push('/offers/${deal.id}'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  deal.title,
                  style: AppTypography.titleMedium.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  deal.subtitle,
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: AppSpacing.sm),

          // Bottom Bar: Badge and Action CTA
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Icon(
                    deal.badgeIcon,
                    size: 14,
                    color: AppColors.outline,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    deal.badgeText,
                    style: AppTypography.labelSmall.copyWith(
                      color: AppColors.outline,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
              if (deal.isSaffronCta) ...[
                FilledButton.tonal(
                  onPressed: () => context.push('/offers/${deal.id}'),
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.saffronLight,
                    foregroundColor: AppColors.saffronDark,
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.md,
                      vertical: 4,
                    ),
                  ),
                  child: Text(deal.ctaText),
                ),
              ] else if (deal.isPrimaryCta) ...[
                FilledButton(
                  onPressed: () => context.push('/offers/claimed/${deal.id}'),
                  style: FilledButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.md,
                      vertical: 4,
                    ),
                  ),
                  child: Text(deal.ctaText),
                ),
              ] else ...[
                FilledButton.tonal(
                  onPressed: () => context.push('/offers/${deal.id}'),
                  style: FilledButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.md,
                      vertical: 4,
                    ),
                  ),
                  child: Text(deal.ctaText),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.xxl),
      alignment: Alignment.center,
      child: Column(
        children: [
          const Icon(
            Icons.local_offer_outlined,
            size: 54,
            color: AppColors.outlineVariant,
          ),
          const SizedBox(height: AppSpacing.md),
          Text(
            'No offers match your criteria',
            style: AppTypography.titleMedium.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            'Try clearing your search query or selecting a different category filter.',
            textAlign: TextAlign.center,
            style: AppTypography.bodySmall.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _MerchantOffersGroup {
  const _MerchantOffersGroup({
    required this.merchantId,
    required this.name,
    required this.isOpen,
    required this.rating,
    required this.location,
    required this.category,
    required this.icon,
    required this.iconColor,
    required this.deals,
  });

  final String merchantId;
  final String name;
  final bool isOpen;
  final String rating;
  final String location;
  final String category;
  final IconData icon;
  final Color iconColor;
  final List<_DealItem> deals;
}

class _DealItem {
  const _DealItem({
    required this.id,
    required this.tag,
    required this.tagColor,
    required this.bonusText,
    required this.title,
    required this.subtitle,
    required this.badgeText,
    required this.badgeIcon,
    required this.isPrimaryCta,
    required this.ctaText,
    this.isSaffronCta = false,
  });

  final String id;
  final String tag;
  final Color tagColor;
  final String? bonusText;
  final String title;
  final String subtitle;
  final String badgeText;
  final IconData badgeIcon;
  final bool isPrimaryCta;
  final String ctaText;
  final bool isSaffronCta;
}
