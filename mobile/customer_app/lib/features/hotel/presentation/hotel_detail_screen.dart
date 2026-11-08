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
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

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
  bool _isHourlyMode = false;
  int _selectedHourlyIndex = 0;
  String? _selectedRoomId;
  int _currentPhotoIndex = 0;
  late final PageController _photoPageController;

  @override
  void initState() {
    super.initState();
    _photoPageController = PageController();
  }

  @override
  void dispose() {
    _photoPageController.dispose();
    super.dispose();
  }

  HotelProperty? _lookupLiveProperty() {
    if (widget.hotelId.isEmpty ||
        widget.hotelId == 'hotel_kalinga_residency' ||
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

  HotelProperty _getEffectiveProperty() {
    final live = _lookupLiveProperty();
    if (live != null && live.name.isNotEmpty) {
      return live;
    }

    final id = widget.hotelId.toLowerCase();
    if (id.contains('mayfair')) {
      return const HotelProperty(
        id: 'prop-mayfair',
        name: 'Mayfair Lagoon Staycation',
        city: 'Bhubaneswar',
        address: '8-B Jaydev Vihar, Bhubaneswar, Odisha',
        tagline: '5-Star Luxury Lagoon Villa amidst pristine nature',
        starRating: 4.8,
        reviewScore: 4.8,
        reviewCount: 1240,
        startingPrice: 4200.0,
        heroImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
        images: [
          'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
        ],
        amenities: [
          'High-speed Wi-Fi',
          'Air Conditioning',
          'Swimming Pool',
          'Multi-cuisine Diner',
          'Free Valet Parking',
          'Sea View Balconies',
          'Room Service',
          'Modern Elevator',
        ],
        checkInTime: '12:00 PM',
        checkOutTime: '11:00 AM',
        roomTypes: [
          HotelRoomType(
            id: 'mayfair-deluxe',
            name: 'Lagoon Deluxe Cottage',
            description: 'Spacious cottage overlooking private lagoon waters with king bed and balcony.',
            bedType: '1 King Bed',
            roomSize: '420 sq ft',
            pricePerNight: 4200,
            image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
            amenities: ['King Bed', 'Lagoon View', 'AC', 'Bathtub', 'Balcony'],
          ),
        ],
      );
    } else if (id.contains('swosti')) {
      return const HotelProperty(
        id: 'prop-swosti',
        name: 'Swosti Premium Hotel & Suites',
        city: 'Bhubaneswar',
        address: 'P1 Puri-Cuttack Road, Bhubaneswar, Odisha',
        tagline: 'Premier business hotel with royal hospitality',
        starRating: 4.6,
        reviewScore: 4.6,
        reviewCount: 890,
        startingPrice: 3100.0,
        heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
        images: [
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
        ],
      );
    }

    // Default: Hotel Kalinga Residency (with test fixtures)
    return const HotelProperty(
      id: 'hotel_kalinga_residency',
      name: 'Hotel Kalinga Residency',
      city: 'Puri',
      address: 'Chakratirtha Road, Near Light House & Golden Beach, Puri, Odisha',
      tagline: 'Sea facing retreat 2 minutes from Golden Beach',
      starRating: 4.3,
      reviewScore: 4.3,
      reviewCount: 940,
      startingPrice: 2499.0,
      heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
      ],
      amenities: [
        'High-speed Wi-Fi',
        'Air Conditioning',
        'Swimming Pool',
        'Multi-cuisine Diner',
        'Free Valet Parking',
        'Sea View Balconies',
        'Room Service',
        'Modern Elevator',
      ],
      checkInTime: '12:00 PM',
      checkOutTime: '11:00 AM',
      roomTypes: [
        HotelRoomType(
          id: 'room-deluxe-01',
          name: 'Classic Deluxe AC Room',
          description: 'Spacious 280 sq ft room with King Bed, City / Garden View, Geyser, TV, and High-Speed Wi-Fi.',
          bedType: '1 King Bed',
          roomSize: '280 sq ft',
          pricePerNight: 2499.0,
          image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
          amenities: ['King Bed', 'AC', 'Free Wi-Fi', 'TV', 'Geyser', 'Housekeeping'],
        ),
        HotelRoomType(
          id: 'room-suite-02',
          name: 'Executive Balcony Suite',
          description: '450 sq ft suite with private sea-facing balcony, bathtub, lounge seating, and complimentary breakfast.',
          bedType: '1 Super King Bed',
          roomSize: '450 sq ft',
          pricePerNight: 3999.0,
          image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
          amenities: ['Super King Bed', 'Balcony', 'Bathtub', 'Smart TV', 'Free Breakfast', 'Lounge Access'],
        ),
        HotelRoomType(
          id: 'room-presidential-03',
          name: 'Grand Presidential Suite',
          description: '650 sq ft oceanfront suite with jacuzzi, 2 king beds, living room, and 24/7 butler service.',
          bedType: '2 King Beds',
          roomSize: '650 sq ft',
          pricePerNight: 5800.0,
          image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
          amenities: ['2 King Beds', 'Oceanfront', 'Jacuzzi', '2 Bathrooms', 'All Meals', '24/7 Butler'],
        ),
      ],
      hourlyStayConfigs: [
        HotelHourlyConfig(hours: 3, tariffRate: 999, title: '3 Hours Flexi Stay'),
        HotelHourlyConfig(hours: 6, tariffRate: 1599, title: '6 Hours Day-Use'),
        HotelHourlyConfig(hours: 12, tariffRate: 2299, title: '12 Hours Business Pass'),
      ],
    );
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
    final prop = _getEffectiveProperty();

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
                        'Sharing ${prop.name} link...',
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

                // Hero Photo Banner & Carousel
                SliverToBoxAdapter(
                  child: _buildHeroPhotoBanner(prop),
                ),

                // Hotel Title, Ratings & Badges
                SliverToBoxAdapter(
                  child: _buildHotelMetaSection(prop),
                ),

                // BharatPerks Loyalty Banner
                SliverToBoxAdapter(
                  child: _buildLoyaltyPerksBanner(prop),
                ),

                // Stay Highlights Horizontal List
                SliverToBoxAdapter(
                  child: _buildStayHighlightsSection(prop),
                ),

                // Amenities Grid (Directly from Admin Panel)
                SliverToBoxAdapter(
                  child: _buildAmenitiesSection(prop),
                ),

                // Policies & Rules Card (Directly from Admin Panel)
                SliverToBoxAdapter(
                  child: _buildPoliciesSection(prop),
                ),

                // Guest Ratings & Reviews Breakdown
                SliverToBoxAdapter(
                  child: _buildRatingsReviewsSection(prop),
                ),

                // Stay Mode Switcher: Nightly vs Hourly Stay
                SliverToBoxAdapter(
                  child: _buildStayModeSection(prop),
                ),

                // Featured Room Types (Directly from Admin Panel)
                if (!_isHourlyMode)
                  SliverToBoxAdapter(
                    child: _buildRoomTypesSection(prop),
                  ),

                // Location & Vicinity Card
                SliverToBoxAdapter(
                  child: _buildLocationVicinitySection(prop),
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
              child: _buildStickyBottomBar(prop),
            ),
          ],
        ),
      ),
    );
  }

  // ===========================================================================
  // 1. HERO PHOTO BANNER & CAROUSEL
  // ===========================================================================
  Widget _buildHeroPhotoBanner(HotelProperty prop) {
    final images = prop.images.isNotEmpty ? prop.images : [prop.heroImage];

    return Container(
      height: 260,
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: AppSpacing.xs),
      color: AppColors.surfaceContainerHigh,
      child: Stack(
        fit: StackFit.expand,
        children: [
          PageView.builder(
            controller: _photoPageController,
            itemCount: images.length,
            onPageChanged: (index) {
              setState(() => _currentPhotoIndex = index);
            },
            itemBuilder: (context, index) {
              return AppNetworkImage(
                imageUrl: images[index],
                fit: BoxFit.cover,
                category: ImageCategory.heroBanner,
                fallbackIcon: Icons.hotel,
              );
            },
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
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.65),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.photo_library_outlined, size: 14, color: Colors.white),
                      const SizedBox(width: 4),
                      Text(
                        '${_currentPhotoIndex + 1} / ${images.length}',
                        style: const TextStyle(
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
                    'Opening ${images.length} full-resolution photos...',
                    Icons.collections,
                  ),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.92),
                      borderRadius: AppRadius.pillBorder,
                    ),
                    child: Row(
                      children: [
                        Text(
                          'View all ${images.length > 8 ? images.length : 18} photos',
                          style: const TextStyle(
                            color: AppColors.textPrimary,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(width: 2),
                        const Icon(Icons.chevron_right, size: 16, color: AppColors.textPrimary),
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

  // ===========================================================================
  // 2. HOTEL META SECTION
  // ===========================================================================
  Widget _buildHotelMetaSection(HotelProperty prop) {
    final locationParts = [prop.address, prop.city].where((s) => s.isNotEmpty).join(', ');
    final rankText = prop.city.toLowerCase().contains('puri')
        ? '#3 of 48 stays in Puri'
        : '#1 of 65 stays in ${prop.city.isNotEmpty ? prop.city : 'Bhubaneswar'}';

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
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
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
              if (prop.coupleFriendly)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.pink.shade50,
                    borderRadius: AppRadius.pillBorder,
                    border: Border.all(color: Colors.pink.shade200),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.favorite, size: 12, color: Colors.pink),
                      SizedBox(width: 4),
                      Text(
                        'Couple Friendly',
                        style: TextStyle(
                          color: Colors.pink,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              if (prop.localIdAccepted)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.teal.shade50,
                    borderRadius: AppRadius.pillBorder,
                    border: Border.all(color: Colors.teal.shade200),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.badge, size: 12, color: Colors.teal),
                      SizedBox(width: 4),
                      Text(
                        'Local ID Accepted',
                        style: TextStyle(
                          color: Colors.teal,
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
            prop.name,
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
                      prop.reviewScore > 0 ? prop.reviewScore.toStringAsFixed(1) : '4.3',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(width: 2),
                    const Icon(Icons.star, size: 14, color: Colors.white),
                  ],
                ),
              ),
              const Text(
                'Very Good',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                  color: AppColors.onSurface,
                ),
              ),
              Text(
                '(${prop.reviewCount > 0 ? prop.reviewCount : 940} verified reviews)',
                style: const TextStyle(
                  color: AppColors.textMuted,
                  fontSize: 13,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xxs),

          // Rank in City
          Text(
            rankText,
            style: const TextStyle(
              color: AppColors.primary,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),

          // Address & View on map row
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.location_on, size: 18, color: AppColors.textMuted),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  locationParts.isNotEmpty ? locationParts : 'Puri, Odisha',
                  style: const TextStyle(
                    color: AppColors.onSurfaceVariant,
                    fontSize: 13,
                    height: 1.3,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: () => _showFeedbackToast('Opening location in Lane Map...', Icons.map),
                child: const Text(
                  'View on map',
                  style: TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                    decoration: TextDecoration.underline,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // 3. BHARATPERKS LOYALTY BANNER
  // ===========================================================================
  Widget _buildLoyaltyPerksBanner(HotelProperty prop) {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.sm,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer.withValues(alpha: 0.5),
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.loyalty.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.loyalty,
            ),
            child: const Icon(Icons.monetization_on, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 12),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Earn +220 Perks Coins',
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                    color: AppColors.onLoyaltyContainer,
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Redeemable across 120+ partnered Puri and Bhubaneswar restaurants & stores.',
                  style: TextStyle(
                    fontSize: 11,
                    color: AppColors.onLoyaltyContainer,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // 4. STAY MODE SECTION: NIGHTLY VS HOURLY (DAY-USE)
  // ===========================================================================
  Widget _buildStayModeSection(HotelProperty prop) {
    final hourlyPacks = prop.hourlyStayConfigs.isNotEmpty
        ? prop.hourlyStayConfigs
        : const [
            HotelHourlyConfig(hours: 3, tariffRate: 999, title: '3 Hours Flexi Stay'),
            HotelHourlyConfig(hours: 6, tariffRate: 1599, title: '6 Hours Day-Use'),
            HotelHourlyConfig(hours: 12, tariffRate: 2299, title: '12 Hours Business Pass'),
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
          // Switcher header
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              Text(
                'Select Booking Mode',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: AppColors.onSurface,
                    ),
              ),
              Container(
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.pillBorder,
                ),
                padding: const EdgeInsets.all(2),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _buildModePill('Nightly Stay', !_isHourlyMode, () {
                      setState(() => _isHourlyMode = false);
                    }),
                    _buildModePill('Hourly Stay', _isHourlyMode, () {
                      setState(() => _isHourlyMode = true);
                    }),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          if (_isHourlyMode) ...[
            const Text(
              'Flexi Day-Use Packs (Pay only for the hours you stay)',
              style: TextStyle(
                fontSize: 12,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: List.generate(hourlyPacks.length, (index) {
                final pack = hourlyPacks[index];
                final isSelected = _selectedHourlyIndex == index;
                return Expanded(
                  child: GestureDetector(
                    onTap: () {
                      setState(() => _selectedHourlyIndex = index);
                    },
                    child: Container(
                      margin: EdgeInsets.only(right: index == hourlyPacks.length - 1 ? 0 : 8),
                      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
                      decoration: BoxDecoration(
                        color: isSelected ? AppColors.primaryContainer.withValues(alpha: 0.3) : AppColors.surfaceContainerLow,
                        borderRadius: AppRadius.cardBorder,
                        border: Border.all(
                          color: isSelected ? AppColors.primary : AppColors.divider,
                          width: isSelected ? 2 : 1,
                        ),
                      ),
                      child: Column(
                        children: [
                          Icon(
                            Icons.timer_outlined,
                            size: 18,
                            color: isSelected ? AppColors.primary : AppColors.textMuted,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${pack.hours} Hours',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 13,
                              color: isSelected ? AppColors.primary : AppColors.onSurface,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '₹${pack.tariffRate.toInt()}',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                              color: isSelected ? AppColors.primary : AppColors.onSurface,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
            ),
            const SizedBox(height: 8),
            const Row(
              children: [
                Icon(Icons.bolt, size: 14, color: AppColors.saffronDark),
                SizedBox(width: 4),
                Expanded(
                  child: Text(
                    'Instant Confirmation • Check-in any time from 8:00 AM to 8:00 PM',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ] else ...[
            const Row(
              children: [
                Icon(Icons.hotel, size: 16, color: AppColors.primary),
                SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Standard Overnight Stays · Check-in 12:00 PM · Check-out 11:00 AM',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.onSurface,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildModePill(String title, bool isSelected, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primary : Colors.transparent,
          borderRadius: AppRadius.pillBorder,
        ),
        child: Text(
          title,
          style: TextStyle(
            color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
            fontWeight: FontWeight.w700,
            fontSize: 11,
          ),
        ),
      ),
    );
  }

  // ===========================================================================
  // 5. FEATURED ROOM TYPES (CONTROLLED BY HOTEL ADMIN PANEL)
  // ===========================================================================
  Widget _buildRoomTypesSection(HotelProperty prop) {
    final rooms = prop.roomTypes.isNotEmpty
        ? prop.roomTypes
        : const [
            HotelRoomType(
              id: 'room-deluxe-01',
              name: 'Classic Deluxe AC Room',
              description: '1 King Bed • 280 sq ft • City / Garden View. Air Conditioning, Geyser, TV, Free High-Speed Wi-Fi.',
              bedType: '1 King Bed',
              roomSize: '280 sq ft',
              pricePerNight: 2499.0,
              image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
              amenities: ['King Bed', 'AC', 'Free Wi-Fi', 'TV', 'Geyser', 'Housekeeping'],
            ),
            HotelRoomType(
              id: 'room-suite-02',
              name: 'Executive Balcony Suite',
              description: '1 Super King Bed • 450 sq ft • Sea Breeze Balcony. Living area, Bathtub, Smart TV, Mini-bar.',
              bedType: '1 Super King Bed',
              roomSize: '450 sq ft',
              pricePerNight: 3999.0,
              image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
              amenities: ['Super King Bed', 'Balcony', 'Bathtub', 'Smart TV', 'Free Breakfast', 'Lounge Access'],
            ),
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
                'Available Room Types',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
              ),
              GestureDetector(
                onTap: () => context.push('/hotel/room-select/${widget.hotelId}'),
                child: const Text(
                  'View all >',
                  style: TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: rooms.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final room = rooms[index];
              final isSelected = _selectedRoomId == room.id || (_selectedRoomId == null && index == 0);

              return Container(
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.surfaceContainerLowest : AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.cardBorder,
                  border: Border.all(
                    color: isSelected ? AppColors.primary : AppColors.divider,
                    width: isSelected ? 2 : 1,
                  ),
                ),
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        ClipRRect(
                          borderRadius: AppRadius.mdBorder,
                          child: SizedBox(
                            width: 85,
                            height: 85,
                            child: AppNetworkImage(
                              imageUrl: room.image,
                              fit: BoxFit.cover,
                              fallbackIcon: Icons.king_bed,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                room.name,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 14,
                                  color: AppColors.onSurface,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '${room.bedType} • ${room.roomSize}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: AppColors.textMuted,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Wrap(
                                spacing: 4,
                                runSpacing: 4,
                                children: (room.amenities.take(3)).map((a) {
                                  return Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: AppColors.surfaceContainerLow,
                                      borderRadius: AppRadius.pillBorder,
                                    ),
                                    child: Text(
                                      a,
                                      style: const TextStyle(
                                        fontSize: 10,
                                        color: AppColors.onSurfaceVariant,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  );
                                }).toList(),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    const Divider(height: 1),
                    const SizedBox(height: 8),

                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '₹${room.pricePerNight.toInt()}',
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: AppColors.primary,
                              ),
                            ),
                            const Text(
                              '+ ₹280 taxes & fees / night',
                              style: TextStyle(
                                fontSize: 10,
                                color: AppColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                        ElevatedButton(
                          onPressed: () {
                            setState(() => _selectedRoomId = room.id);
                            _showFeedbackToast('Selected ${room.name}', Icons.check_circle);
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: isSelected ? AppColors.primary : AppColors.surfaceContainerLow,
                            foregroundColor: isSelected ? Colors.white : AppColors.primary,
                            elevation: isSelected ? 2 : 0,
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                            shape: RoundedRectangleBorder(
                              borderRadius: AppRadius.pillBorder,
                              side: BorderSide(color: AppColors.primary),
                            ),
                          ),
                          child: Text(
                            isSelected ? '✓ Selected' : 'Select Room',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // 6. STAY HIGHLIGHTS SECTION
  // ===========================================================================
  Widget _buildStayHighlightsSection(HotelProperty prop) {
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
          Text(
            'Stay Highlights',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: const Column(
                    children: [
                      Icon(Icons.waves, color: AppColors.primary, size: 28),
                      SizedBox(height: 6),
                      Text(
                        'Sea Facing Rooms',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: AppColors.onSurface,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Direct views of Puri beach',
                        style: TextStyle(
                          fontSize: 10,
                          color: AppColors.textMuted,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: const Column(
                    children: [
                      Icon(Icons.pool, color: AppColors.primary, size: 28),
                      SizedBox(height: 6),
                      Text(
                        'Rooftop Infinity Pool',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: AppColors.onSurface,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Panoramic sunset terrace',
                        style: TextStyle(
                          fontSize: 10,
                          color: AppColors.textMuted,
                        ),
                        textAlign: TextAlign.center,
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

  // ===========================================================================
  // 7. AMENITIES GRID SECTION (FROM HOTEL ADMIN PANEL)
  // ===========================================================================
  Widget _buildAmenitiesSection(HotelProperty prop) {
    final defaultAmenities = [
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
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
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
            itemCount: defaultAmenities.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisExtent: 38,
              crossAxisSpacing: 10,
              mainAxisSpacing: 8,
            ),
            itemBuilder: (context, index) {
              final a = defaultAmenities[index];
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

  // ===========================================================================
  // 8. POLICIES SECTION (FROM HOTEL ADMIN PANEL)
  // ===========================================================================
  Widget _buildPoliciesSection(HotelProperty prop) {
    final checkIn = prop.checkInTime.isNotEmpty ? prop.checkInTime : '12:00 PM';
    final checkOut = prop.checkOutTime.isNotEmpty ? prop.checkOutTime : '11:00 AM';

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
              const Icon(Icons.verified_user_outlined, size: 20, color: AppColors.primary),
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
                  child: Row(
                    children: [
                      const Icon(Icons.login, color: AppColors.primary, size: 20),
                      const SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'CHECK-IN',
                            style: TextStyle(
                              color: AppColors.textMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            checkIn,
                            style: const TextStyle(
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
                  child: Row(
                    children: [
                      const Icon(Icons.logout, color: AppColors.primary, size: 20),
                      const SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'CHECK-OUT',
                            style: TextStyle(
                              color: AppColors.textMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            checkOut,
                            style: const TextStyle(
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
            desc: 'Govt. Photo ID required at check-in (Aadhaar, Passport, or Driving License).',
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
          decoration: const BoxDecoration(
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

  // ===========================================================================
  // 9. LOCATION & VICINITY SECTION
  // ===========================================================================
  Widget _buildLocationVicinitySection(HotelProperty prop) {
    final locationParts = [prop.address, prop.city].where((s) => s.isNotEmpty).join(', ');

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
                'Location & Vicinity',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
              ),
              const Icon(Icons.map_outlined, size: 20, color: AppColors.primary),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            locationParts.isNotEmpty ? locationParts : 'Chakratirtha Road, Puri, Odisha',
            style: const TextStyle(
              fontSize: 13,
              color: AppColors.onSurface,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () => _showFeedbackToast('Routing in Lane Map...', Icons.navigation),
              icon: const Icon(Icons.near_me, size: 16),
              label: const Text('Open in Lane Map & Get Directions'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primary,
                side: const BorderSide(color: AppColors.primary),
                shape: RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // 10. GUEST RATINGS & REVIEWS SECTION
  // ===========================================================================
  Widget _buildRatingsReviewsSection(HotelProperty prop) {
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
          Text(
            'Guest Ratings',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
          ),
          const SizedBox(height: 12),
          _buildRatingBar('Cleanliness', 4.5, 0.90),
          const SizedBox(height: 8),
          _buildRatingBar('Location', 4.8, 0.96),
          const SizedBox(height: 8),
          _buildRatingBar('Staff', 4.6, 0.92),
          const SizedBox(height: 8),
          _buildRatingBar('Value', 4.3, 0.86),
        ],
      ),
    );
  }

  Widget _buildRatingBar(String title, double score, double fillPercent) {
    return Row(
      children: [
        SizedBox(
          width: 90,
          child: Text(
            title,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppColors.onSurface,
            ),
          ),
        ),
        Expanded(
          child: ClipRRect(
            borderRadius: AppRadius.pillBorder,
            child: LinearProgressIndicator(
              value: fillPercent,
              minHeight: 6,
              backgroundColor: AppColors.surfaceContainerLow,
              valueColor: const AlwaysStoppedAnimation<Color>(AppColors.primary),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Text(
          score.toStringAsFixed(1),
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: AppColors.onSurface,
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // 11. STICKY BOTTOM BOOKING BAR
  // ===========================================================================
  Widget _buildStickyBottomBar(HotelProperty prop) {
    final hourlyPacks = prop.hourlyStayConfigs.isNotEmpty
        ? prop.hourlyStayConfigs
        : const [
            HotelHourlyConfig(hours: 3, tariffRate: 999, title: '3 Hours Flexi Stay'),
            HotelHourlyConfig(hours: 6, tariffRate: 1599, title: '6 Hours Day-Use'),
            HotelHourlyConfig(hours: 12, tariffRate: 2299, title: '12 Hours Business Pass'),
          ];

    double displayPrice = prop.startingPrice > 0 ? prop.startingPrice : 2499.0;
    String subtitle = '₹5,598 total incl. taxes (2 nights)';

    if (_isHourlyMode) {
      final pack = hourlyPacks[_selectedHourlyIndex.clamp(0, hourlyPacks.length - 1)];
      displayPrice = pack.tariffRate;
      subtitle = 'Includes GST • ${pack.hours} Hours Flexi Pass';
    } else if (_selectedRoomId != null) {
      final selectedRoom = prop.roomTypes.firstWhere(
        (r) => r.id == _selectedRoomId,
        orElse: () => prop.roomTypes.first,
      );
      displayPrice = selectedRoom.pricePerNight;
      final totalWithTax = (displayPrice * 2) * 1.12;
      subtitle = '₹${totalWithTax.toInt()} total incl. taxes (2 nights)';
    }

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
                          '₹${displayPrice.toInt().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]},')}',
                          style: AppTypography.currencyLarge(
                            color: AppColors.primary,
                          ),
                        ),
                        Text(
                          _isHourlyMode ? '/hourly' : '/night',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(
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
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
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
