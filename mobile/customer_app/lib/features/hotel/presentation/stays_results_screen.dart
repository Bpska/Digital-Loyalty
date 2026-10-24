import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class StaysResultsScreen extends StatefulWidget {
  final String destination;
  final String dates;
  final String guests;

  const StaysResultsScreen({
    super.key,
    this.destination = 'Puri',
    this.dates = '18–20 Oct',
    this.guests = '2 adults · 1 room',
  });

  @override
  State<StaysResultsScreen> createState() => _StaysResultsScreenState();
}

final class _StaysResultsScreenState extends State<StaysResultsScreen> {
  String _selectedSort = 'Recommended';
  final Set<String> _activeChips = {'Near Beach'};
  final Set<String> _wishlisted = <String>{};

  final List<Map<String, dynamic>> _hotelListings = [
    {
      'id': 'mayfair-heritage',
      'title': 'Mayfair Heritage Resort & Spa',
      'category': '4-Star Resort',
      'stars': 4,
      'badge': 'Perks Elite',
      'badgeType': 'elite',
      'location': 'Chakratirtha Road · 150m from Golden Beach',
      'rating': 4.5,
      'ratingLabel': 'Excellent',
      'reviewCount': '1,240 reviews',
      'coinsBonus': '+280 Perks coins',
      'amenityTags': ['Free cancellation', 'Pay at hotel', 'Breakfast included'],
      'originalPrice': '₹5,200',
      'pricePerNight': '₹4,199',
      'totalPrice': '₹9,406 total incl. taxes (2 nights)',
      'tagHeader': 'Beachfront Resort',
      'tagColor': AppColors.primary,
      'photoCounter': '1/5',
      'image':
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'sterling-puri',
      'title': 'Sterling Puri Golden Sands',
      'category': '3-Star Beach Resort',
      'stars': 3,
      'badge': 'Perks Plus',
      'badgeType': 'plus',
      'location': 'Sipasarubali · 300m from private beach',
      'rating': 4.2,
      'ratingLabel': 'Very Good',
      'reviewCount': '860 reviews',
      'coinsBonus': '+190 Perks coins',
      'amenityTags': ['Free cancellation', 'Breakfast included'],
      'originalPrice': '₹3,199',
      'pricePerNight': '₹2,499',
      'totalPrice': '₹5,598 total incl. taxes (2 nights)',
      'tagHeader': '20% OFF Member Special',
      'tagColor': AppColors.error,
      'photoCounter': '1/4',
      'image':
          'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'chariot-resort',
      'title': 'The Chariot Resort & Spa',
      'category': '3-Star Beachfront',
      'stars': 3,
      'badge': 'Popular',
      'badgeType': 'standard',
      'location': 'Marine Drive Road · 50m from beach',
      'rating': 4.0,
      'ratingLabel': 'Good',
      'reviewCount': '620 reviews',
      'coinsBonus': '+120 Perks coins',
      'amenityTags': ['Free cancellation', 'Pay at hotel'],
      'originalPrice': null,
      'pricePerNight': '₹1,899',
      'totalPrice': '₹4,254 total incl. taxes (2 nights)',
      'tagHeader': 'Marine Drive View',
      'tagColor': AppColors.surfaceContainerLowest,
      'photoCounter': '1/3',
      'image':
          'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=600&q=80',
    },
  ];

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          CustomScrollView(
            key: const PageStorageKey('stays_results_scroll_key'),
            slivers: [
              // 1. App Bar Header
              SliverAppBar(
                pinned: true,
                backgroundColor: AppColors.surface.withValues(alpha: 0.95),
                elevation: 1,
                leading: IconButton(
                  icon: const Icon(Icons.arrow_back_rounded),
                  color: AppColors.onSurface,
                  onPressed: () {
                    if (context.canPop()) {
                      context.pop();
                    } else {
                      context.go('/hotel/search');
                    }
                  },
                ),
                title: Text(
                  'Stays Results',
                  style: AppTypography.titleLarge.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                actions: [
                  Container(
                    margin: const EdgeInsets.only(right: 8),
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.saffronLight,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: const [
                        Icon(Icons.stars_rounded,
                            size: 16, color: AppColors.saffronDark),
                        SizedBox(width: 4),
                        Text(
                          '2,450 BP',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: AppColors.saffronDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(right: AppSpacing.sm),
                    child: CircleAvatar(
                      radius: 16,
                      backgroundColor: AppColors.primary,
                      child: const Icon(Icons.person_rounded,
                          size: 18, color: Colors.white),
                    ),
                  ),
                ],
              ),

              // 2. Sticky Search Summary Bar
              SliverToBoxAdapter(
                child: _buildSearchSummaryBar(context),
              ),

              // 3. Filter & Sort Control Bar
              SliverToBoxAdapter(
                child: _buildFilterAndSortControlBar(context),
              ),

              // 4. Member Celebration Banner
              SliverToBoxAdapter(
                child: _buildMemberSpecialBanner(),
              ),

              // 5. Hotel Listings
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.screenMargin,
                  AppSpacing.xs,
                  AppSpacing.screenMargin,
                  80,
                ),
                sliver: SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final hotel = _hotelListings[index];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: _buildHotelCard(context, hotel),
                      );
                    },
                    childCount: _hotelListings.length,
                  ),
                ),
              ),
            ],
          ),

          // Floating Map View FAB
          Positioned(
            bottom: 20,
            left: 0,
            right: 0,
            child: Center(
              child: FilledButton.icon(
                onPressed: () => context.push('/explore/map'),
                icon: const Icon(Icons.map_rounded, size: 18),
                label: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('Map view'),
                    const SizedBox(width: 6),
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: AppColors.saffronDark,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ],
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  elevation: 6,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                  shape: const StadiumBorder(),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchSummaryBar(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
          borderRadius: AppRadius.fullBorder,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 4,
              offset: const Offset(0, 1),
            ),
          ],
        ),
        child: Row(
          children: [
            const Icon(Icons.search_rounded,
                color: AppColors.primary, size: 20),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${widget.destination} · ${widget.dates} · ${widget.guests}',
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const Text(
                    'Golden Beach area',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              icon: const Icon(Icons.tune_rounded, size: 18),
              onPressed: () => context.push('/hotel/filters'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterAndSortControlBar(BuildContext context) {
    final chips = ['Near Beach', 'Free breakfast', '4+ Rating', 'Under ₹3,000'];

    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: AppSpacing.xs,
      ),
      child: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                // Sort trigger
                InkWell(
                  onTap: () {
                    setState(() {
                      _selectedSort = _selectedSort == 'Recommended'
                          ? 'Price: Low to High'
                          : 'Recommended';
                    });
                  },
                  borderRadius: AppRadius.fullBorder,
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainer,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      children: [
                        Text(
                          _selectedSort,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Icon(Icons.keyboard_arrow_down_rounded,
                            size: 16, color: AppColors.outline),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),

                // Filters Button with Badge
                InkWell(
                  onTap: () => context.push('/hotel/filters'),
                  borderRadius: AppRadius.fullBorder,
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: AppColors.primaryContainer,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.tune_rounded,
                            size: 14, color: Colors.white),
                        const SizedBox(width: 4),
                        const Text(
                          'Filters',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          width: 18,
                          height: 18,
                          decoration: const BoxDecoration(
                            color: AppColors.saffronDark,
                            shape: BoxShape.circle,
                          ),
                          child: const Center(
                            child: Text(
                              '2',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),

                // Quick Chips
                ...chips.map((chip) {
                  final isSelected = _activeChips.contains(chip);
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: InkWell(
                      onTap: () {
                        setState(() {
                          if (isSelected) {
                            _activeChips.remove(chip);
                          } else {
                            _activeChips.add(chip);
                          }
                        });
                      },
                      borderRadius: AppRadius.fullBorder,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: isSelected
                              ? AppColors.primary
                              : AppColors.surfaceContainer,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Row(
                          children: [
                            if (isSelected) ...[
                              const Icon(Icons.check_rounded,
                                  size: 12, color: Colors.white),
                              const SizedBox(width: 4),
                            ],
                            Text(
                              chip,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: isSelected
                                    ? FontWeight.bold
                                    : FontWeight.normal,
                                color: isSelected
                                    ? Colors.white
                                    : AppColors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }),
              ],
            ),
          ),
          const SizedBox(height: 8),

          // Count & Context
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: const [
                  Text(
                    '48 stays',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                    ),
                  ),
                  SizedBox(width: 4),
                  Text(
                    'in Puri',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    Icon(Icons.location_on_rounded,
                        size: 14, color: AppColors.primary),
                    SizedBox(width: 2),
                    Flexible(
                      child: Text(
                        'Golden Beach & Marine Drive',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMemberSpecialBanner() {
    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: AppSpacing.xs,
      ),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: AppColors.saffronLight,
          borderRadius: AppRadius.cardBorder,
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: const BoxDecoration(
                color: AppColors.saffronDark,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.monetization_on_rounded,
                  size: 20, color: Colors.white),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Text(
                        'MEMBER SPECIAL',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: AppColors.saffronDark,
                          letterSpacing: 0.5,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 1),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: const Text(
                          '2X BOOST',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  const Text(
                    'Earn 2x loyalty coins on all Puri beachfront stays this season.',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.onSurface,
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

  Widget _buildHotelCard(BuildContext context, Map<String, dynamic> hotel) {
    final hotelId = hotel['id'] as String;
    final isFav = _wishlisted.contains(hotelId);

    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push('/hotel/detail/$hotelId'),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
          // Media Header
          Stack(
            children: [
              Container(
                height: 190,
                width: double.infinity,
                color: AppColors.surfaceContainer,
                child: AppNetworkImage(
                  imageUrl: hotel['image'] as String,
                  height: 190,
                  width: double.infinity,
                  category: ImageCategory.hotelResult,
                  fit: BoxFit.cover,
                  fallbackIcon: Icons.hotel_rounded,
                ),
              ),

              // Tag Header Badge
              Positioned(
                top: 10,
                left: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: hotel['tagColor'] as Color,
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Text(
                    hotel['tagHeader'] as String,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: hotel['tagColor'] == AppColors.surfaceContainerLowest
                          ? AppColors.onSurface
                          : Colors.white,
                    ),
                  ),
                ),
              ),

              // Wishlist Heart Button
              Positioned(
                top: 10,
                right: 10,
                child: IconButton.filled(
                  onPressed: () {
                    setState(() {
                      if (isFav) {
                        _wishlisted.remove(hotelId);
                      } else {
                        _wishlisted.add(hotelId);
                      }
                    });
                  },
                  icon: Icon(
                    isFav ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                    size: 18,
                    color: isFav ? AppColors.error : AppColors.onSurface,
                  ),
                  style: IconButton.styleFrom(
                    backgroundColor: Colors.white.withValues(alpha: 0.9),
                  ),
                ),
              ),

              // Photo counter
              Positioned(
                bottom: 10,
                right: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.6),
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Text(
                    hotel['photoCounter'] as String,
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ],
          ),

          // Card Body
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Star rating + Category + Badge
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Row(
                          children: List.generate(
                            hotel['stars'] as int,
                            (_) => const Icon(Icons.star_rounded,
                                size: 14, color: AppColors.saffronDark),
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          hotel['category'] as String,
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: hotel['badgeType'] == 'elite'
                            ? AppColors.primaryContainer.withValues(alpha: 0.15)
                            : AppColors.saffronLight,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.verified_rounded,
                            size: 12,
                            color: hotel['badgeType'] == 'elite'
                                ? AppColors.primary
                                : AppColors.saffronDark,
                          ),
                          const SizedBox(width: 3),
                          Text(
                            hotel['badge'] as String,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: hotel['badgeType'] == 'elite'
                                  ? AppColors.primary
                                  : AppColors.saffronDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),

                // Hotel Name
                Text(
                  hotel['title'] as String,
                  style: AppTypography.titleLarge.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 2),

                // Location
                Row(
                  children: [
                    const Icon(Icons.pin_drop_rounded,
                        size: 14, color: AppColors.primary),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        hotel['location'] as String,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),

                // Rating Block
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '${hotel['rating']}',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(width: 2),
                          const Icon(Icons.star_rounded,
                              size: 12, color: Colors.white),
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      hotel['ratingLabel'] as String,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '(${hotel['reviewCount']})',
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                // Perks & Tags
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.saffronLight,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.toll_rounded,
                              size: 13, color: AppColors.saffronDark),
                          const SizedBox(width: 4),
                          Text(
                            hotel['coinsBonus'] as String,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: AppColors.saffronDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                    ...(hotel['amenityTags'] as List<String>).map((tag) {
                      return Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainer,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Text(
                          tag,
                          style: const TextStyle(
                            fontSize: 10,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      );
                    }),
                  ],
                ),
                const SizedBox(height: 12),

                // Price & Action Strip
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.mdBorder,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                if (hotel['originalPrice'] != null) ...[
                                  Text(
                                    hotel['originalPrice'] as String,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: AppColors.outline,
                                      decoration: TextDecoration.lineThrough,
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                ],
                                Text(
                                  hotel['pricePerNight'] as String,
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.primary,
                                  ),
                                ),
                                const Text(
                                  '/night',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: AppColors.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              hotel['totalPrice'] as String,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 10,
                                color: AppColors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: () => context.push('/hotel/room-select/$hotelId'),
                        style: FilledButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          foregroundColor: Colors.white,
                          shape: const StadiumBorder(),
                        ),
                        child: const Text('View Deal'),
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
}
