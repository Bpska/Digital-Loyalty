import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Screen 20 — Rate Your Stay
/// Post-checkout hotel review screen featuring overall star rating,
/// amenity breakdown (cleanliness, staff, location, value), photo evidence
/// upload thumbnails, quick suggestion tags, and +50 BP Coins instant incentive.
final class RateYourStayScreen extends StatefulWidget {
  final String? bookingId;

  const RateYourStayScreen({
    super.key,
    this.bookingId,
  });

  @override
  State<RateYourStayScreen> createState() => _RateYourStayScreenState();
}

final class _RateYourStayScreenState extends State<RateYourStayScreen> {
  int _overallRating = 5;
  int _cleanlinessRating = 5;
  int _staffRating = 5;
  int _locationRating = 5;
  int _valueRating = 4;

  final TextEditingController _reviewController = TextEditingController(
    text:
        'Exceptional beachfront property in Puri! The sea-facing balcony was breathtaking and the complimentary breakfast spread was delicious. Check-in with the BharatPerks QR was super smooth.',
  );

  final List<String> _photos = ['Balcony', 'Room'];
  bool _isSubmitting = false;

  @override
  void dispose() {
    _reviewController.dispose();
    super.dispose();
  }

  String get _overallStatusText {
    switch (_overallRating) {
      case 5:
        return 'Superb stay (5.0 / 5.0)';
      case 4:
        return 'Very good stay (4.0 / 5.0)';
      case 3:
        return 'Good stay (3.0 / 5.0)';
      case 2:
        return 'Fair experience (2.0 / 5.0)';
      default:
        return 'Needs improvement (1.0 / 5.0)';
    }
  }

  void _addTag(String tag) {
    setState(() {
      final current = _reviewController.text;
      if (!current.contains(tag)) {
        _reviewController.text = '$current $tag';
      }
    });
  }

  void _submitReview() {
    setState(() => _isSubmitting = true);
    Future.delayed(const Duration(milliseconds: 700), () {
      if (!mounted) return;
      setState(() => _isSubmitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Stay review submitted! +50 BharatPerks Coins credited to your wallet.'),
          backgroundColor: AppColors.primary,
          behavior: SnackBarBehavior.floating,
        ),
      );
      if (Navigator.of(context).canPop()) {
        Navigator.of(context).pop();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.95),
        elevation: 0,
        scrolledUnderElevation: 1,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: AppColors.onSurface),
          onPressed: () {
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            }
          },
        ),
        title: Text(
          'Rate Your Stay',
          style: AppTypography.headlineMedium.copyWith(
            color: AppColors.onSurface,
            fontWeight: FontWeight.bold,
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.screenMargin),
            child: CircleAvatar(
              radius: 16,
              backgroundColor: AppColors.primary,
              child: const Icon(
                Icons.person,
                color: AppColors.onPrimary,
                size: 18,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.screenMargin,
          vertical: AppSpacing.md,
        ),
        children: [
          // 1. Hotel Summary Header Card
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 58,
                      height: 58,
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer,
                        borderRadius: BorderRadius.circular(AppRadius.md),
                      ),
                      child: const Icon(
                        Icons.hotel_rounded,
                        color: AppColors.primary,
                        size: 32,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Icon(
                                Icons.hotel,
                                size: 14,
                                color: AppColors.primary,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                'VERIFIED BOOKING',
                                style: AppTypography.labelSmall.copyWith(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Hotel Kalinga Residency',
                            style: AppTypography.titleLarge.copyWith(
                              color: AppColors.onSurface,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            'Marine Drive, Puri, Odisha',
                            style: AppTypography.bodySmall.copyWith(
                              color: AppColors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Stayed 18–20 Oct (2 Nights) • #KR-24-10582',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.outline,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
                // Loyalty Incentive Banner
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.sm,
                    vertical: AppSpacing.xs,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.loyaltyContainer.withValues(alpha: 0.6),
                    borderRadius: BorderRadius.circular(AppRadius.md),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.stars_rounded,
                            color: AppColors.loyalty,
                            size: 20,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'Earn +50 BharatPerks Coins',
                            style: AppTypography.labelMedium.copyWith(
                              color: AppColors.onLoyaltyContainer,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.loyalty,
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                        child: Text(
                          'Reward',
                          style: AppTypography.labelSmall.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),

          // 2. Overall Rating Section
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Column(
              children: [
                Text(
                  'YOUR RATING',
                  style: AppTypography.labelMedium.copyWith(
                    color: AppColors.outline,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 0.8,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Overall Experience',
                  style: AppTypography.titleLarge.copyWith(
                    color: AppColors.onSurface,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(5, (index) {
                    final val = index + 1;
                    final isFilled = val <= _overallRating;
                    return IconButton(
                      iconSize: 38,
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      icon: Icon(
                        isFilled ? Icons.star_rounded : Icons.star_outline_rounded,
                        color: AppColors.loyalty,
                      ),
                      onPressed: () => setState(() => _overallRating = val),
                    );
                  }),
                ),
                const SizedBox(height: AppSpacing.xs),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.loyaltyContainer.withValues(alpha: 0.6),
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.sentiment_very_satisfied_rounded,
                        color: AppColors.onLoyaltyContainer,
                        size: 16,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _overallStatusText,
                        style: AppTypography.labelMedium.copyWith(
                          color: AppColors.onLoyaltyContainer,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),

          // 3. Category Ratings Breakdown
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.lg),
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
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Rate specific amenities',
                          style: AppTypography.titleMedium.copyWith(
                            color: AppColors.onSurface,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          'Help travelers with local details',
                          style: AppTypography.bodySmall.copyWith(
                            color: AppColors.outline,
                          ),
                        ),
                      ],
                    ),
                    const Icon(Icons.tune_rounded, color: AppColors.outline),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                _buildAmenityRatingRow(
                  title: 'Cleanliness',
                  tag: 'Spotless',
                  current: _cleanlinessRating,
                  onChanged: (v) => setState(() => _cleanlinessRating = v),
                ),
                const Divider(height: 24, color: AppColors.surfaceContainer),
                _buildAmenityRatingRow(
                  title: 'Staff & Service',
                  tag: 'Friendly & quick',
                  current: _staffRating,
                  onChanged: (v) => setState(() => _staffRating = v),
                ),
                const Divider(height: 24, color: AppColors.surfaceContainer),
                _buildAmenityRatingRow(
                  title: 'Location',
                  tag: 'Prime beachfront',
                  current: _locationRating,
                  onChanged: (v) => setState(() => _locationRating = v),
                ),
                const Divider(height: 24, color: AppColors.surfaceContainer),
                _buildAmenityRatingRow(
                  title: 'Value for Money',
                  tag: 'Great value',
                  current: _valueRating,
                  onChanged: (v) => setState(() => _valueRating = v),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),

          // 4. Detailed Feedback Text Box
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.lg),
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
                    Text(
                      'Write your review',
                      style: AppTypography.titleSmall.copyWith(
                        color: AppColors.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Optional',
                      style: AppTypography.bodySmall.copyWith(color: AppColors.outline),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),
                Container(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(AppRadius.md),
                  ),
                  child: Column(
                    children: [
                      TextField(
                        controller: _reviewController,
                        maxLines: 4,
                        maxLength: 1000,
                        onChanged: (_) => setState(() {}),
                        decoration: InputDecoration(
                          counterText: '',
                          hintText:
                              'Describe your stay, sea view room experience, buffet breakfast, or tips for future travelers...',
                          hintStyle: AppTypography.bodyMedium.copyWith(color: AppColors.outline),
                          border: InputBorder.none,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.xs),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              _buildPillTag('+ Balcony View', () => _addTag('The balcony view of the sea was splendid!')),
                              const SizedBox(width: AppSpacing.xxs),
                              _buildPillTag('+ Puri Temple', () => _addTag('Close proximity to Jagannath Temple.')),
                            ],
                          ),
                          Text(
                            '${_reviewController.text.length} / 1000',
                            style: AppTypography.bodySmall.copyWith(
                              color: AppColors.outline,
                              fontSize: 11,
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
          const SizedBox(height: AppSpacing.md),

          // 5. Add Photos Section
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.lg),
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
                        Text(
                          'Add photos & videos',
                          style: AppTypography.titleSmall.copyWith(
                            color: AppColors.onSurface,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceContainerHigh,
                            borderRadius: BorderRadius.circular(AppRadius.pill),
                          ),
                          child: Text(
                            'Up to 5 photos',
                            style: AppTypography.labelSmall.copyWith(fontSize: 10),
                          ),
                        ),
                      ],
                    ),
                    const Icon(Icons.add_photo_alternate_rounded, color: AppColors.outline),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
                Row(
                  children: [
                    ..._photos.map((label) {
                      return Container(
                        width: 80,
                        height: 80,
                        margin: const EdgeInsets.only(right: AppSpacing.xs),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainer,
                          borderRadius: BorderRadius.circular(AppRadius.md),
                        ),
                        child: Stack(
                          children: [
                            Center(
                              child: Icon(
                                label == 'Balcony' ? Icons.deck_rounded : Icons.bedroom_parent_rounded,
                                color: AppColors.primary,
                                size: 30,
                              ),
                            ),
                            Positioned(
                              top: 4,
                              right: 4,
                              child: InkWell(
                                onTap: () => setState(() => _photos.remove(label)),
                                child: Container(
                                  padding: const EdgeInsets.all(2),
                                  decoration: const BoxDecoration(
                                    color: Colors.black54,
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.close, size: 14, color: Colors.white),
                                ),
                              ),
                            ),
                            Positioned(
                              bottom: 4,
                              left: 6,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                                decoration: BoxDecoration(
                                  color: Colors.black45,
                                  borderRadius: BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Text(
                                  label,
                                  style: const TextStyle(color: Colors.white, fontSize: 9),
                                ),
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                    if (_photos.length < 5)
                      InkWell(
                        onTap: () {
                          setState(() {
                            _photos.add('Photo ${_photos.length + 1}');
                          });
                        },
                        borderRadius: BorderRadius.circular(AppRadius.md),
                        child: Container(
                          width: 80,
                          height: 80,
                          decoration: BoxDecoration(
                            color: AppColors.surfaceContainerLow,
                            borderRadius: BorderRadius.circular(AppRadius.md),
                            border: Border.all(
                              color: AppColors.outlineVariant,
                              style: BorderStyle.solid,
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.add_a_photo_outlined, color: AppColors.primary, size: 24),
                              const SizedBox(height: 2),
                              Text(
                                '+ Add photo',
                                style: AppTypography.labelSmall.copyWith(
                                  color: AppColors.primary,
                                  fontSize: 10,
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
          const SizedBox(height: AppSpacing.md),

          // 6. Public Review Notice & Trust Chip
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: const BoxDecoration(
                    color: AppColors.primaryFixed,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.verified_rounded, color: AppColors.primaryDark, size: 18),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Posting publicly as Rajesh M.',
                        style: AppTypography.labelMedium.copyWith(
                          color: AppColors.onSurface,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      Text(
                        'Verified Guest Stay • Marine Drive, Puri',
                        style: AppTypography.bodySmall.copyWith(
                          color: AppColors.outline,
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.lock_open_rounded, size: 18, color: AppColors.outline),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.lg),

          // 7. Submit CTA Button
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: AppColors.onPrimary,
              minimumSize: const Size.fromHeight(52),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
            ),
            onPressed: _isSubmitting ? null : _submitReview,
            child: _isSubmitting
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.onPrimary),
                  )
                : Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Submit Review',
                        style: AppTypography.labelLarge.copyWith(
                          color: AppColors.onPrimary,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.loyalty,
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.stars_rounded, size: 14, color: Colors.white),
                            const SizedBox(width: 2),
                            Text(
                              '+50 Coins',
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
          ),
          const SizedBox(height: 6),
          Center(
            child: Text(
              'Coins will be credited instantly to your BharatPerks wallet.',
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.outline,
                fontSize: 11,
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
        ],
      ),
    );
  }

  Widget _buildAmenityRatingRow({
    required String title,
    required String tag,
    required int current,
    required ValueChanged<int> onChanged,
  }) {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              title,
              style: AppTypography.bodyMedium.copyWith(
                color: AppColors.onSurface,
                fontWeight: FontWeight.w600,
              ),
            ),
            Text(
              tag,
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: List.generate(5, (i) {
                final starNum = i + 1;
                return InkWell(
                  onTap: () => onChanged(starNum),
                  child: Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: Icon(
                      starNum <= current ? Icons.star_rounded : Icons.star_outline_rounded,
                      color: AppColors.loyalty,
                      size: 24,
                    ),
                  ),
                );
              }),
            ),
            Text(
              '$current/5',
              style: AppTypography.labelMedium.copyWith(color: AppColors.outline),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildPillTag(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainer,
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Text(
          label,
          style: AppTypography.labelSmall.copyWith(
            color: AppColors.onSurfaceVariant,
            fontSize: 11,
          ),
        ),
      ),
    );
  }
}
