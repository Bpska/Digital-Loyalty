import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Screen 15 — Trip Details
/// Full booking detail: QR fast-track check-in, itinerary, price summary,
/// hotel location & contacts, and post-stay actions.
final class TripDetailsScreen extends StatefulWidget {
  final String tripId;

  const TripDetailsScreen({
    super.key,
    this.tripId = 'KR-24-10582',
  });

  @override
  State<TripDetailsScreen> createState() => _TripDetailsScreenState();
}

final class _TripDetailsScreenState extends State<TripDetailsScreen> {
  bool _isCopied = false;

  void _copyRef() {
    Clipboard.setData(ClipboardData(text: widget.tripId));
    setState(() => _isCopied = true);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.onBackground,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
        content: const Row(
          children: [
            Icon(Icons.check_circle, color: AppColors.success, size: 16),
            SizedBox(width: 8),
            Text('Booking ID copied!',
                style: TextStyle(color: Colors.white, fontSize: 13)),
          ],
        ),
        duration: const Duration(seconds: 2),
      ),
    );
    Future.delayed(
      const Duration(seconds: 3),
      () {
        if (mounted) setState(() => _isCopied = false);
      },
    );
  }

  // ── Booking Hero Card ─────────────────────────────────────────────────────

  Widget _buildHeroCard() {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          // ambient hotel image
          Stack(
            children: [
              SizedBox(
                height: 176,
                width: double.infinity,
                child: Image.network(
                  'https://lh3.googleusercontent.com/aida-public/AB6AXuAMQXpwgZJ4iMwn2qznBvW-EZpPu1w9gSKTDo-Pyct90folmMRuYIaHqPMd0XXjnQCxg2rSe1ypuL64GibmoonL99z3NC54KU1sf9cZESf2D5uX7Z1W8lLGIY-dJ3bOP8uSDojrZgDnsYhFHgTZOMFjqK2KoUooxJoYE09JmvUd_GoT8AWa1tnoLCEquoGq9NxGc8fW1SDmg3mBg15Uf24ZNQApJ9RxkGg9aHW2ifrEJbmJWmeuale2aA',
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    color: AppColors.surfaceContainer,
                    child: const Center(
                      child: Icon(Icons.hotel_outlined,
                          size: 48, color: AppColors.onSurfaceVariant),
                    ),
                  ),
                ),
              ),
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.transparent,
                        AppColors.surfaceContainerLowest.withValues(alpha: 0.4),
                        AppColors.surfaceContainerLowest,
                      ],
                    ),
                  ),
                ),
              ),
              Positioned(
                top: AppSpacing.sm,
                right: AppSpacing.sm,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primaryContainer.withValues(alpha: 0.90),
                    borderRadius: AppRadius.pillBorder,
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.check_circle,
                          size: 13, color: AppColors.onPrimary),
                      const SizedBox(width: 4),
                      Text('Confirmed',
                          style: AppTypography.labelSmall
                              .copyWith(color: AppColors.onPrimary)),
                    ],
                  ),
                ),
              ),
            ],
          ),
          // card info
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // stars
                Row(
                  children: [
                    ...List.generate(
                      4,
                      (_) => const Icon(Icons.star,
                          size: 16, color: AppColors.loyalty),
                    ),
                    const SizedBox(width: 6),
                    Text('4-Star Premium',
                        style: AppTypography.labelSmall
                            .copyWith(color: AppColors.onSurfaceVariant)),
                  ],
                ),
                const SizedBox(height: 4),
                Text('Hotel Kalinga Residency',
                    style: AppTypography.headlineMedium),
                Text('Marine Drive, Puri · Golden Beach Front',
                    style: AppTypography.bodyMedium
                        .copyWith(color: AppColors.onSurfaceVariant)),
                const SizedBox(height: AppSpacing.md),
                // booking reference chip
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.sm, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('BOOKING REFERENCE',
                                style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onSurfaceVariant)),
                            const SizedBox(height: 2),
                            Text(widget.tripId,
                                style: AppTypography.titleLarge.copyWith(
                                    color: AppColors.primary,
                                    letterSpacing: 1.2)),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: _copyRef,
                        icon: Icon(
                          _isCopied
                              ? Icons.check
                              : Icons.content_copy_outlined,
                          color: AppColors.primary,
                          size: 20,
                        ),
                        tooltip: 'Copy reference',
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                // dates grid
                Container(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('CHECK-IN',
                                    style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.onSurfaceVariant)),
                                const SizedBox(height: 2),
                                Text('Sat, 18 Oct 2023',
                                    style: AppTypography.labelLarge),
                                Text('From 12:00 PM',
                                    style: AppTypography.bodySmall.copyWith(
                                        color: AppColors.onSurfaceVariant)),
                              ],
                            ),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('CHECK-OUT',
                                    style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.onSurfaceVariant)),
                                const SizedBox(height: 2),
                                Text('Mon, 20 Oct 2023',
                                    style: AppTypography.labelLarge),
                                Text('Until 11:00 AM',
                                    style: AppTypography.bodySmall.copyWith(
                                        color: AppColors.onSurfaceVariant)),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          _infoChip(Icons.night_shelter_outlined, '2 Nights'),
                          const SizedBox(width: 8),
                          _infoChip(Icons.person_outline, '2 Adults'),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                // room spec
                Container(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color:
                              AppColors.primaryContainer.withValues(alpha: 0.12),
                          borderRadius: AppRadius.cardBorder,
                        ),
                        child: const Icon(Icons.king_bed_outlined,
                            color: AppColors.primary, size: 22),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Deluxe Sea-Facing Room',
                                style: AppTypography.titleLarge),
                            Text('1 King Bed · Balcony View',
                                style: AppTypography.bodySmall.copyWith(
                                    color: AppColors.onSurfaceVariant)),
                            const SizedBox(height: 4),
                            Row(
                              children: [
                                const Icon(Icons.restaurant_outlined,
                                    size: 13, color: AppColors.primary),
                                const SizedBox(width: 4),
                                Flexible(
                                  child: Text(
                                    'Complimentary Buffet Breakfast included',
                                    style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.primary,
                                        fontWeight: FontWeight.w600),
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
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoChip(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: AppRadius.pillBorder,
      ),
      child: Row(
        children: [
          Icon(icon, size: 14, color: AppColors.onSurfaceVariant),
          const SizedBox(width: 4),
          Text(label,
              style: AppTypography.labelSmall
                  .copyWith(color: AppColors.onSurfaceVariant)),
        ],
      ),
    );
  }

  // ── QR Fast-Track Card ────────────────────────────────────────────────────

  Widget _buildQrCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 6,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        children: [
          // header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    decoration: const BoxDecoration(
                      color: AppColors.primaryContainer,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.qr_code_scanner,
                        size: 16, color: AppColors.onPrimary),
                  ),
                  const SizedBox(width: 8),
                  Text('Fast-Track Check-in', style: AppTypography.titleLarge),
                ],
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.loyaltyContainer.withValues(alpha: 0.4),
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Text('Offline Ready',
                    style: AppTypography.labelSmall
                        .copyWith(color: AppColors.onLoyaltyContainer)),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          // QR visual
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: AppRadius.cardBorder,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.06),
                  blurRadius: 8,
                ),
              ],
            ),
            child: const _QrPlaceholder(),
          ),
          const SizedBox(height: AppSpacing.sm),
          // voucher token
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.cardBorder,
            ),
            child: Text(
              '${widget.tripId}-BP',
              style: AppTypography.titleLarge.copyWith(
                fontFamily: 'monospace',
                letterSpacing: 2,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.wifi_off_outlined,
                  size: 16, color: AppColors.primary),
              const SizedBox(width: 6),
              Text(
                'Works offline • Instant check-in scan at reception',
                style: AppTypography.bodySmall
                    .copyWith(color: AppColors.onSurfaceVariant),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          // wallet & PDF pills
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {},
                    icon: const Icon(
                        Icons.account_balance_wallet_outlined, size: 20),
                    label: const Text('Save to Wallet'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.onSurface,
                      side: BorderSide.none,
                      backgroundColor: AppColors.surfaceContainer,
                      shape: RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {},
                    icon: const Icon(Icons.picture_as_pdf_outlined, size: 20),
                    label: const Text('Download PDF'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.onSurface,
                      side: BorderSide.none,
                      backgroundColor: AppColors.surfaceContainer,
                      shape: RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Loyalty Perk ──────────────────────────────────────────────────────────

  Widget _buildLoyaltyPerk() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 6,
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: const BoxDecoration(
              color: AppColors.loyalty,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.monetization_on,
                color: AppColors.onLoyalty, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('+260 BharatPerks Coins',
                        style: AppTypography.labelLarge.copyWith(
                            color: AppColors.onLoyaltyContainer,
                            fontWeight: FontWeight.bold)),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.loyalty,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text('Gold 2x',
                          style: AppTypography.labelSmall
                              .copyWith(color: AppColors.onLoyalty)),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Will credit automatically upon front desk check-out confirmation. Redeemable across 1,200+ partner stays.',
                  style: AppTypography.bodySmall
                      .copyWith(color: AppColors.onLoyaltyContainer),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── Location Card ─────────────────────────────────────────────────────────

  Widget _buildLocationCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 6,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Location & Front Desk',
                  style: AppTypography.titleLarge),
              Text('120m to Beach',
                  style: AppTypography.labelSmall
                      .copyWith(color: AppColors.primary)),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.location_on_outlined,
                  size: 20, color: AppColors.onSurfaceVariant),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Chakratirtha Road, Marine Drive, Puri, Odisha 752002',
                  style: AppTypography.bodyMedium
                      .copyWith(color: AppColors.onSurfaceVariant),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            height: 48,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.pillBorder,
            ),
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                borderRadius: AppRadius.pillBorder,
                onTap: () {},
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: [
                      const Icon(Icons.call_outlined,
                          size: 20, color: AppColors.primary),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text('+91 6752 224890 (Reception)',
                            style: AppTypography.labelMedium),
                      ),
                      const Icon(Icons.arrow_forward_outlined,
                          size: 18, color: AppColors.onSurfaceVariant),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {},
                    icon: const Icon(Icons.directions_outlined, size: 18),
                    label: const Text('Get Directions'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.onSurface,
                      side: BorderSide.none,
                      backgroundColor: AppColors.surfaceContainerLow,
                      shape: RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {},
                    icon: const Icon(Icons.chat_outlined, size: 18),
                    label: const Text('Message Desk'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.onSurface,
                      side: BorderSide.none,
                      backgroundColor: AppColors.surfaceContainerLow,
                      shape: RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Price Summary ─────────────────────────────────────────────────────────

  Widget _buildPriceSummary() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 6,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Price Summary', style: AppTypography.titleLarge),
          const SizedBox(height: 8),
          _priceRow('2 Nights (₹2,899 / night)', '₹5,798',
              labelColor: AppColors.onSurfaceVariant),
          const SizedBox(height: 4),
          _priceRow('Taxes & Hotel GST (12%)', '₹696',
              labelColor: AppColors.onSurfaceVariant),
          const SizedBox(height: 4),
          _priceRow('BharatPerks Member Savings', '-₹350 (Included)',
              labelColor: AppColors.primary, valueColor: AppColors.primary),
          const SizedBox(height: 8),
          const Divider(height: 1),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Total Paid', style: AppTypography.headlineSmall),
              Text('₹6,494',
                  style: AppTypography.currencyLarge(
                      color: AppColors.primary)),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(Icons.verified_outlined,
                  size: 16, color: AppColors.primary),
              const SizedBox(width: 6),
              Text('Paid via UPI (PhonePe) · 14 Oct, 03:22 PM',
                  style: AppTypography.labelSmall
                      .copyWith(color: AppColors.onSurfaceVariant)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _priceRow(String label, String value,
      {Color? labelColor, Color? valueColor}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label,
            style: AppTypography.bodyMedium
                .copyWith(color: labelColor ?? AppColors.onSurface)),
        Text(value,
            style: AppTypography.bodyMedium
                .copyWith(color: valueColor ?? AppColors.onSurface)),
      ],
    );
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  Widget _buildActions() {
    return Row(
      children: [
        Expanded(
          child: SizedBox(
            height: 48,
            child: OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.edit_calendar_outlined, size: 18),
              label: const Text('Modify dates'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primary,
                side: BorderSide.none,
                backgroundColor: AppColors.surfaceContainer,
                shape: RoundedRectangleBorder(
                    borderRadius: AppRadius.pillBorder),
              ),
            ),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: SizedBox(
            height: 48,
            child: OutlinedButton(
              onPressed: () =>
                  context.push('/hotel/trips/${widget.tripId}/cancel'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.error,
                side: BorderSide.none,
                backgroundColor: AppColors.surfaceContainer,
                shape: RoundedRectangleBorder(
                    borderRadius: AppRadius.pillBorder),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.cancel_outlined, size: 18),
                      const SizedBox(width: 4),
                      Text('Cancel booking',
                          style: AppTypography.labelLarge
                              .copyWith(color: AppColors.error)),
                    ],
                  ),
                  Text('Free till 16 Oct',
                      style: AppTypography.labelSmall
                          .copyWith(color: AppColors.onSurfaceVariant)),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  // ── Post-Stay Card ────────────────────────────────────────────────────────

  Widget _buildPostStayCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Post-Stay & Invoicing', style: AppTypography.titleLarge),
          Text('Available anytime during or after checkout',
              style: AppTypography.bodySmall
                  .copyWith(color: AppColors.onSurfaceVariant)),
          const SizedBox(height: 10),
          _postStayRow(
            icon: Icons.receipt_long_outlined,
            iconBg: AppColors.primaryContainer.withValues(alpha: 0.12),
            iconColor: AppColors.primary,
            title: 'Download Tax Invoice / GST Bill',
            trailing: Icons.download_outlined,
          ),
          const SizedBox(height: 8),
          _postStayRow(
            icon: Icons.rate_review_outlined,
            iconBg: AppColors.loyaltyContainer.withValues(alpha: 0.40),
            iconColor: AppColors.loyalty,
            title: 'Write a Verified Review',
            subtitle: '+50 Coins bonus on review',
            trailing: Icons.navigate_next,
          ),
        ],
      ),
    );
  }

  Widget _postStayRow({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    String? subtitle,
    required IconData trailing,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 4,
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(color: iconBg, shape: BoxShape.circle),
            child: Icon(icon, color: iconColor, size: 18),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTypography.labelMedium),
                if (subtitle != null)
                  Text(subtitle,
                      style: AppTypography.labelSmall
                          .copyWith(color: AppColors.loyalty)),
              ],
            ),
          ),
          Icon(trailing, size: 18, color: AppColors.onSurfaceVariant),
        ],
      ),
    );
  }

  // ── build ─────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.92),
        elevation: 0,
        shadowColor: Colors.black.withValues(alpha: 0.04),
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          color: AppColors.onSurface,
          onPressed: () =>
              context.canPop() ? context.pop() : context.go('/trips'),
        ),
        title: Text('Trip Details', style: AppTypography.headlineSmall),
        actions: [
          IconButton(
            icon: const Icon(Icons.more_vert),
            color: AppColors.onSurfaceVariant,
            onPressed: () {},
          ),
          Container(
            width: 32,
            height: 32,
            margin: const EdgeInsets.only(right: 8),
            decoration: const BoxDecoration(
              color: AppColors.primary,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.person_outlined,
                color: AppColors.onPrimary, size: 18),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.screenMargin, vertical: AppSpacing.xs),
        child: Column(
          children: [
            _buildHeroCard(),
            const SizedBox(height: AppSpacing.md),
            _buildQrCard(),
            const SizedBox(height: AppSpacing.md),
            _buildLoyaltyPerk(),
            const SizedBox(height: AppSpacing.md),
            _buildLocationCard(),
            const SizedBox(height: AppSpacing.md),
            _buildPriceSummary(),
            const SizedBox(height: AppSpacing.md),
            _buildActions(),
            const SizedBox(height: AppSpacing.md),
            _buildPostStayCard(),
            const SizedBox(height: AppSpacing.md),
            Center(
              child: RichText(
                textAlign: TextAlign.center,
                text: TextSpan(
                  style: AppTypography.bodySmall
                      .copyWith(color: AppColors.onSurfaceVariant),
                  children: [
                    const TextSpan(
                        text: 'Need assistance with this reservation? '),
                    TextSpan(
                      text: 'BharatPerks 24/7 Concierge',
                      style: TextStyle(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w600,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.xl),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// QR Placeholder widget
// ─────────────────────────────────────────────────────────────────────────────

final class _QrPlaceholder extends StatelessWidget {
  const _QrPlaceholder();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 176,
      height: 176,
      child: CustomPaint(painter: _QrPainter()),
    );
  }
}

final class _QrPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final fg = Paint()
      ..color = AppColors.onSurface
      ..style = PaintingStyle.fill;
    final white = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;
    final teal = Paint()
      ..color = AppColors.primaryContainer
      ..style = PaintingStyle.fill;

    final s = size.width / 160;

    void r(double x, double y, double w, double h,
        {Paint? p, double rx = 0}) {
      final paint = p ?? fg;
      if (rx > 0) {
        canvas.drawRRect(
          RRect.fromLTRBR(
              x * s, y * s, (x + w) * s, (y + h) * s, Radius.circular(rx * s)),
          paint,
        );
      } else {
        canvas.drawRect(
            Rect.fromLTWH(x * s, y * s, w * s, h * s), paint);
      }
    }

    // corner alignment blocks
    r(10, 10, 40, 40, rx: 4);
    r(18, 18, 24, 24, p: white, rx: 2);
    r(22, 22, 16, 16, rx: 2);

    r(110, 10, 40, 40, rx: 4);
    r(118, 18, 24, 24, p: white, rx: 2);
    r(122, 22, 16, 16, rx: 2);

    r(10, 110, 40, 40, rx: 4);
    r(18, 118, 24, 24, p: white, rx: 2);
    r(22, 122, 16, 16, rx: 2);

    // data dots
    for (final d in const [
      [60.0, 14, 8, 8], [74, 14, 8, 16], [88, 20, 12, 8],
      [58, 32, 16, 8], [82, 36, 18, 8], [14, 60, 14, 8],
      [36, 58, 8, 18], [14, 80, 20, 8], [42, 86, 8, 12],
      [110, 60, 16, 8], [134, 60, 16, 12], [116, 80, 12, 18],
      [136, 82, 14, 8], [60, 110, 14, 8], [82, 110, 18, 8],
      [58, 126, 24, 8], [90, 126, 12, 14], [68, 142, 10, 8],
      [110, 110, 16, 10], [134, 116, 16, 8], [118, 132, 24, 8],
      [110, 146, 14, 8], [132, 144, 18, 8],
    ]) {
      r(d[0].toDouble(), d[1].toDouble(), d[2].toDouble(), d[3].toDouble());
    }

    // centre icon
    canvas.drawCircle(
        Offset(80 * s, 80 * s), 18 * s, white);
    canvas.drawCircle(
        Offset(80 * s, 80 * s), 14 * s, teal);

    final icon = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;
    canvas.drawRect(
        Rect.fromLTWH(74 * s, 77 * s, 12 * s, 6 * s), icon);
    canvas.drawRect(
        Rect.fromLTWH(73 * s, 83 * s, 14 * s, 2 * s), icon);
    canvas.drawRect(
        Rect.fromLTWH(73 * s, 74 * s, 4 * s, 3 * s), icon);
  }

  @override
  bool shouldRepaint(covariant CustomPainter _) => false;
}
