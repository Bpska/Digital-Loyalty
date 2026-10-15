import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class StayFiltersScreen extends StatefulWidget {
  const StayFiltersScreen({super.key});

  @override
  State<StayFiltersScreen> createState() => _StayFiltersScreenState();
}

final class _StayFiltersScreenState extends State<StayFiltersScreen> {
  RangeValues _priceRange = const RangeValues(1200, 6500);
  int _selectedStar = 4; // 0: Any, 3: 3-Star, 4: 4-Star, 5: 5-Star
  String _selectedGuestRating = '4.0+';

  bool _freeCancellation = true;
  bool _payAtHotel = true;
  bool _coupleFriendly = true;
  bool _memberCoins = true;

  final Map<String, bool> _amenities = {
    'Free Wi-Fi': true,
    'Air Conditioning': true,
    'Swimming Pool': true,
    'Free Parking': false,
    'Restaurant': true,
    'Sea View': false,
  };

  void _resetFilters() {
    setState(() {
      _priceRange = const RangeValues(1200, 6500);
      _selectedStar = 4;
      _selectedGuestRating = '4.0+';
      _freeCancellation = false;
      _payAtHotel = false;
      _coupleFriendly = false;
      _memberCoins = false;
      _amenities.updateAll((key, val) => false);
    });
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            // Header Bar
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.xs,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        color: AppColors.onSurface,
                        onPressed: () {
                          if (context.canPop()) {
                            context.pop();
                          } else {
                            context.go('/hotel/results');
                          }
                        },
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Filters',
                            style: AppTypography.titleLarge.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const Text(
                            '48 stays match your dates',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: _resetFilters,
                    child: const Text(
                      'Clear all',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Pull Handle indicator
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.outlineVariant,
                  borderRadius: AppRadius.fullBorder,
                ),
              ),
            ),
            const SizedBox(height: 8),

            // Scrollable Content
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Section 1: Price Range
                    _buildPriceRangeSection(),
                    const Divider(height: 32),

                    // Section 2: Property Star Rating
                    _buildStarRatingSection(),
                    const Divider(height: 32),

                    // Section 3: Guest Experience Rating
                    _buildGuestRatingSection(),
                    const Divider(height: 32),

                    // Section 4: Policies & BharatPerks Perks
                    _buildPoliciesAndPerksSection(),
                    const Divider(height: 32),

                    // Section 5: Popular Amenities
                    _buildAmenitiesSection(),
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ),

            // Sticky Bottom Action Bar
            _buildBottomActionBar(context),
          ],
        ),
      ),
    );
  }

  Widget _buildPriceRangeSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: const [
            Text(
              'Price per night',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 15,
              ),
            ),
            Text(
              'Avg: ₹2,850/night',
              style: TextStyle(
                fontSize: 12,
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Min & Max Metric Boxes
        Row(
          children: [
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.mdBorder,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'MINIMUM',
                      style: TextStyle(
                        fontSize: 10,
                        color: AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '₹${_priceRange.start.round()}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppColors.onSurface,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.mdBorder,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'MAXIMUM',
                      style: TextStyle(
                        fontSize: 10,
                        color: AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '₹${_priceRange.end.round()}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),

        // Range Slider
        RangeSlider(
          values: _priceRange,
          min: 500,
          max: 15000,
          divisions: 29,
          activeColor: AppColors.primary,
          inactiveColor: AppColors.surfaceContainerHigh,
          onChanged: (values) {
            setState(() => _priceRange = values);
          },
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('₹500',
                style: TextStyle(fontSize: 11, color: AppColors.outline)),
            Text(
              '₹${_priceRange.start.round()} - ₹${_priceRange.end.round()}',
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.bold,
                color: AppColors.primary,
              ),
            ),
            const Text('₹15,000+',
                style: TextStyle(fontSize: 11, color: AppColors.outline)),
          ],
        ),
      ],
    );
  }

  Widget _buildStarRatingSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: const [
            Text(
              'Property Star Rating',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 15,
              ),
            ),
            Text(
              'Verified stays',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: AppColors.primary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _buildStarChip(label: 'Any', starCount: 0),
            _buildStarChip(label: '3 Star', starCount: 3),
            _buildStarChip(label: '4 Star', starCount: 4),
            _buildStarChip(label: '5 Star', starCount: 5),
          ],
        ),
      ],
    );
  }

  Widget _buildStarChip({required String label, required int starCount}) {
    final isSelected = _selectedStar == starCount;
    return InkWell(
      onTap: () => setState(() => _selectedStar = starCount),
      borderRadius: AppRadius.fullBorder,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected
              ? AppColors.primaryContainer
              : AppColors.surfaceContainerLow,
          borderRadius: AppRadius.fullBorder,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
              ),
            ),
            if (starCount > 0) ...[
              const SizedBox(width: 4),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List.generate(
                  starCount,
                  (_) => Icon(
                    Icons.star_rounded,
                    size: 14,
                    color: isSelected
                        ? AppColors.saffronLight
                        : AppColors.saffronDark,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildGuestRatingSection() {
    final options = ['Any', '4.0+ (Very Good)', '4.5+ (Excellent)', '3.5+ (Good)'];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Guest Experience Rating',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 15,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((opt) {
            final isSelected = opt.startsWith(_selectedGuestRating) ||
                (opt == 'Any' && _selectedGuestRating == 'Any');
            return InkWell(
              onTap: () => setState(() => _selectedGuestRating = opt.split(' ')[0]),
              borderRadius: AppRadius.fullBorder,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: isSelected
                      ? AppColors.primaryContainer
                      : AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.fullBorder,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (opt.contains('4.0')) ...[
                      Icon(Icons.thumb_up_rounded,
                          size: 14,
                          color: isSelected
                              ? Colors.white
                              : AppColors.onSurfaceVariant),
                      const SizedBox(width: 4),
                    ],
                    Text(
                      opt,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight:
                            isSelected ? FontWeight.bold : FontWeight.w500,
                        color:
                            isSelected ? Colors.white : AppColors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildPoliciesAndPerksSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: const [
            Expanded(
              child: Text(
                'Policies & BharatPerks Perks',
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
            ),
            SizedBox(width: 8),
            Text(
              'Instant benefits',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: AppColors.saffronDark,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 1. Free cancellation
        _buildPolicyRow(
          icon: Icons.event_available_rounded,
          title: 'Free cancellation',
          badgeText: 'Zero penalty',
          subtitle: 'Cancel up to 24h prior to check-in',
          value: _freeCancellation,
          onChanged: (val) => setState(() => _freeCancellation = val),
        ),
        const SizedBox(height: 8),

        // 2. Pay at Hotel
        _buildPolicyRow(
          icon: Icons.payments_rounded,
          title: 'Pay at hotel',
          badgeText: null,
          subtitle: 'Reserve now with ₹0 upfront payment',
          value: _payAtHotel,
          onChanged: (val) => setState(() => _payAtHotel = val),
        ),
        const SizedBox(height: 8),

        // 3. Couple friendly
        _buildPolicyRow(
          icon: Icons.favorite_rounded,
          title: 'Couple friendly',
          badgeText: 'ID accepted',
          subtitle: 'Welcomes local & unmarried couples',
          value: _coupleFriendly,
          onChanged: (val) => setState(() => _coupleFriendly = val),
        ),
        const SizedBox(height: 8),

        // 4. Member 2X Coins (Saffron Highlight)
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: AppColors.saffronLight,
            borderRadius: AppRadius.cardBorder,
          ),
          child: Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: const BoxDecoration(
                  color: AppColors.saffronDark,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.toll_rounded,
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
                          'Member 2X Coins',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 13,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.saffronDark,
                            borderRadius: AppRadius.fullBorder,
                          ),
                          child: const Text(
                            'BharatPerks Extra',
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
                    Text(
                      'Earn double loyalty coins on checkout',
                      style: AppTypography.bodySmall.copyWith(
                        color: AppColors.onSurfaceVariant,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              Switch(
                value: _memberCoins,
                activeThumbColor: AppColors.saffronDark,
                onChanged: (val) => setState(() => _memberCoins = val),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPolicyRow({
    required IconData icon,
    required String title,
    required String? badgeText,
    required String subtitle,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.primaryContainer.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                      ),
                    ),
                    if (badgeText != null) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainerHigh,
                          borderRadius: AppRadius.fullBorder,
                        ),
                        child: Text(
                          badgeText,
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          Switch(
            value: value,
            activeThumbColor: AppColors.primary,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }

  Widget _buildAmenitiesSection() {
    final amenityIcons = {
      'Free Wi-Fi': Icons.wifi_rounded,
      'Air Conditioning': Icons.ac_unit_rounded,
      'Swimming Pool': Icons.pool_rounded,
      'Free Parking': Icons.local_parking_rounded,
      'Restaurant': Icons.restaurant_rounded,
      'Sea View': Icons.beach_access_rounded,
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Popular Amenities',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 15,
          ),
        ),
        const SizedBox(height: 12),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: _amenities.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            childAspectRatio: 2.8,
          ),
          itemBuilder: (context, idx) {
            final key = _amenities.keys.elementAt(idx);
            final isChecked = _amenities[key]!;
            final icon = amenityIcons[key] ?? Icons.check_circle_rounded;

            return InkWell(
              onTap: () {
                setState(() => _amenities[key] = !isChecked);
              },
              borderRadius: AppRadius.mdBorder,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.mdBorder,
                ),
                child: Row(
                  children: [
                    Icon(
                      icon,
                      size: 18,
                      color:
                          isChecked ? AppColors.primary : AppColors.onSurfaceVariant,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        key,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight:
                              isChecked ? FontWeight.bold : FontWeight.normal,
                          color: isChecked
                              ? AppColors.onSurface
                              : AppColors.onSurfaceVariant,
                        ),
                      ),
                    ),
                    Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        color: isChecked
                            ? AppColors.primaryContainer
                            : AppColors.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: isChecked
                          ? const Icon(Icons.check_rounded,
                              size: 14, color: Colors.white)
                          : null,
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  Widget _buildBottomActionBar(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SizedBox(
        width: double.infinity,
        height: 48,
        child: FilledButton(
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/hotel/results');
            }
          },
          style: FilledButton.styleFrom(
            backgroundColor: AppColors.primary,
            foregroundColor: Colors.white,
            shape: const StadiumBorder(),
          ),
          child: const Text('Apply Filters (48 Stays)'),
        ),
      ),
    );
  }
}
