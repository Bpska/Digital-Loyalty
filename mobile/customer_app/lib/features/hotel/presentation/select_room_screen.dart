import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class SelectRoomScreen extends StatefulWidget {
  final String hotelId;

  const SelectRoomScreen({
    super.key,
    this.hotelId = 'kalinga',
  });

  @override
  State<SelectRoomScreen> createState() => _SelectRoomScreenState();
}

final class _SelectRoomScreenState extends State<SelectRoomScreen> {
  String _selectedFilter = 'All Rooms (2)';

  final List<String> _filters = [
    'All Rooms (2)',
    'Free Breakfast',
    'Sea Facing',
    'Free Cancellation',
  ];

  void _onSelectPlan(String roomType, String planTitle, String price) {
    final roomId = '$roomType-$planTitle'
        .toLowerCase()
        .replaceAll(' ', '-')
        .replaceAll('&', 'and');
    context.push('/hotel/book/$roomId');
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      body: CustomScrollView(
        slivers: [
          // AppBar
          SliverAppBar(
            pinned: true,
            elevation: 0,
            backgroundColor: AppColors.surface,
            foregroundColor: AppColors.onSurface,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back),
              onPressed: () {
                if (Navigator.of(context).canPop()) {
                  context.pop();
                } else {
                  context.go('/hotel/detail/${widget.hotelId}');
                }
              },
            ),
            title: Text(
              'Select Room',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppColors.onSurface,
                  ),
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.share_outlined),
                onPressed: () {},
              ),
              IconButton(
                icon: const Icon(Icons.bookmark_border),
                onPressed: () {},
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

          // Subheader Context Card
          SliverToBoxAdapter(
            child: _buildSubheaderContextCard(),
          ),

          // BharatPerks Elite Callout
          SliverToBoxAdapter(
            child: _buildElitePerksCallout(),
          ),

          // Filter tabs
          SliverToBoxAdapter(
            child: _buildFilterTabs(),
          ),

          // Room 1: Deluxe Room
          SliverToBoxAdapter(
            child: _buildDeluxeRoomCard(),
          ),

          // Room 2: Sea View Suite
          SliverToBoxAdapter(
            child: _buildSeaViewSuiteCard(),
          ),

          // Guarantee Card
          SliverToBoxAdapter(
            child: _buildGuaranteeCard(),
          ),

          const SliverToBoxAdapter(
            child: SizedBox(height: 32),
          ),
        ],
      ),
    );
  }

  Widget _buildSubheaderContextCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.location_on, size: 16, color: AppColors.primary),
                    SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        'Hotel Kalinga Residency · Puri',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: AppColors.onSurface,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    _buildPill(Icons.calendar_today, '18–20 Oct (2 nights)'),
                    _buildPill(Icons.group, '2 adults, 1 room'),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          TextButton(
            onPressed: () => context.push('/hotel/date-picker'),
            style: TextButton.styleFrom(
              backgroundColor: AppColors.surfaceContainerLow,
              foregroundColor: AppColors.primary,
              shape: RoundedRectangleBorder(
                borderRadius: AppRadius.pillBorder,
              ),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            ),
            child: const Text(
              'Modify',
              style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPill(IconData icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.pillBorder,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: AppColors.textMuted),
          const SizedBox(width: 4),
          Text(
            text,
            style: const TextStyle(
              fontSize: 11,
              color: AppColors.onSurfaceVariant,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildElitePerksCallout() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        0,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer.withValues(alpha: 0.6),
        borderRadius: AppRadius.cardBorder,
        border: Border.all(
          color: AppColors.loyalty.withValues(alpha: 0.3),
        ),
      ),
      child: const Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: AppColors.loyalty,
            child: Icon(Icons.monetization_on, color: Colors.white, size: 20),
          ),
          SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'BHARATPERKS ELITE',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                    color: AppColors.onLoyaltyContainer,
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Free welcome drink & 2x coins applied on all room categories',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: AppColors.onLoyaltyContainer,
                  ),
                ),
              ],
            ),
          ),
          Icon(Icons.verified, color: AppColors.loyalty, size: 20),
        ],
      ),
    );
  }

  Widget _buildFilterTabs() {
    return Container(
      height: 38,
      margin: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: ListView.separated(
        padding:
            const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
        scrollDirection: Axis.horizontal,
        itemCount: _filters.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final filter = _filters[index];
          final isSelected = filter == _selectedFilter;
          return ChoiceChip(
            label: Text(
              filter,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
              ),
            ),
            selected: isSelected,
            selectedColor: AppColors.primary,
            backgroundColor: AppColors.surfaceContainerLow,
            shape: RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
            showCheckmark: false,
            onSelected: (val) {
              if (val) setState(() => _selectedFilter = filter);
            },
          );
        },
      ),
    );
  }

  Widget _buildDeluxeRoomCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        0,
        AppSpacing.screenMargin,
        AppSpacing.md,
      ),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Room Image Banner
          Stack(
            children: [
              ClipRRect(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(AppRadius.card),
                ),
                child: Image.network(
                  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
                  height: 180,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    height: 180,
                    color: AppColors.surfaceContainerHigh,
                    child: const Center(
                      child: Icon(Icons.hotel, size: 40, color: AppColors.outline),
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 10,
                left: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.loyalty,
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.hotel_class, size: 12, color: Colors.white),
                      SizedBox(width: 4),
                      Text(
                        'Most Popular',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Positioned(
                bottom: 10,
                right: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.88),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.photo_library,
                          size: 12, color: AppColors.textPrimary),
                      SizedBox(width: 4),
                      Text(
                        'View 4 photos',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Room Specs
          Padding(
            padding: const EdgeInsets.all(AppSpacing.cardPadding),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Deluxe Room',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: AppColors.onSurface,
                      ),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Airy, modern sanctuary crafted for peaceful coastal stays',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 8),

                // Specs Pills
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    _buildPill(Icons.square_foot, '280 sq.ft'),
                    _buildPill(Icons.bed, '1 King or 2 Twins'),
                    _buildPill(Icons.group, 'Max 2 adults + 1 child'),
                    _buildPill(Icons.nature_people, 'City / Garden View'),
                  ],
                ),
                const SizedBox(height: 10),

                // Amenities
                const SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _RoomAmenityIcon(icon: Icons.wifi, label: 'Free Wi-Fi'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.ac_unit, label: 'AC'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(
                          icon: Icons.coffee_maker, label: 'Electric Kettle'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.desk, label: 'Work Desk'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.bathtub, label: 'En-suite'),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                const Divider(),
                const SizedBox(height: 4),

                const Text(
                  'CHOOSE YOUR RATE PLAN',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 8),

                // Plan A: Room Only
                _buildRatePlanOption(
                  title: 'Room Only',
                  subtitle: 'Flexible standard rate',
                  policyNote: 'Free cancellation till 16 Oct, 11:59 PM',
                  coinsBonus: '+220 Coins',
                  nightlyPrice: '₹2,499',
                  totalPrice: 'Total ₹5,598 incl. taxes',
                  onSelect: () => _onSelectPlan(
                      'Deluxe Room', 'Room Only', '₹5,598'),
                ),
                const SizedBox(height: 8),

                // Plan B: With Breakfast (Best Value)
                _buildRatePlanOption(
                  title: 'With Breakfast',
                  badge: 'BEST VALUE',
                  badgeColor: AppColors.offer,
                  subtitle: 'Complimentary buffet breakfast at Bay View Café',
                  policyNote: 'Free cancellation till 16 Oct, 11:59 PM',
                  coinsBonus: '+260 Coins',
                  nightlyPrice: '₹2,899',
                  totalPrice: 'Total ₹6,494 incl. taxes',
                  isFeatured: true,
                  onSelect: () => _onSelectPlan(
                      'Deluxe Room', 'With Breakfast', '₹6,494'),
                ),
                const SizedBox(height: 8),

                // Plan C: Non-Refundable Saver
                _buildRatePlanOption(
                  title: 'Non-Refundable Saver',
                  subtitle: 'Lowest guaranteed rate',
                  policyNote: 'Non-refundable · No cancellation or date change',
                  isWarning: true,
                  coinsBonus: '+200 Coins',
                  nightlyPrice: '₹2,299',
                  totalPrice: 'Total ₹5,150 incl. taxes',
                  onSelect: () => _onSelectPlan(
                      'Deluxe Room', 'Non Refundable Saver', '₹5,150'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSeaViewSuiteCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        0,
        AppSpacing.screenMargin,
        AppSpacing.md,
      ),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Suite Image
          Stack(
            children: [
              ClipRRect(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(AppRadius.card),
                ),
                child: Image.network(
                  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
                  height: 180,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    height: 180,
                    color: AppColors.surfaceContainerHigh,
                    child: const Center(
                      child: Icon(Icons.hotel, size: 40, color: AppColors.outline),
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 10,
                left: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primary,
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.waves, size: 12, color: Colors.white),
                      SizedBox(width: 4),
                      Text(
                        'Bay of Bengal View',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Positioned(
                bottom: 10,
                right: 10,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.88),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.photo_library,
                          size: 12, color: AppColors.textPrimary),
                      SizedBox(width: 4),
                      Text(
                        'View 6 photos',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Suite Specs
          Padding(
            padding: const EdgeInsets.all(AppSpacing.cardPadding),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Sea View Suite',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: AppColors.onSurface,
                      ),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Expansive premium suite with private sit-out deck facing the sea',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 8),

                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    _buildPill(Icons.square_foot, '420 sq.ft'),
                    _buildPill(Icons.bed, '1 King Bed + Living Area'),
                    _buildPill(Icons.group, 'Max 3 adults'),
                    _buildPill(Icons.balcony, 'Direct Sea View & Balcony'),
                  ],
                ),
                const SizedBox(height: 10),

                const SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _RoomAmenityIcon(
                          icon: Icons.deck, label: 'Panoramic Balcony'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.wifi, label: 'Free Wi-Fi'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.hot_tub, label: 'Bathtub'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(icon: Icons.tv, label: 'Smart TV'),
                      SizedBox(width: 12),
                      _RoomAmenityIcon(
                          icon: Icons.local_bar, label: 'Mini Bar'),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                const Divider(),
                const SizedBox(height: 4),

                const Text(
                  'CHOOSE YOUR RATE PLAN',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 8),

                // Plan A: Room Only
                _buildRatePlanOption(
                  title: 'Room Only',
                  subtitle: 'Flexible suite access',
                  policyNote: 'Free cancellation till 16 Oct',
                  coinsBonus: '+340 Coins',
                  nightlyPrice: '₹3,799',
                  totalPrice: 'Total ₹8,510 incl. taxes',
                  onSelect: () => _onSelectPlan(
                      'Sea View Suite', 'Room Only', '₹8,510'),
                ),
                const SizedBox(height: 8),

                // Plan B: With Breakfast & Sunset High Tea (Recommended)
                _buildRatePlanOption(
                  title: 'With Breakfast & Sunset High Tea',
                  badge: 'RECOMMENDED',
                  badgeColor: AppColors.loyalty,
                  subtitle: 'Buffet breakfast + High tea on rooftop deck',
                  policyNote: 'Free cancellation till 16 Oct',
                  coinsBonus: '+380 Coins',
                  nightlyPrice: '₹4,299',
                  totalPrice: 'Total ₹9,630 incl. taxes',
                  isFeatured: true,
                  onSelect: () => _onSelectPlan('Sea View Suite',
                      'With Breakfast & Sunset High Tea', '₹9,630'),
                ),
                const SizedBox(height: 8),

                // Plan C: Non-Refundable Saver
                _buildRatePlanOption(
                  title: 'Non-Refundable Saver',
                  subtitle: 'Value suite rate',
                  policyNote: 'Non-refundable',
                  isWarning: true,
                  coinsBonus: '+310 Coins',
                  nightlyPrice: '₹3,499',
                  totalPrice: 'Total ₹7,838 incl. taxes',
                  onSelect: () => _onSelectPlan(
                      'Sea View Suite', 'Non Refundable Saver', '₹7,838'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRatePlanOption({
    required String title,
    String? badge,
    Color? badgeColor,
    required String subtitle,
    required String policyNote,
    bool isWarning = false,
    required String coinsBonus,
    required String nightlyPrice,
    required String totalPrice,
    bool isFeatured = false,
    required VoidCallback onSelect,
  }) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: isFeatured
            ? AppColors.primaryContainer.withValues(alpha: 0.3)
            : AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(
          color: isFeatured ? AppColors.primary : AppColors.divider,
          width: isFeatured ? 1.5 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            title,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: AppColors.onSurface,
                            ),
                          ),
                        ),
                        if (badge != null) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: badgeColor ?? AppColors.primary,
                              borderRadius: AppRadius.pillBorder,
                            ),
                            child: Text(
                              badge,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 9,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Icon(
                          isWarning ? Icons.warning_amber : Icons.check_circle,
                          size: 13,
                          color: isWarning
                              ? AppColors.error
                              : AppColors.primary,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            policyNote,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: isWarning
                                  ? AppColors.error
                                  : AppColors.primary,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.loyaltyContainer,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Row(
                  children: [
                    const Icon(Icons.stars,
                        size: 12, color: AppColors.loyalty),
                    const SizedBox(width: 3),
                    Text(
                      coinsBonus,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: AppColors.onLoyaltyContainer,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        nightlyPrice,
                        style: AppTypography.currencyMedium(
                          color: AppColors.onSurface,
                        ).copyWith(fontSize: 18, fontWeight: FontWeight.w800),
                      ),
                      const Text(
                        '/night',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    totalPrice,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
              ElevatedButton(
                onPressed: onSelect,
                style: ElevatedButton.styleFrom(
                  backgroundColor: isFeatured
                      ? AppColors.primary
                      : AppColors.surfaceContainerLowest,
                  foregroundColor:
                      isFeatured ? Colors.white : AppColors.primary,
                  elevation: isFeatured ? 2 : 0,
                  side: isFeatured
                      ? BorderSide.none
                      : const BorderSide(color: AppColors.primary),
                  shape: RoundedRectangleBorder(
                    borderRadius: AppRadius.pillBorder,
                  ),
                  padding: const EdgeInsets.symmetric(
                      horizontal: 20, vertical: 10),
                ),
                child: const Text(
                  'Select',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildGuaranteeCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        0,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.shield_outlined, color: AppColors.primary, size: 24),
              SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'BharatPerks Stay Guarantee',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.onSurface,
                      ),
                    ),
                    Text(
                      'Book with zero anxiety & verified merchant credibility',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const Row(
            children: [
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.verified_user,
                        color: AppColors.primary, size: 16),
                    SizedBox(width: 6),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '100% Check-in Assured',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.onSurface,
                            ),
                          ),
                          Text(
                            'Instant booking voucher',
                            style: TextStyle(
                              fontSize: 10,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.currency_exchange,
                        color: AppColors.loyalty, size: 16),
                    SizedBox(width: 6),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Instant Coin Credit',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.onSurface,
                            ),
                          ),
                          Text(
                            'Redeemable on dining',
                            style: TextStyle(
                              fontSize: 10,
                              color: AppColors.textMuted,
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
          const SizedBox(height: 10),
          const Center(
            child: Text(
              'Need special assistance? Contact Concierge (24x7)',
              style: TextStyle(
                fontSize: 11,
                color: AppColors.primary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _RoomAmenityIcon extends StatelessWidget {
  final IconData icon;
  final String label;

  const _RoomAmenityIcon({
    required this.icon,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: AppColors.primary),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 11,
            color: AppColors.onSurfaceVariant,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }
}
