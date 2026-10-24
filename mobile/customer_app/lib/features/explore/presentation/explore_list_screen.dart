import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/utils/debouncer.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/explore/data/sample_explore_data.dart';
import 'package:scanloyal_customer/features/explore/domain/explore_models.dart';

final class ExploreListScreen extends StatefulWidget {
  const ExploreListScreen({super.key});

  @override
  State<ExploreListScreen> createState() => _ExploreListScreenState();
}

final class _ExploreListScreenState extends State<ExploreListScreen> {
  final TextEditingController _searchController = TextEditingController();
  final Debouncer _searchDebouncer = Debouncer(duration: const Duration(milliseconds: 250));
  String _debouncedSearchQuery = '';
  String _selectedCategory = 'All';
  String _selectedCity = 'Bhubaneswar';
  String _sortBy = 'Rating';
  final Set<String> _bookmarkedIds = {'masala-brew-cafe'};

  final List<String> _categories = [
    'All',
    'Cafés',
    'Restaurants',
    'Kirana',
    'Bakeries',
    'Salons',
  ];

  @override
  void dispose() {
    _searchDebouncer.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _toggleBookmark(String id) {
    setState(() {
      if (_bookmarkedIds.contains(id)) {
        _bookmarkedIds.remove(id);
      } else {
        _bookmarkedIds.add(id);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final query = _debouncedSearchQuery;
    final merchants = SampleExploreData.merchants.where((m) {
      if (_selectedCategory == 'Cafés' && !m.category.contains('Café')) {
        return false;
      }
      if (_selectedCategory == 'Restaurants' &&
          !m.category.contains('Dining') &&
          !m.category.contains('Biryani')) {
        return false;
      }
      if (_selectedCategory == 'Kirana' && !m.category.contains('Supermarket')) {
        return false;
      }
      if (_selectedCategory == 'Bakeries' && !m.category.contains('Bakery')) {
        return false;
      }
      if (_selectedCategory == 'Salons' && !m.category.contains('Salon')) {
        return false;
      }
      if (query.isNotEmpty) {
        return m.name.toLowerCase().contains(query) ||
            m.category.toLowerCase().contains(query) ||
            m.area.toLowerCase().contains(query);
      }
      return true;
    }).toList();

    // Sort list
    if (_sortBy == 'Rating') {
      merchants.sort((a, b) => b.rating.compareTo(a.rating));
    } else if (_sortBy == 'Distance') {
      merchants.sort((a, b) => a.distanceKm.compareTo(b.distanceKm));
    }

    return AppScaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        slivers: [
          // 1. App Bar Header
          SliverAppBar(
            pinned: true,
            floating: false,
            backgroundColor: AppColors.surface.withValues(alpha: 0.95),
            elevation: 1,
            leading: IconButton(
              icon: const Icon(Icons.location_on_rounded, color: AppColors.primary),
              onPressed: () => context.push('/states/location-off'),
            ),
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '$_selectedCity, Odisha',
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    letterSpacing: 0.6,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  'Explore List',
                  style: AppTypography.headlineSmall.copyWith(
                    color: AppColors.onSurface,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.search_rounded),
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

          // 2. Search & Location Selector Bar
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.xs,
              ),
              child: Column(
                children: [
                  // Location Switcher + Live Perks Pill
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      InkWell(
                        onTap: () => _showCityPicker(context),
                        borderRadius: AppRadius.fullBorder,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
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
                                size: 16,
                                color: AppColors.primary,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                _selectedCity,
                                style: AppTypography.labelMedium.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                Icons.keyboard_arrow_down_rounded,
                                size: 16,
                                color: AppColors.onSurfaceVariant,
                              ),
                            ],
                          ),
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.primary,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'LIVE PERKS',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.primary,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.6,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Tactile Search Box
                  Container(
                    height: 52,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.sm,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLowest,
                      borderRadius: AppRadius.cardBorder,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.05),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.search_rounded,
                          color: AppColors.primary,
                          size: 22,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: _searchController,
                            onChanged: (val) {
                              _searchDebouncer.run(() {
                                if (mounted) {
                                  setState(() {
                                    _debouncedSearchQuery = val.trim().toLowerCase();
                                  });
                                }
                              });
                            },
                            style: AppTypography.bodyMedium,
                            decoration: InputDecoration(
                              hintText: 'Search cafés, dining, stores...',
                              hintStyle: AppTypography.bodyMedium.copyWith(
                                color: AppColors.outline,
                              ),
                              border: InputBorder.none,
                              isDense: true,
                              contentPadding: EdgeInsets.zero,
                            ),
                          ),
                        ),
                        if (_searchController.text.isNotEmpty)
                          IconButton(
                            icon: const Icon(Icons.clear_rounded, size: 18),
                            color: AppColors.outline,
                            onPressed: () {
                              _searchController.clear();
                              _searchDebouncer.cancel();
                              setState(() {
                                _debouncedSearchQuery = '';
                              });
                            },
                          )
                        else
                          const Icon(
                            Icons.mic_none_rounded,
                            color: AppColors.outline,
                            size: 20,
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // 3. Category Horizontal Pills
          SliverToBoxAdapter(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.xs,
              ),
              child: Row(
                children: _categories.map((cat) {
                  final isSelected = _selectedCategory == cat;
                  IconData icon;
                  switch (cat) {
                    case 'Cafés':
                      icon = Icons.local_cafe_rounded;
                      break;
                    case 'Restaurants':
                      icon = Icons.restaurant_rounded;
                      break;
                    case 'Kirana':
                      icon = Icons.storefront_rounded;
                      break;
                    case 'Bakeries':
                      icon = Icons.bakery_dining_rounded;
                      break;
                    case 'Salons':
                      icon = Icons.spa_rounded;
                      break;
                    default:
                      icon = Icons.stars_rounded;
                  }

                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: InkWell(
                      onTap: () => setState(() => _selectedCategory = cat),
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
                              cat,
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
                }).toList(),
              ),
            ),
          ),

          // 4. Filter & Map Switch Header
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.sm,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        Flexible(
                          child: Text(
                            '${merchants.length} places nearby',
                            style: AppTypography.titleLarge.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '• Saheed Nagar',
                          style: AppTypography.bodySmall.copyWith(
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Row(
                    children: [
                      // Sort Dropdown
                      PopupMenuButton<String>(
                        initialValue: _sortBy,
                        onSelected: (val) => setState(() => _sortBy = val),
                        shape: const RoundedRectangleBorder(
                          borderRadius: AppRadius.cardBorder,
                        ),
                        itemBuilder: (context) => [
                          const PopupMenuItem(
                            value: 'Rating',
                            child: Text('Sort: Rating'),
                          ),
                          const PopupMenuItem(
                            value: 'Distance',
                            child: Text('Sort: Distance'),
                          ),
                        ],
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceContainer,
                            borderRadius: AppRadius.fullBorder,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'Sort: $_sortBy',
                                style: AppTypography.labelSmall.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                Icons.expand_more_rounded,
                                size: 14,
                                color: AppColors.onSurfaceVariant,
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),

                      // Map View Toggle Pill Button
                      InkWell(
                        onTap: () => context.push('/explore/map'),
                        borderRadius: AppRadius.fullBorder,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.primaryFixed,
                            borderRadius: AppRadius.fullBorder,
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.primary.withValues(alpha: 0.12),
                                blurRadius: 6,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.map_rounded,
                                size: 16,
                                color: AppColors.onPrimary,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                'Map',
                                style: AppTypography.labelMedium.copyWith(
                                  color: AppColors.primaryDark,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          // 5. Merchant Business Cards List
          SliverPadding(
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.screenMargin,
              vertical: AppSpacing.xs,
            ),
            sliver: SliverList(
              delegate: SliverChildBuilderDelegate(
                (context, index) {
                  final merchant = merchants[index];
                  final isBookmarked = _bookmarkedIds.contains(merchant.id);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppSpacing.md),
                    child: _buildBusinessCard(
                      context,
                      merchant: merchant,
                      isBookmarked: isBookmarked,
                      onToggleBookmark: () => _toggleBookmark(merchant.id),
                    ),
                  );
                },
                childCount: merchants.length,
              ),
            ),
          ),

          const SliverToBoxAdapter(
            child: SizedBox(height: 48),
          ),
        ],
      ),
    );
  }

  Widget _buildBusinessCard(
    BuildContext context, {
    required ExploreMerchant merchant,
    required bool isBookmarked,
    required VoidCallback onToggleBookmark,
  }) {
    return InkWell(
      onTap: () => context.push('/explore/business/${merchant.id}'),
      borderRadius: AppRadius.cardBorder,
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLowest,
          borderRadius: AppRadius.cardBorder,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Top Cover Photo Container + Badges Overlay
            Stack(
              children: [
                Container(
                  height: 160,
                  width: double.infinity,
                  color: AppColors.surfaceContainerHigh,
                  child: AppNetworkImage(
                    imageUrl: merchant.coverUrl,
                    height: 160,
                    width: double.infinity,
                    category: ImageCategory.merchantCard,
                    fit: BoxFit.cover,
                    fallbackIcon: merchant.icon,
                  ),
                ),

                // Top Left Badges
                Positioned(
                  top: 10,
                  left: 10,
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.offer,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.local_fire_department_rounded,
                              size: 13,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${merchant.activeOffersCount} offers active',
                              style: AppTypography.labelSmall.copyWith(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.loyaltyContainer,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.military_tech_rounded,
                              size: 13,
                              color: AppColors.onLoyaltyContainer,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'Stamp Card (${merchant.stampProgress})',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onLoyaltyContainer,
                                fontWeight: FontWeight.bold,
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                // Top Right Favorite Button
                Positioned(
                  top: 10,
                  right: 10,
                  child: InkWell(
                    onTap: onToggleBookmark,
                    borderRadius: AppRadius.fullBorder,
                    child: Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.surfaceContainerLowest.withValues(
                          alpha: 0.9,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.12),
                            blurRadius: 4,
                          ),
                        ],
                      ),
                      child: Icon(
                        isBookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: 20,
                        color: isBookmarked ? AppColors.offer : AppColors.onSurface,
                      ),
                    ),
                  ),
                ),
              ],
            ),

            // Card Body
            Padding(
              padding: const EdgeInsets.all(AppSpacing.sm),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Merchant Name + Verified + Rating
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Row(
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
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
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
                            const SizedBox(width: 2),
                            Text(
                              merchant.rating.toString(),
                              style: AppTypography.labelSmall.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(width: 2),
                            Text(
                              '(${merchant.reviewsCount}+)',
                              style: AppTypography.bodySmall.copyWith(
                                color: AppColors.onSurfaceVariant,
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),

                  // Metadata subtitle
                  Text(
                    '${merchant.category} • ${merchant.distanceKm} km • ${merchant.area}',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 4),

                  // Timing
                  Row(
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.primaryDark,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        merchant.openTiming,
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.primary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),

                  // Mini Stamp Progress Tracker Bar
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLow,
                      borderRadius: AppRadius.smBorder,
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Row(
                            children: List.generate(
                              merchant.totalStamps,
                              (idx) => Expanded(
                                child: Container(
                                  height: 6,
                                  margin: const EdgeInsets.symmetric(horizontal: 1.5),
                                  decoration: BoxDecoration(
                                    color: idx < merchant.stampsCollected
                                        ? AppColors.loyalty
                                        : AppColors.surfaceContainerHigh,
                                    borderRadius: BorderRadius.circular(3),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          merchant.stampRewardTitle,
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.loyalty,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),

                  // Offer Snippet
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.offerContainer,
                      borderRadius: AppRadius.smBorder,
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.percent_rounded,
                          size: 16,
                          color: AppColors.offer,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            merchant.highlightOfferTitle,
                            style: AppTypography.labelMedium.copyWith(
                              color: AppColors.onOfferContainer,
                              fontWeight: FontWeight.bold,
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
            ),
          ],
        ),
      ),
    );
  }

  void _showCityPicker(BuildContext context) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: AppRadius.modalTopBorder,
      ),
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.screenMargin),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Select City Hub',
                  style: AppTypography.titleLarge.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                ...SampleExploreData.cityHubs.map(
                  (hub) => ListTile(
                    leading: const Icon(
                      Icons.location_city_rounded,
                      color: AppColors.primary,
                    ),
                    title: Text(
                      hub.name,
                      style: AppTypography.titleMedium.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    subtitle: Text(hub.subAreas, style: AppTypography.bodySmall),
                    trailing: Text(
                      hub.partnerCount,
                      style: AppTypography.labelMedium.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    onTap: () {
                      setState(() => _selectedCity = hub.name);
                      Navigator.pop(context);
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
