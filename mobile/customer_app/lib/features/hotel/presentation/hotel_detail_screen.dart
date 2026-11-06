import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class HotelDetailScreen extends ConsumerStatefulWidget {
  final String hotelId;

  const HotelDetailScreen({
    super.key,
    this.hotelId = 'hotel_kalinga_residency',
  });

  @override
  ConsumerState<HotelDetailScreen> createState() => _HotelDetailScreenState();
}

final class _HotelDetailScreenState extends ConsumerState<HotelDetailScreen> {
  bool _isWishlisted = false;

  HotelProperty? _lookupLiveProperty() {
    if (widget.hotelId == 'hotel_kalinga_residency' ||
        widget.hotelId.isEmpty ||
        widget.hotelId == 'kalinga') {
      return null;
    }
    try {
      final asyncVal = ref.watch(hotelPropertyDetailsProvider(widget.hotelId));
      return asyncVal.asData?.value;
    } catch (_) {
      return null;
    }
  }

  Map<String, dynamic> get _hotelData {
    final liveProp = _lookupLiveProperty();
    if (liveProp != null && liveProp.name.isNotEmpty) {
      final locationParts = [liveProp.address, liveProp.city].where((s) => s.isNotEmpty).join(', ');
      return {
        'name': liveProp.name,
        'address': locationParts.isNotEmpty ? locationParts : 'Odisha',
        'rating': liveProp.starRating > 0
            ? liveProp.starRating.toStringAsFixed(1)
            : (liveProp.reviewScore > 0 ? liveProp.reviewScore.toStringAsFixed(1) : '4.8'),
        'reviews': liveProp.reviewCount > 0 ? '${liveProp.reviewCount} verified reviews' : '1,240 verified reviews',
        'rank': '#1 of 65 stays in ${liveProp.city.isNotEmpty ? liveProp.city : 'Bhubaneswar'}',
        'price': liveProp.startingPrice > 0 ? liveProp.startingPrice.toInt().toString() : '2,499',
        'image': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      };
    }

    final id = widget.hotelId.toLowerCase();
    if (id.contains('mayfair')) {
      return {
        'name': 'Mayfair Lagoon Staycation',
        'address': '8-B Jaydev Vihar, Bhubaneswar, Odisha',
        'rating': '4.8',
        'reviews': '1,240 verified reviews',
        'rank': '#1 of 65 stays in Bhubaneswar',
        'price': '4,200',
        'image': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      };
    } else if (id.contains('swosti')) {
      return {
        'name': 'Swosti Premium Hotel & Suites',
        'address': 'P1 Puri-Cuttack Road, Bhubaneswar, Odisha',
        'rating': '4.6',
        'reviews': '890 verified reviews',
        'rank': '#4 of 65 stays in Bhubaneswar',
        'price': '3,100',
        'image': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      };
    } else if (id.contains('vivanta')) {
      return {
        'name': 'Vivanta Bhubaneswar DN Square',
        'address': 'Patia - Khandagiri Highway, Bhubaneswar, Odisha',
        'rating': '4.9',
        'reviews': '540 verified reviews',
        'rank': '#2 of 65 stays in Bhubaneswar',
        'price': '5,800',
        'image': 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
      };
    }
    return {
      'name': 'Hotel Kalinga Residency',
      'address': 'Chakratirtha Road, Near Light House & Golden Beach, Puri, Odisha',
      'rating': '4.3',
      'reviews': '940 verified reviews',
      'rank': '#3 of 48 stays in Puri',
      'price': '2,499',
      'image': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    };
  }

  void _navigateBack() {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  void _showFeedbackToast(String message, IconData icon) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.onBackground,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
        content: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: AppColors.saffron, size: 18),
            const SizedBox(width: AppSpacing.xs),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
        duration: const Duration(milliseconds: 1800),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _navigateBack();
      },
      child: AppScaffold(
        body: Stack(
          children: [
            CustomScrollView(
              slivers: [
                // Top AppBar
                SliverAppBar(
                  pinned: true,
                  elevation: 0,
                  backgroundColor: AppColors.surface,
                  foregroundColor: AppColors.onSurface,
                  leading: IconButton(
                    icon: const Icon(Icons.arrow_back),
                    onPressed: _navigateBack,
                  ),
                title: Text(
                  'Hotel Detail',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: AppColors.onSurface,
                      ),
                ),
                actions: [
                  IconButton(
                    icon: const Icon(Icons.share_outlined),
                    onPressed: () => _showFeedbackToast(
                      'Sharing Hotel Kalinga Residency link...',
                      Icons.share,
                    ),
                  ),
                  IconButton(
                    icon: Icon(
                      _isWishlisted ? Icons.bookmark : Icons.bookmark_border,
                      color: _isWishlisted
                          ? AppColors.primary
                          : AppColors.onSurfaceVariant,
                    ),
                    onPressed: () {
                      setState(() => _isWishlisted = !_isWishlisted);
                      _showFeedbackToast(
                        _isWishlisted
                            ? 'Saved to Wishlist'
                            : 'Removed from Wishlist',
                        Icons.bookmark,
                      );
                    },
                  ),
                  const Padding(
                    padding: EdgeInsets.only(right: AppSpacing.screenMargin),
                    child: CircleAvatar(
                      radius: 16,
                      backgroundColor: AppColors.primary,
                      child: Icon(Icons.person, size: 18, color: Colors.white),
                    ),
                  ),
                ],
              ),

              // Hero Photo Banner
              SliverToBoxAdapter(
                child: _buildHeroPhotoBanner(),
              ),

              // Hotel Title & Ratings
              SliverToBoxAdapter(
                child: _buildHotelMetaSection(),
              ),

              // BharatPerks Loyalty Banner
              SliverToBoxAdapter(
                child: _buildLoyaltyPerksBanner(),
              ),

              // Highlights Horizontal List
              SliverToBoxAdapter(
                child: _buildStayHighlightsSection(),
              ),

              // Amenities Grid
              SliverToBoxAdapter(
                child: _buildAmenitiesSection(),
              ),

              // Policies Card
              SliverToBoxAdapter(
                child: _buildPoliciesSection(),
              ),

              // Guest Ratings & Reviews Breakdown
              SliverToBoxAdapter(
                child: _buildRatingsReviewsSection(),
              ),

              // Bottom padding for sticky bar
              const SliverToBoxAdapter(
                child: SizedBox(height: 120),
              ),
            ],
          ),

          // Sticky Bottom Booking Bar
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: _buildStickyBottomBar(),
          ),
        ],
      ),
    ),
    );
  }

  Widget _buildHeroPhotoBanner() {
    return Container(
      height: 260,
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: AppSpacing.xs),
      color: AppColors.surfaceContainerHigh,
      child: Stack(
        fit: StackFit.expand,
        children: [
          AppNetworkImage(
            imageUrl:
                _hotelData['image'] as String,
            fit: BoxFit.cover,
            category: ImageCategory.heroBanner,
            fallbackIcon: Icons.hotel,
          ),
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.black.withValues(alpha: 0.35),
                  Colors.transparent,
                  Colors.black.withValues(alpha: 0.55),
                ],
              ),
            ),
          ),
          Positioned(
            bottom: AppSpacing.sm,
            left: AppSpacing.screenMargin,
            right: AppSpacing.screenMargin,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.65),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.photo_library_outlined,
                          size: 14, color: Colors.white),
                      SizedBox(width: 4),
                      Text(
                        '1 / 8',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                GestureDetector(
                  onTap: () => _showFeedbackToast(
                    'Opening 18 full-resolution photos...',
                    Icons.collections,
                  ),
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.92),
                      borderRadius: AppRadius.pillBorder,
                    ),
                    child: const Row(
                      children: [
                        Text(
                          'View all 18 photos',
                          style: TextStyle(
                            color: AppColors.textPrimary,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        SizedBox(width: 2),
                        Icon(Icons.chevron_right,
                            size: 16, color: AppColors.textPrimary),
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

  Widget _buildHotelMetaSection() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Badges Row
          Wrap(
            spacing: 8,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.loyaltyContainer,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    SizedBox(width: 4),
                    Text(
                      '4-Star Premium',
                      style: TextStyle(
                        color: AppColors.onLoyaltyContainer,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.primaryFixedDim.withValues(alpha: 0.4),
                  borderRadius: AppRadius.pillBorder,
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.verified, size: 14, color: AppColors.primary),
                    SizedBox(width: 4),
                    Text(
                      'Perks Verified Stay',
                      style: TextStyle(
                        color: AppColors.primary,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),

          // Hotel Title
          Text(
            _hotelData['name'] as String,
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: AppColors.onSurface,
                ),
          ),
          const SizedBox(height: AppSpacing.xxs),

          // Rating & Reviews row
          Wrap(
            spacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      _hotelData['rating'] as String,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(width: 2),
                    const Icon(Icons.star, size: 13, color: Colors.white),
                    const SizedBox(width: 4),
                    const Text(
                      'Very Good',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '(${_hotelData['reviews']})',
                style: const TextStyle(
                  color: AppColors.textMuted,
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const Text('•', style: TextStyle(color: AppColors.outlineVariant)),
              Text(
                _hotelData['rank'] as String,
                style: const TextStyle(
                  color: AppColors.primary,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),

          // Location details
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.location_on, size: 18, color: AppColors.primary),
              const SizedBox(width: 6),
              Expanded(
                child: RichText(
                  text: TextSpan(
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.onSurfaceVariant,
                      height: 1.35,
                    ),
                    children: [
                      TextSpan(
                        text: '${_hotelData['address']}\n',
                      ),
                      const TextSpan(
                        text: '· Verified Prime Location',
                        style: TextStyle(
                          color: AppColors.onSurface,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),

          // Mini Map Card
          Container(
            height: 110,
            width: double.infinity,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerHigh,
              borderRadius: AppRadius.cardBorder,
            ),
            child: Stack(
              fit: StackFit.expand,
              children: [
                const AppNetworkImage(
                  imageUrl:
                      'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80',
                  fit: BoxFit.cover,
                  category: ImageCategory.merchantCard,
                  fallbackIcon: Icons.map_rounded,
                ),
                Container(
                  color: AppColors.primary.withValues(alpha: 0.18),
                ),
                Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.2),
                              blurRadius: 6,
                            ),
                          ],
                        ),
                        child: const Icon(Icons.hotel,
                            color: Colors.white, size: 18),
                      ),
                    ],
                  ),
                ),
                Positioned(
                  bottom: 8,
                  right: 8,
                  child: ElevatedButton.icon(
                    onPressed: () => _showFeedbackToast(
                      'Chakratirtha Rd: 120m to Beach',
                      Icons.map,
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppColors.primary,
                      elevation: 2,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 6),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      shape: RoundedRectangleBorder(
                        borderRadius: AppRadius.pillBorder,
                      ),
                    ),
                    icon: const Icon(Icons.map, size: 14),
                    label: const Text(
                      'View on map',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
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

  Widget _buildLoyaltyPerksBanner() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.sm,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(
          color: AppColors.loyalty.withValues(alpha: 0.3),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(
              color: AppColors.loyalty,
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: Text(
                '🪙',
                style: TextStyle(fontSize: 18),
              ),
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Earn +220 Perks Coins',
                  style: TextStyle(
                    color: AppColors.onLoyaltyContainer,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Redeemable instantly across 120+ partnered Puri and Bhubaneswar seaside cafés, dining & temple tours.',
                  style: TextStyle(
                    color:
                        AppColors.onLoyaltyContainer.withValues(alpha: 0.85),
                    fontSize: 12,
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStayHighlightsSection() {
    final highlights = [
      {'icon': '🏖️', 'label': 'Sea Facing Rooms'},
      {'icon': '🏊', 'label': 'Rooftop Infinity Pool'},
      {'icon': '☕', 'label': 'Free Buffet Breakfast'},
      {'icon': '⚡', 'label': '100% Power Backup'},
      {'icon': '🛎️', 'label': '24/7 Front Desk'},
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.screenMargin,
            AppSpacing.sm,
            AppSpacing.screenMargin,
            AppSpacing.xs,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Stay Highlights',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
              ),
              const Text(
                'GUEST FAVORITES',
                style: TextStyle(
                  color: AppColors.textMuted,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
        ),
        SizedBox(
          height: 44,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin),
            scrollDirection: Axis.horizontal,
            itemCount: highlights.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final item = highlights[index];
              return Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.pillBorder,
                  border: Border.all(color: AppColors.divider),
                ),
                child: Row(
                  children: [
                    Text(item['icon']!, style: const TextStyle(fontSize: 14)),
                    const SizedBox(width: 6),
                    Text(
                      item['label']!,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppColors.onSurface,
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildAmenitiesSection() {
    final amenities = [
      {'icon': Icons.wifi, 'label': 'High-speed Wi-Fi'},
      {'icon': Icons.ac_unit, 'label': 'Air Conditioning'},
      {'icon': Icons.pool, 'label': 'Swimming Pool'},
      {'icon': Icons.restaurant, 'label': 'Multi-cuisine Diner'},
      {'icon': Icons.local_parking, 'label': 'Free Valet Parking'},
      {'icon': Icons.balcony, 'label': 'Sea View Balconies'},
      {'icon': Icons.room_service, 'label': 'Room Service'},
      {'icon': Icons.elevator, 'label': 'Modern Elevator'},
    ];

    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.sm,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Popular Amenities',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.primaryContainer,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: const Text(
                  'Verified',
                  style: TextStyle(
                    color: AppColors.onPrimaryContainer,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: amenities.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisExtent: 38,
              crossAxisSpacing: 10,
              mainAxisSpacing: 8,
            ),
            itemBuilder: (context, index) {
              final a = amenities[index];
              return Row(
                children: [
                  Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLow,
                      borderRadius: AppRadius.smBorder,
                    ),
                    child: Icon(
                      a['icon'] as IconData,
                      size: 18,
                      color: AppColors.primary,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      a['label'] as String,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: AppColors.onSurface,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              );
            },
          ),
          const SizedBox(height: AppSpacing.sm),
          OutlinedButton(
            onPressed: () => _showFeedbackToast(
              'Full 24 amenities catalog loaded',
              Icons.checklist,
            ),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(42),
              side: const BorderSide(color: AppColors.primary),
              shape: RoundedRectangleBorder(
                borderRadius: AppRadius.pillBorder,
              ),
            ),
            child: const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  'Show all 24 amenities',
                  style: TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
                SizedBox(width: 4),
                Icon(Icons.arrow_forward, size: 16, color: AppColors.primary),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPoliciesSection() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.sm,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Hotel Policies',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
              ),
              const Icon(Icons.verified_user_outlined,
                  size: 20, color: AppColors.primary),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          // Check-in & Check-out boxes
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.mdBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.login, color: AppColors.primary, size: 20),
                      SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'CHECK-IN',
                            style: TextStyle(
                              color: AppColors.textMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '12:00 PM',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              color: AppColors.onSurface,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.mdBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.logout, color: AppColors.primary, size: 20),
                      SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'CHECK-OUT',
                            style: TextStyle(
                              color: AppColors.textMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '11:00 AM',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              color: AppColors.onSurface,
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
          // Rules list
          _buildPolicyRow(
            icon: Icons.badge_outlined,
            title: 'Guest Identification',
            desc:
                'Govt. Photo ID required at check-in (Aadhaar, Passport, or Driving License).',
          ),
          const SizedBox(height: 10),
          _buildPolicyRow(
            icon: Icons.favorite_border,
            title: 'Couple Policy',
            desc: 'Couple friendly · Local and outstation IDs welcomed warmly.',
          ),
          const SizedBox(height: 10),
          _buildPolicyRow(
            icon: Icons.child_care,
            title: 'Child Policy',
            desc: 'Children under 6 stay free sharing existing bed with parents.',
          ),
        ],
      ),
    );
  }

  Widget _buildPolicyRow({
    required IconData icon,
    required String title,
    required String desc,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            color: AppColors.primaryContainer,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 16, color: AppColors.onPrimaryContainer),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                desc,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppColors.onSurfaceVariant,
                  height: 1.3,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildRatingsReviewsSection() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.sm,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Guest Ratings',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppColors.onSurface,
                        ),
                  ),
                  const Text(
                    'Based on 940 genuine guest stays',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  RichText(
                    text: const TextSpan(
                      children: [
                        TextSpan(
                          text: '4.3',
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: AppColors.primary,
                          ),
                        ),
                        TextSpan(
                          text: '/5',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Text(
                    'Very Good',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: AppColors.loyalty,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          // Breakdown bars
          _buildRatingBar('Cleanliness', 4.5, 0.90),
          const SizedBox(height: 8),
          _buildRatingBar('Location', 4.7, 0.94),
          const SizedBox(height: 8),
          _buildRatingBar('Staff', 4.4, 0.88),
          const SizedBox(height: 8),
          _buildRatingBar('Value', 4.2, 0.84),
          const SizedBox(height: AppSpacing.sm),

          // Recent review highlight
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Icon(Icons.star, size: 14, color: AppColors.loyalty),
                    Spacer(),
                    Text(
                      '3 days ago',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Text(
                  '“Loved the proximity to the beach and the Odia breakfast spread was amazing! Staff was very courteous.”',
                  style: TextStyle(
                    fontSize: 12,
                    fontStyle: FontStyle.italic,
                    color: AppColors.onSurfaceVariant,
                    height: 1.35,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    const CircleAvatar(
                      radius: 12,
                      backgroundColor: AppColors.primary,
                      child: Text(
                        'R',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    const Text(
                      'Rajesh M.',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppColors.onSurface,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.done,
                              size: 10, color: AppColors.onPrimaryContainer),
                          SizedBox(width: 2),
                          Text(
                            'Verified',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: AppColors.onPrimaryContainer,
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
        ],
      ),
    );
  }

  Widget _buildRatingBar(String title, double score, double fillPercent) {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: AppColors.onSurface,
              ),
            ),
            Text(
              score.toStringAsFixed(1),
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: AppColors.onSurface,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: LinearProgressIndicator(
            value: fillPercent,
            minHeight: 5,
            backgroundColor: AppColors.surfaceContainer,
            valueColor: const AlwaysStoppedAnimation<Color>(AppColors.primary),
          ),
        ),
      ],
    );
  }

  Widget _buildStickyBottomBar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        12,
        AppSpacing.screenMargin,
        16,
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Row(
          children: [
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        const Text(
                          'From ',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                        Text(
                          '₹${_hotelData['price']}',
                          style: AppTypography.currencyLarge(
                            color: AppColors.primary,
                          ),
                        ),
                        const Text(
                          '/night',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Text(
                    '₹5,598 total incl. taxes (2 nights)',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            ElevatedButton(
              onPressed: () {
                context.push('/hotel/room-select/${widget.hotelId}');
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: AppRadius.pillBorder,
                ),
                elevation: 3,
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Select room',
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  SizedBox(width: 6),
                  Icon(Icons.arrow_forward, size: 18),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
