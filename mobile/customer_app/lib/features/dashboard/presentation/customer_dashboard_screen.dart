import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/money_text.dart';
import 'package:scanloyal_customer/core/widgets/search_field.dart';
import 'package:scanloyal_customer/core/widgets/section_header.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_skeleton_screen.dart';

class CustomerDashboardScreen extends ConsumerStatefulWidget {
  const CustomerDashboardScreen({super.key});

  @override
  ConsumerState<CustomerDashboardScreen> createState() =>
      _CustomerDashboardScreenState();
}

class _CustomerDashboardScreenState
    extends ConsumerState<CustomerDashboardScreen> {
  String _selectedCategory = 'Cafés';
  final _searchController = TextEditingController();

  final _categories = [
    ('Cafés', '☕', Icons.local_cafe_rounded),
    ('Restaurants', '🍽️', Icons.restaurant_rounded),
    ('Kirana', '🛒', Icons.storefront_rounded),
    ('Hotels', '🏨', Icons.hotel_rounded),
    ('Salons', '✂️', Icons.content_cut_rounded),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dashboardAsync = ref.watch(dashboardControllerProvider);

    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: SafeArea(
        child: dashboardAsync.when(
          loading: () => const HomeSkeletonScreen(asChild: true),
          error: (_, __) => _buildErrorState(context),
          data: (data) => RefreshIndicator(
            onRefresh: () =>
                ref.read(dashboardControllerProvider.notifier).refresh(),
            color: AppColors.deepTeal,
            child: SingleChildScrollView(
              padding: const EdgeInsets.only(bottom: 100),
              physics: const AlwaysScrollableScrollPhysics(),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 1. Top Bar / Header
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                      vertical: AppSpacing.xs,
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  'Hi ${data.customerName}',
                                  style: theme.textTheme.headlineSmall?.copyWith(
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                                const SizedBox(width: 4),
                                const Text('👋', style: TextStyle(fontSize: 20)),
                              ],
                            ),
                            InkWell(
                              onTap: () {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Location picker: Bhubaneswar'),
                                  ),
                                );
                              },
                              borderRadius:
                                  BorderRadius.circular(AppRadius.full),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 2),
                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.location_on_rounded,
                                      size: 16,
                                      color: AppColors.deepTeal,
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      'Bhubaneswar',
                                      style: theme.textTheme.labelMedium?.copyWith(
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.textPrimary,
                                      ),
                                    ),
                                    const Icon(
                                      Icons.expand_more_rounded,
                                      size: 16,
                                      color: AppColors.textSecondary,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),

                        // Notification Badge Button
                        IconButton(
                          onPressed: () => context.push('/notifications'),
                          icon: Badge(
                            label: const Text('3'),
                            backgroundColor: AppColors.coral,
                            child: Container(
                              width: 40,
                              height: 40,
                              decoration: BoxDecoration(
                                color: AppColors.surfaceContainerLow,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.notifications_outlined,
                                color: AppColors.textPrimary,
                                size: 22,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // 2. Search Bar
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                      vertical: AppSpacing.xs,
                    ),
                    child: SearchField(
                      hintText: 'Search cafés, offers, hotels...',
                      controller: _searchController,
                      onChanged: (_) {},
                    ),
                  ),

                  const SizedBox(height: AppSpacing.xs),

                  // 3. Category Filter Chips
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Row(
                      children: _categories.map((cat) {
                        final isSelected = _selectedCategory == cat.$1;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            avatar: Text(cat.$2, style: const TextStyle(fontSize: 14)),
                            label: Text(cat.$1),
                            selected: isSelected,
                            selectedColor: AppColors.deepTeal,
                            backgroundColor: AppColors.surfaceLight,
                            labelStyle: TextStyle(
                              color: isSelected
                                  ? Colors.white
                                  : AppColors.textPrimary,
                              fontWeight: isSelected
                                  ? FontWeight.bold
                                  : FontWeight.normal,
                              fontSize: 13,
                            ),
                            onSelected: (selected) {
                              if (selected) {
                                if (cat.$1 == 'Hotels') {
                                  context.push('/hotel/search');
                                } else {
                                  setState(() => _selectedCategory = cat.$1);
                                }
                              }
                            },
                          ),
                        );
                      }).toList(),
                    ),
                  ),

                  const SizedBox(height: AppSpacing.md),

                  // 4. Saffron Reward Strip (High Priority Alert)
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: InkWell(
                      onTap: () => context.push('/rewards'),
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      child: Container(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        decoration: BoxDecoration(
                          color: AppColors.saffron.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(AppRadius.lg),
                          border: Border.all(
                            color: AppColors.saffron.withValues(alpha: 0.4),
                          ),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              decoration: BoxDecoration(
                                color: AppColors.saffron,
                                borderRadius:
                                    BorderRadius.circular(AppRadius.md),
                              ),
                              child: const Center(
                                child: Text('🎁', style: TextStyle(fontSize: 20)),
                              ),
                            ),
                            const SizedBox(width: AppSpacing.sm),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '2 rewards ready to use',
                                    style: theme.textTheme.titleSmall?.copyWith(
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.saffronDark,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Free Cold Coffee at Masala Brew + ₹50 OFF Kirana',
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: AppColors.textPrimary,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                color: AppColors.saffron.withValues(alpha: 0.3),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.arrow_forward_rounded,
                                size: 18,
                                color: AppColors.saffronDark,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: AppSpacing.lg),

                  // 5. Section: My Loyalty Cards
                  SectionHeader(
                    title: 'My loyalty cards',
                    actionLabel: 'View all (4)',
                    onAction: () => context.push('/loyalty-history'),
                  ),

                  const SizedBox(height: AppSpacing.xs),

                  // Horizontal Stamp Cards
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Row(
                      children: [
                        _buildLoyaltyStampCard(
                          title: 'Masala Brew Café',
                          distance: '0.8 km',
                          rating: '4.5',
                          points: '+340 pts',
                          currentStamps: 7,
                          totalStamps: 10,
                          perkText: '3 stamps to free Cold Coffee',
                          icon: Icons.local_cafe_rounded,
                        ),
                        const SizedBox(width: 14),
                        _buildLoyaltyStampCard(
                          title: 'Fresh Basket Mart',
                          distance: '0.5 km',
                          rating: '4.8',
                          points: '+180 pts',
                          currentStamps: 3,
                          totalStamps: 8,
                          perkText: '5 stamps to ₹100 grocery voucher',
                          icon: Icons.shopping_basket_rounded,
                        ),
                        const SizedBox(width: 14),
                        _buildLoyaltyStampCard(
                          title: 'Spice Route Kitchen',
                          distance: '1.2 km',
                          rating: '4.3',
                          points: '+520 pts',
                          currentStamps: 5,
                          totalStamps: 6,
                          perkText: 'Reward almost ready! (1 left)',
                          icon: Icons.dinner_dining_rounded,
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: AppSpacing.lg),

                  // 6. Section: Offers near you
                  SectionHeader(
                    title: 'Offers near you',
                    actionLabel: 'See all',
                    onAction: () => context.push('/coupons'),
                  ),

                  const SizedBox(height: AppSpacing.xs),

                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Column(
                      children: [
                        _buildOfferTile(
                          badge: 'Ends today',
                          title: '20% OFF on all coffees',
                          merchant: 'Masala Brew Café',
                          meta: '0.8 km • Saheed Nagar',
                          icon: Icons.coffee_rounded,
                          onTap: () => context.push('/coupons/1'),
                        ),
                        const SizedBox(height: 10),
                        _buildOfferTile(
                          badge: 'Valid till 11 PM',
                          title: 'Flat ₹150 OFF on dinner combos',
                          merchant: 'Spice Route Kitchen',
                          meta: '1.2 km • Jaydev Vihar',
                          icon: Icons.restaurant_rounded,
                          onTap: () => context.push('/coupons/2'),
                        ),
                        const SizedBox(height: 10),
                        _buildOfferTile(
                          badge: 'Weekend Special',
                          title: 'Free hair spa on bill above ₹799',
                          merchant: 'Glow Studio',
                          meta: '2.1 km • Patia',
                          icon: Icons.spa_rounded,
                          onTap: () => context.push('/coupons/3'),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: AppSpacing.lg),

                  // 7. Section: Book a Stay Banner
                  SectionHeader(
                    title: 'Hotel stays & getaways',
                    actionLabel: 'Explore all',
                    onAction: () => context.push('/hotel/search'),
                  ),

                  const SizedBox(height: AppSpacing.xs),

                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppColors.surfaceLight,
                        borderRadius: BorderRadius.circular(AppRadius.lg),
                        border: Border.all(color: AppColors.outlineVariant),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.05),
                            blurRadius: 10,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: InkWell(
                        onTap: () => context.push('/hotel/detail/hotel_kalinga_residency'),
                        borderRadius: BorderRadius.circular(AppRadius.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                          // Top Banner Image / Graphic
                          Container(
                            height: 150,
                            decoration: BoxDecoration(
                              color: AppColors.deepTeal.withValues(alpha: 0.85),
                              borderRadius: const BorderRadius.vertical(
                                top: Radius.circular(AppRadius.lg),
                              ),
                            ),
                            child: Stack(
                              children: [
                                Positioned(
                                  right: 12,
                                  top: 12,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(
                                        AppRadius.full,
                                      ),
                                    ),
                                    child: const Row(
                                      children: [
                                        Icon(
                                          Icons.star_rounded,
                                          size: 14,
                                          color: AppColors.saffronDark,
                                        ),
                                        SizedBox(width: 2),
                                        Text(
                                          '4.2',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                                Positioned(
                                  bottom: 12,
                                  left: 14,
                                  right: 14,
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 6,
                                          vertical: 2,
                                        ),
                                        decoration: BoxDecoration(
                                          color: AppColors.saffron,
                                          borderRadius: BorderRadius.circular(
                                            AppRadius.sm,
                                          ),
                                        ),
                                        child: const Text(
                                          'WEEKEND GETAWAY',
                                          style: TextStyle(
                                            fontSize: 9,
                                            fontWeight: FontWeight.bold,
                                            color: Colors.black,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      const Text(
                                        'Hotel Kalinga Residency, Puri',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 17,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),

                          // Details & Book CTA
                          Padding(
                            padding: const EdgeInsets.all(AppSpacing.md),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Row(
                                  children: [
                                    Icon(
                                      Icons.stars_rounded,
                                      color: AppColors.saffronDark,
                                      size: 18,
                                    ),
                                    SizedBox(width: 6),
                                    Text(
                                      'Earn 5x BharatPerks points on weekend getaways',
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.saffronDark,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'Starting from',
                                          style: theme.textTheme.bodySmall
                                              ?.copyWith(
                                                color: AppColors.textSecondary,
                                              ),
                                        ),
                                        const Row(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.baseline,
                                          textBaseline:
                                              TextBaseline.alphabetic,
                                          children: [
                                            MoneyText(
                                              amount: 2499,
                                              fontSize: 22,
                                            ),
                                            Text(
                                              '/night',
                                              style: TextStyle(
                                                fontSize: 12,
                                                color: AppColors.textSecondary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                    FilledButton(
                                      onPressed: () {
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                              const SnackBar(
                                                content: Text(
                                                  'Opening Hotel Kalinga booking...',
                                                ),
                                              ),
                                            );
                                      },
                                      style: FilledButton.styleFrom(
                                        backgroundColor: AppColors.deepTeal,
                                        foregroundColor: Colors.white,
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(
                                            AppRadius.full,
                                          ),
                                        ),
                                      ),
                                      child: const Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text('Book Stay'),
                                          SizedBox(width: 4),
                                          Icon(
                                            Icons.arrow_forward_rounded,
                                            size: 16,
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
                    ),
                  ),
                ),

                  const SizedBox(height: AppSpacing.lg),

                  // 8. Section: Recently Visited
                  SectionHeader(
                    title: 'Recently visited',
                    actionLabel: '',
                    onAction: null,
                  ),

                  const SizedBox(height: AppSpacing.xs),

                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.gutter,
                    ),
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppColors.surfaceLight,
                        borderRadius: BorderRadius.circular(AppRadius.lg),
                        border: Border.all(color: AppColors.outlineVariant),
                      ),
                      child: Column(
                        children: [
                          _buildRecentVisitRow(
                            icon: Icons.shopping_cart_rounded,
                            iconColor: AppColors.deepTeal,
                            title: 'Fresh Basket Mart',
                            subtitle: 'Checked in yesterday • 2 items scanned',
                            pointsBadge: '+30 pts',
                          ),
                          const Divider(height: 1, indent: 16, endIndent: 16),
                          _buildRecentVisitRow(
                            icon: Icons.coffee_rounded,
                            iconColor: AppColors.saffronDark,
                            title: 'Masala Brew Café',
                            subtitle: 'Checked in 3 days ago • Table 4',
                            pointsBadge: '1 stamp added',
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: AppSpacing.xl),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLoyaltyStampCard({
    required String title,
    required String distance,
    required String rating,
    required String points,
    required int currentStamps,
    required int totalStamps,
    required String perkText,
    required IconData icon,
  }) {
    final theme = Theme.of(context);
    final percent = ((currentStamps / totalStamps) * 100).round();

    return Container(
      width: 280,
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.outlineVariant),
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
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 4,
                      children: [
                        Text(
                          distance,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const Text('•', style: TextStyle(color: AppColors.textSecondary)),
                        const Icon(
                          Icons.star_rounded,
                          size: 14,
                          color: AppColors.saffronDark,
                        ),
                        Text(
                          rating,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: AppColors.saffronDark,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.saffron.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(AppRadius.full),
                ),
                child: Text(
                  points,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.saffronDark,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.sm),

          // Stamp progress container
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '$currentStamps/$totalStamps stamps',
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    Text(
                      '$percent%',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: AppColors.saffronDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: List.generate(totalStamps, (index) {
                    final isFilled = index < currentStamps;
                    final isTarget = index == totalStamps - 1;
                    return Container(
                      width: 26,
                      height: 26,
                      decoration: BoxDecoration(
                        color: isFilled
                            ? AppColors.saffron
                            : isTarget
                                ? AppColors.saffron.withValues(alpha: 0.2)
                                : AppColors.surfaceContainerHigh,
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: isFilled
                            ? const Icon(
                                Icons.check_rounded,
                                size: 14,
                                color: Colors.black,
                              )
                            : isTarget
                                ? Icon(icon, size: 14, color: AppColors.saffronDark)
                                : Container(
                                    width: 4,
                                    height: 4,
                                    decoration: BoxDecoration(
                                      color: AppColors.outlineVariant,
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                      ),
                    );
                  }),
                ),
              ],
            ),
          ),

          const SizedBox(height: 8),

          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.saffron.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.redeem_rounded,
                  size: 14,
                  color: AppColors.saffronDark,
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    perkText,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppColors.saffronDark,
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
    );
  }

  Widget _buildOfferTile({
    required String badge,
    required String title,
    required String merchant,
    required String meta,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    final theme = Theme.of(context);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.outlineVariant),
        ),
        child: Row(
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: AppColors.coral.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppRadius.md),
              ),
              child: Icon(icon, color: AppColors.coral, size: 24),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.coral,
                          borderRadius: BorderRadius.circular(AppRadius.full),
                        ),
                        child: Text(
                          badge,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          meta,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    title,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    merchant,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              color: AppColors.deepTeal,
              size: 22,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRecentVisitRow({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String subtitle,
    required String pointsBadge,
  }) {
    final theme = Theme.of(context);

    return Padding(
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: iconColor.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 20),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.saffron.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(AppRadius.full),
                      ),
                      child: Text(
                        pointsBadge,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: AppColors.saffronDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.gutter),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              size: 56,
              color: AppColors.textSecondary,
            ),
            const SizedBox(height: AppSpacing.md),
            const Text(
              'Unable to load dashboard',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            const Text(
              'Please check your internet connection and try again.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textSecondary),
            ),
            const SizedBox(height: AppSpacing.lg),
            FilledButton.icon(
              onPressed: () =>
                  ref.read(dashboardControllerProvider.notifier).refresh(),
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.deepTeal,
              ),
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}
