import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/explore/data/sample_explore_data.dart';
import 'package:scanloyal_customer/features/explore/domain/explore_models.dart';

final class ExploreMapScreen extends StatefulWidget {
  const ExploreMapScreen({super.key});

  @override
  State<ExploreMapScreen> createState() => _ExploreMapScreenState();
}

final class _ExploreMapScreenState extends State<ExploreMapScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;
  late final ScrollController _carouselController;
  final TextEditingController _searchController =
      TextEditingController(text: 'Saheed Nagar, Bhubaneswar');

  String _selectedCategory = 'All';
  int _selectedMerchantIndex = 0;
  bool _satelliteMode = false;

  final List<String> _filterCategories = [
    'All',
    'Offers only',
    'Cafés',
    'My Stamp Cards',
    'Grocery & Marts',
  ];

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat();
    _carouselController = ScrollController();
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _carouselController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _selectMerchant(int index) {
    setState(() => _selectedMerchantIndex = index);
    if (_carouselController.hasClients) {
      _carouselController.animateTo(
        index * 320.0,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeInOut,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final merchants = SampleExploreData.merchants;

    return AppScaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          // 1. Vector Map Canvas Background
          Positioned.fill(
            child: InteractiveViewer(
              minScale: 0.8,
              maxScale: 2.5,
              child: Stack(
                children: [
                  CustomPaint(
                    size: Size.infinite,
                    painter: _VectorMapPainter(satellite: _satelliteMode),
                  ),

                  // GPS User Location Pulsing Dot
                  Positioned(
                    left: 130,
                    top: 310,
                    child: AnimatedBuilder(
                      animation: _pulseController,
                      builder: (context, child) {
                        return Stack(
                          alignment: Alignment.center,
                          children: [
                            Container(
                              width: 36 + (_pulseController.value * 24),
                              height: 36 + (_pulseController.value * 24),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: AppColors.primary.withValues(
                                  alpha: 0.25 * (1 - _pulseController.value),
                                ),
                              ),
                            ),
                            Container(
                              width: 26,
                              height: 26,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: Colors.white,
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.15),
                                    blurRadius: 6,
                                  ),
                                ],
                              ),
                              child: Center(
                                child: Container(
                                  width: 14,
                                  height: 14,
                                  decoration: const BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: AppColors.primary,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ),

                  // Interactive Map Pins
                  ...List.generate(merchants.length, (index) {
                    final merchant = merchants[index];
                    final isSelected = _selectedMerchantIndex == index;
                    final size = MediaQuery.sizeOf(context);
                    final posX = merchant.mapX * size.width;
                    final posY = merchant.mapY * size.height;

                    return Positioned(
                      left: posX - 60,
                      top: posY - 50,
                      child: GestureDetector(
                        onTap: () => _selectMerchant(index),
                        child: _buildMapPin(merchant, isSelected),
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),

          // 2. Fixed Top App Bar
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: _buildHeader(context),
          ),

          // 3. Floating Search & Filter Chips Bar
          Positioned(
            top: MediaQuery.of(context).padding.top + 64,
            left: AppSpacing.screenMargin,
            right: AppSpacing.screenMargin,
            child: _buildFloatingControls(context),
          ),

          // 4. Floating Map Tool Buttons (Recenter & Layers)
          Positioned(
            right: AppSpacing.screenMargin,
            bottom: 270,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                FloatingActionButton.small(
                  heroTag: 'map_layer_toggle',
                  backgroundColor: AppColors.surfaceContainerLowest,
                  foregroundColor: _satelliteMode
                      ? AppColors.primary
                      : AppColors.onSurfaceVariant,
                  elevation: 3,
                  onPressed: () {
                    setState(() => _satelliteMode = !_satelliteMode);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          _satelliteMode
                              ? 'Switched to Terrain Satellite view'
                              : 'Switched to Standard Vector map',
                        ),
                        duration: const Duration(seconds: 1),
                      ),
                    );
                  },
                  child: const Icon(Icons.layers_rounded, size: 20),
                ),
                const SizedBox(height: 8),
                InkWell(
                  onTap: () {
                    _selectMerchant(0);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Recentered to Saheed Nagar, Bhubaneswar'),
                        duration: Duration(seconds: 1),
                      ),
                    );
                  },
                  borderRadius: AppRadius.fullBorder,
                  child: Container(
                    height: 40,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLowest,
                      borderRadius: AppRadius.fullBorder,
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.16),
                          blurRadius: 10,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.my_location_rounded,
                          size: 18,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          'Recentre',
                          style: AppTypography.labelMedium.copyWith(
                            color: AppColors.primary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // 5. Bottom Horizontal Merchant Carousel
          Positioned(
            left: 0,
            right: 0,
            bottom: AppSpacing.sm,
            child: SizedBox(
              height: 250,
              child: ListView.separated(
                controller: _carouselController,
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin,
                ),
                itemCount: merchants.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(width: AppSpacing.sm),
                itemBuilder: (context, index) {
                  final merchant = merchants[index];
                  final isSelected = index == _selectedMerchantIndex;
                  return _buildMerchantCard(
                    context,
                    merchant: merchant,
                    isSelected: isSelected,
                    onTap: () => _selectMerchant(index),
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;
    return Container(
      padding: EdgeInsets.only(
        top: topPadding + 4,
        bottom: 8,
        left: AppSpacing.screenMargin,
        right: AppSpacing.screenMargin,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface.withValues(alpha: 0.92),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primaryContainer.withValues(alpha: 0.5),
            ),
            child: const Icon(
              Icons.location_on_rounded,
              color: AppColors.primary,
              size: 22,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'SAHEED NAGAR, BHUBANESWAR',
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    letterSpacing: 0.6,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  'Explore Map',
                  style: AppTypography.headlineSmall.copyWith(
                    color: AppColors.onSurface,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.search_rounded),
            color: AppColors.onSurfaceVariant,
            onPressed: () => context.push('/explore'),
          ),
          Container(
            width: 34,
            height: 34,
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
        ],
      ),
    );
  }

  Widget _buildFloatingControls(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        // Search Pill + List Toggle Button
        Row(
          children: [
            Expanded(
              child: Container(
                height: 48,
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.sm,
                ),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest.withValues(
                    alpha: 0.96,
                  ),
                  borderRadius: AppRadius.fullBorder,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.08),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.search_rounded,
                      color: AppColors.primary,
                      size: 20,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: _searchController,
                        style: AppTypography.bodyMedium,
                        decoration: InputDecoration(
                          hintText: 'Search places, perks, areas...',
                          hintStyle: AppTypography.bodyMedium.copyWith(
                            color: AppColors.outline,
                          ),
                          border: InputBorder.none,
                          isDense: true,
                          contentPadding: EdgeInsets.zero,
                        ),
                      ),
                    ),
                    const Icon(
                      Icons.mic_none_rounded,
                      color: AppColors.outline,
                      size: 20,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 10),
            InkWell(
              onTap: () => context.push('/explore'),
              borderRadius: AppRadius.fullBorder,
              child: Container(
                height: 48,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest.withValues(
                    alpha: 0.96,
                  ),
                  borderRadius: AppRadius.fullBorder,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.08),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.format_list_bulleted_rounded,
                      size: 20,
                      color: AppColors.primary,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      'List',
                      style: AppTypography.labelLarge.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Horizontal Category Filter Pills
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: _filterCategories.map((cat) {
              final isSelected = _selectedCategory == cat;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: InkWell(
                  onTap: () => setState(() => _selectedCategory = cat),
                  borderRadius: AppRadius.fullBorder,
                  child: Container(
                    height: 34,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: isSelected
                          ? AppColors.primary
                          : AppColors.surfaceContainerLowest.withValues(
                              alpha: 0.94,
                            ),
                      borderRadius: AppRadius.fullBorder,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 4,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (cat == 'All') ...[
                          Icon(
                            Icons.tune_rounded,
                            size: 15,
                            color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
                          ),
                          const SizedBox(width: 4),
                        ] else if (cat == 'Offers only') ...[
                          const Icon(
                            Icons.local_offer_rounded,
                            size: 15,
                            color: AppColors.offer,
                          ),
                          const SizedBox(width: 4),
                        ] else if (cat == 'Cafés') ...[
                          Icon(
                            Icons.coffee_rounded,
                            size: 15,
                            color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
                          ),
                          const SizedBox(width: 4),
                        ] else if (cat == 'My Stamp Cards') ...[
                          const Icon(
                            Icons.stars_rounded,
                            size: 15,
                            color: AppColors.loyalty,
                          ),
                          const SizedBox(width: 4),
                        ],
                        Text(
                          cat,
                          style: AppTypography.labelMedium.copyWith(
                            color: isSelected
                                ? Colors.white
                                : (cat == 'Offers only'
                                    ? AppColors.offer
                                    : (cat == 'My Stamp Cards'
                                        ? AppColors.loyalty
                                        : AppColors.onSurfaceVariant)),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (cat == 'Offers only') ...[
                          const SizedBox(width: 4),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.offerContainer,
                              borderRadius: AppRadius.fullBorder,
                            ),
                            child: Text(
                              '14',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onOfferContainer,
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }

  Widget _buildMapPin(ExploreMerchant merchant, bool isSelected) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Floating Offer/Name Tag
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
          decoration: BoxDecoration(
            color: isSelected
                ? AppColors.offer
                : AppColors.surfaceContainerLowest,
            borderRadius: AppRadius.fullBorder,
            boxShadow: [
              BoxShadow(
                color: isSelected
                    ? AppColors.offer.withValues(alpha: 0.35)
                    : Colors.black.withValues(alpha: 0.12),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isSelected)
                const Icon(
                  Icons.local_fire_department_rounded,
                  size: 13,
                  color: Colors.white,
                )
              else
                Container(
                  width: 6,
                  height: 6,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: merchant.pinColor,
                  ),
                ),
              const SizedBox(width: 4),
              Text(
                '${merchant.name.split(" ").first} · ${merchant.offerBadge}',
                style: AppTypography.labelSmall.copyWith(
                  color: isSelected ? Colors.white : AppColors.onSurface,
                  fontWeight: FontWeight.bold,
                  fontSize: 11,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 3),

        // Pin Head with Ripple
        Stack(
          alignment: Alignment.center,
          children: [
            if (isSelected)
              AnimatedBuilder(
                animation: _pulseController,
                builder: (context, child) {
                  return Container(
                    width: 44 + (_pulseController.value * 12),
                    height: 44 + (_pulseController.value * 12),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: merchant.pinColor.withValues(
                        alpha: 0.25 * (1 - _pulseController.value),
                      ),
                    ),
                  );
                },
              ),
            Container(
              width: isSelected ? 42 : 34,
              height: isSelected ? 42 : 34,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: merchant.pinColor,
                boxShadow: [
                  BoxShadow(
                    color: merchant.pinColor.withValues(alpha: 0.4),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Icon(
                merchant.icon,
                color: Colors.white,
                size: isSelected ? 22 : 18,
              ),
            ),
          ],
        ),

        // Pin Arrow Pointer
        CustomPaint(
          size: const Size(12, 6),
          painter: _PinTrianglePainter(color: merchant.pinColor),
        ),
      ],
    );
  }

  Widget _buildMerchantCard(
    BuildContext context, {
    required ExploreMerchant merchant,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 320,
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLowest,
          borderRadius: AppRadius.cardBorder,
          border: isSelected
              ? Border.all(color: AppColors.primary, width: 2)
              : null,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isSelected ? 0.14 : 0.08),
              blurRadius: isSelected ? 20 : 12,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            // Top Row: Info + Image + Rating
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: AppRadius.mdBorder,
                  child: Stack(
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        color: AppColors.surfaceContainerHigh,
                        child: Icon(
                          merchant.icon,
                          size: 32,
                          color: AppColors.outline,
                        ),
                      ),
                      Positioned(
                        bottom: 0,
                        left: 0,
                        right: 0,
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 2),
                          color: Colors.black.withValues(alpha: 0.65),
                          child: Text(
                            'Open Now',
                            textAlign: TextAlign.center,
                            style: AppTypography.labelSmall.copyWith(
                              color: Colors.white,
                              fontSize: 9,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              merchant.name,
                              style: AppTypography.titleMedium.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceContainerLow,
                              borderRadius: AppRadius.smBorder,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.star_rounded,
                                  size: 13,
                                  color: AppColors.loyalty,
                                ),
                                const SizedBox(width: 2),
                                Text(
                                  merchant.rating.toString(),
                                  style: AppTypography.labelSmall.copyWith(
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${merchant.area} · ${merchant.distanceKm} km',
                        style: AppTypography.bodySmall.copyWith(
                          color: AppColors.onSurfaceVariant,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 4,
                        runSpacing: 4,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.errorContainer,
                              borderRadius: AppRadius.fullBorder,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.local_fire_department_rounded,
                                  size: 11,
                                  color: AppColors.offer,
                                ),
                                const SizedBox(width: 2),
                                Text(
                                  '${merchant.activeOffersCount} active offers',
                                  style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.offer,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.loyaltyContainer,
                              borderRadius: AppRadius.fullBorder,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.check_circle_rounded,
                                  size: 11,
                                  color: AppColors.loyalty,
                                ),
                                const SizedBox(width: 2),
                                Text(
                                  'Stamp (${merchant.stampProgress})',
                                  style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onLoyaltyContainer,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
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

            // Highlight Offer Banner
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: AppRadius.mdBorder,
              ),
              child: Row(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.offerContainer,
                    ),
                    child: const Icon(
                      Icons.percent_rounded,
                      size: 14,
                      color: AppColors.offer,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          merchant.highlightOfferTitle,
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.offer,
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        Text(
                          merchant.highlightOfferSubtitle,
                          style: AppTypography.bodySmall.copyWith(
                            fontSize: 10,
                            color: AppColors.onSurfaceVariant,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Bottom CTA Buttons
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () =>
                        context.push('/explore/business/${merchant.id}'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.primary,
                      backgroundColor: AppColors.surfaceContainer,
                      side: BorderSide.none,
                      shape: const StadiumBorder(),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          'View Perks',
                          style: AppTypography.labelMedium.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const Icon(Icons.chevron_right_rounded, size: 16),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            'Navigating to ${merchant.name} (${merchant.distanceKm} km)...',
                          ),
                          duration: const Duration(seconds: 1),
                        ),
                      );
                    },
                    icon: const Icon(Icons.directions_rounded, size: 16),
                    label: Text(
                      'Route (3 min)',
                      style: AppTypography.labelMedium.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: const StadiumBorder(),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _PinTrianglePainter extends CustomPainter {
  final Color color;
  const _PinTrianglePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.fill;
    final path = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width / 2, size.height)
      ..close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _VectorMapPainter extends CustomPainter {
  final bool satellite;
  const _VectorMapPainter({this.satellite = false});

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()
      ..color = satellite
          ? const Color(0xFF223028)
          : const Color(0xFFF4F4F1);
    canvas.drawRect(Rect.fromLTWH(0, 0, size.width, size.height), bgPaint);

    // River accent (Kuakhai stream)
    final riverPaint = Paint()
      ..color = satellite
          ? const Color(0xFF1B4947)
          : const Color(0xFF80D5CB).withValues(alpha: 0.35)
      ..style = PaintingStyle.fill;
    final riverPath = Path()
      ..moveTo(size.width * 0.88, 0)
      ..cubicTo(
        size.width * 0.82,
        size.height * 0.25,
        size.width * 0.94,
        size.height * 0.6,
        size.width * 0.9,
        size.height,
      )
      ..lineTo(size.width, size.height)
      ..lineTo(size.width, 0)
      ..close();
    canvas.drawPath(riverPath, riverPaint);

    // Green Park Zones (Ekamra Kanan Park)
    final parkPaint = Paint()
      ..color = satellite
          ? const Color(0xFF2A4A35)
          : AppColors.primary.withValues(alpha: 0.08)
      ..style = PaintingStyle.fill;

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(
          size.width * 0.08,
          size.height * 0.12,
          size.width * 0.28,
          size.height * 0.14,
        ),
        const Radius.circular(16),
      ),
      parkPaint,
    );

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(
          size.width * 0.62,
          size.height * 0.2,
          size.width * 0.22,
          size.height * 0.12,
        ),
        const Radius.circular(16),
      ),
      parkPaint,
    );

    // Major Arterial Roads
    final roadBorderPaint = Paint()
      ..color = satellite ? const Color(0xFF3E4E42) : Colors.white
      ..strokeWidth = 26
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final roadSurfacePaint = Paint()
      ..color = satellite ? const Color(0xFF5A665D) : const Color(0xFFE2E3E0)
      ..strokeWidth = 18
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    // Janpath Boulevard (Vertical avenue)
    final janpath = Path()
      ..moveTo(size.width * 0.5, 0)
      ..lineTo(size.width * 0.52, size.height);
    canvas.drawPath(janpath, roadBorderPaint);
    canvas.drawPath(janpath, roadSurfacePaint);

    // Jaydev Vihar Flyover (Horizontal highway)
    final highway = Path()
      ..moveTo(0, size.height * 0.38)
      ..cubicTo(
        size.width * 0.3,
        size.height * 0.36,
        size.width * 0.7,
        size.height * 0.42,
        size.width,
        size.height * 0.4,
      );
    canvas.drawPath(highway, roadBorderPaint);
    canvas.drawPath(highway, roadSurfacePaint);

    // Secondary connecting avenues
    final secondaryRoadPaint = Paint()
      ..color = satellite ? const Color(0xFF4C5850) : const Color(0xFFEEEEEE)
      ..strokeWidth = 10
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final saheedNagarRd = Path()
      ..moveTo(size.width * 0.15, size.height * 0.15)
      ..lineTo(size.width * 0.75, size.height * 0.65);
    canvas.drawPath(saheedNagarRd, secondaryRoadPaint);

    final masterCanteenRd = Path()
      ..moveTo(size.width * 0.25, size.height * 0.8)
      ..lineTo(size.width * 0.85, size.height * 0.35);
    canvas.drawPath(masterCanteenRd, secondaryRoadPaint);

    // Landmark road labels
    final textPainter = TextPainter(textDirection: TextDirection.ltr);

    textPainter.text = TextSpan(
      text: 'JANPATH BOULEVARD',
      style: TextStyle(
        color: satellite ? Colors.white60 : const Color(0xFF6E7977),
        fontSize: 10,
        fontWeight: FontWeight.bold,
        letterSpacing: 1.2,
      ),
    );
    textPainter.layout();
    textPainter.paint(canvas, Offset(size.width * 0.53, size.height * 0.18));

    textPainter.text = TextSpan(
      text: 'SAHEED NAGAR RD',
      style: TextStyle(
        color: satellite ? Colors.white60 : const Color(0xFF6E7977),
        fontSize: 9,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.8,
      ),
    );
    textPainter.layout();
    textPainter.paint(canvas, Offset(size.width * 0.35, size.height * 0.48));
  }

  @override
  bool shouldRepaint(covariant _VectorMapPainter oldDelegate) =>
      oldDelegate.satellite != satellite;
}
