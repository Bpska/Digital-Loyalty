import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Screen 04 — My Trips
/// Tabbed view: Upcoming / Completed / Cancelled hotel bookings.
final class MyTripsScreen extends StatefulWidget {
  const MyTripsScreen({super.key});

  @override
  State<MyTripsScreen> createState() => _MyTripsScreenState();
}

final class _MyTripsScreenState extends State<MyTripsScreen> {
  String _activeTab = 'upcoming';

  static const _tabs = [
    ('upcoming', 'Upcoming', 1),
    ('completed', 'Completed', 2),
    ('cancelled', 'Cancelled', 0),
  ];

  // ── tab bar ───────────────────────────────────────────────────────────────

  Widget _buildTabBar() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: AppSpacing.screenMargin),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: AppRadius.pillBorder,
      ),
      child: Row(
        children: _tabs.map((tab) {
          final key = tab.$1;
          final label = tab.$2;
          final count = tab.$3;
          final isActive = _activeTab == key;
          return Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTab = key),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding:
                    const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                decoration: BoxDecoration(
                  color: isActive ? AppColors.primary : Colors.transparent,
                  borderRadius: AppRadius.pillBorder,
                  boxShadow: isActive
                      ? [
                          BoxShadow(
                            color: AppColors.primary.withValues(alpha: 0.25),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      label,
                      style: AppTypography.labelMedium.copyWith(
                        color: isActive
                            ? AppColors.onPrimary
                            : AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 5, vertical: 1),
                      decoration: BoxDecoration(
                        color: isActive
                            ? AppColors.onPrimary.withValues(alpha: 0.20)
                            : AppColors.surfaceContainerHigh,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text(
                        '$count',
                        style: AppTypography.labelSmall.copyWith(
                          color: isActive
                              ? AppColors.onPrimary
                              : AppColors.onSurfaceVariant,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  // ── upcoming view ─────────────────────────────────────────────────────────

  Widget _buildUpcomingView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'NEXT CHECK-IN',
              style: AppTypography.labelMedium.copyWith(
                color: AppColors.onSurfaceVariant,
                letterSpacing: 1.2,
              ),
            ),
            Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: AppRadius.pillBorder,
              ),
              child: Row(
                children: [
                  const Icon(Icons.verified_outlined,
                      size: 14, color: AppColors.primary),
                  const SizedBox(width: 4),
                  Text(
                    'Booking Protected',
                    style: AppTypography.labelSmall
                        .copyWith(color: AppColors.primary),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        _UpcomingTripCard(
          onManage: () => context.push('/hotel/trips/KR-24-10582/cancel'),
          onViewDetails: () => context.push('/trips/KR-24-10582'),
        ),
      ],
    );
  }

  // ── completed view ────────────────────────────────────────────────────────

  Widget _buildCompletedView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Past Stays', style: AppTypography.titleLarge),
            Text(
              'Showing latest',
              style: AppTypography.labelMedium
                  .copyWith(color: AppColors.onSurfaceVariant),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        _CompletedTripCard(
          hotelName: 'Mayfair Heritage Resort, Puri',
          dates: '12 Aug – 14 Aug 2023 · Deluxe Villa',
          amount: '₹8,200',
          coinsEarned: '320',
          imageUrl:
              'https://lh3.googleusercontent.com/aida-public/AB6AXuCa1gVs8jU3AP3oFey_VHb4Z9XVtCRz1aLFY6q_UpdJUgaqeG5tyjjD_9TLh2-uEjUPHg4aCBh_tWGYyeyu02-Hr46IajaBS6D8c6_oIW5O4BaJOyRYml1wIpFo1lgtV7KQ9yr5rHoQF-ljyg9wniHu2MsrupNFvDnrrRvFwC5dATneyDWkWoh27wfMhWiXCe_W-ocaFQRU9mZ203vdlH9Een68Kl-7lGyJmmSPIQ2PsNgAml6X2r0Q2A',
          showWriteReview: true,
        ),
        const SizedBox(height: AppSpacing.md),
        _CompletedTripCard(
          hotelName: 'Ginger Hotel, Bhubaneswar',
          dates: '04 May – 06 May 2023 · Executive Twin',
          amount: '₹4,150',
          coinsEarned: '165',
          imageUrl:
              'https://lh3.googleusercontent.com/aida-public/AB6AXuCLPxvrmplhZdd-GavDHrLC-JlMzZIVr13ZUjPeK3DkF8CpKy78TDnGh7QuLZRZZPvgZjWkztoeF5tbPdzTYOHDMy9zoUjPhxyMdBg-MDGBzSmRCO39qqAIIysEKPytj5JwytC344yBZ2qk_HqnsQ20jnrxn0bBJ-gaLTn6BtyEWrW8LW7lgmQ9psQI73_x00a_53-xfta5lfiREZ5Ebuu8Qm6H9IXgSb8KpN1OJPrh9oenLW5rLMfl5g',
          showWriteReview: false,
        ),
      ],
    );
  }

  // ── cancelled view ────────────────────────────────────────────────────────

  Widget _buildCancelledView() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const SizedBox(height: 40),
        Container(
          width: 64,
          height: 64,
          decoration: const BoxDecoration(
            color: AppColors.surfaceContainer,
            shape: BoxShape.circle,
          ),
          child: const Icon(Icons.event_busy_outlined,
              size: 32, color: AppColors.onSurfaceVariant),
        ),
        const SizedBox(height: 12),
        Text('No cancelled bookings', style: AppTypography.titleLarge),
        const SizedBox(height: 6),
        Text(
          'All your past bookings have been fulfilled\nseamlessly with full BharatPerks assurances.',
          textAlign: TextAlign.center,
          style: AppTypography.bodyMedium
              .copyWith(color: AppColors.onSurfaceVariant),
        ),
      ],
    );
  }

  // ── assurance banner ──────────────────────────────────────────────────────

  Widget _buildAssuranceBanner() {
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 8,
            offset: const Offset(0, 2),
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
            child: const Icon(Icons.shield_rounded,
                color: AppColors.onLoyalty, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'BHARATPERKS STAY ASSURANCE',
                  style: AppTypography.labelMedium.copyWith(
                    color: AppColors.onLoyaltyContainer,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.0,
                  ),
                ),
                const SizedBox(height: 4),
                RichText(
                  text: TextSpan(
                    style: AppTypography.bodyMedium
                        .copyWith(color: AppColors.onLoyaltyContainer),
                    children: const [
                      TextSpan(text: '100% check-in guaranteed or '),
                      TextSpan(
                        text: '2x refund',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                      TextSpan(
                          text: ' credited directly to your BP wallet.'),
                    ],
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Text('T&C Applied',
                        style: AppTypography.labelSmall
                            .copyWith(color: AppColors.loyalty)),
                    Text(' • ',
                        style: AppTypography.labelSmall
                            .copyWith(color: AppColors.loyalty)),
                    const Icon(Icons.support_agent_outlined,
                        size: 13, color: AppColors.loyalty),
                    const SizedBox(width: 3),
                    Text('24x7 Priority Desk Ready',
                        style: AppTypography.labelSmall
                            .copyWith(color: AppColors.loyalty)),
                  ],
                ),
              ],
            ),
          ),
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
              context.canPop() ? context.pop() : context.go('/home'),
        ),
        title: Text('My Trips', style: AppTypography.headlineSmall),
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
      body: Column(
        children: [
          // sticky tabs
          Container(
            color: AppColors.surface,
            padding: const EdgeInsets.only(
                top: AppSpacing.xs, bottom: AppSpacing.sm),
            child: _buildTabBar(),
          ),
          // scrollable content
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin, vertical: AppSpacing.xs),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (_activeTab == 'upcoming') _buildUpcomingView(),
                  if (_activeTab == 'completed') _buildCompletedView(),
                  if (_activeTab == 'cancelled') _buildCancelledView(),
                  const SizedBox(height: AppSpacing.lg),
                  _buildAssuranceBanner(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Private sub-widgets
// ─────────────────────────────────────────────────────────────────────────────

final class _UpcomingTripCard extends StatelessWidget {
  final VoidCallback onManage;
  final VoidCallback onViewDetails;

  const _UpcomingTripCard({
    required this.onManage,
    required this.onViewDetails,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          // hero image with overlays
          Stack(
            children: [
              SizedBox(
                height: 192,
                width: double.infinity,
                child: Image.network(
                  'https://lh3.googleusercontent.com/aida-public/AB6AXuBMKkrTOEzIJsrwltZWyz-zyHatq0z-n5FbvYHrrl0oGYdoSFuJ8glq4j8tU8MTZknT_g3ZkLGIX-TLWgXy6aSfVa7w6-jc3GLGvnjPl_CPD05DttJdFu1Oa-6yMp4xKujG4Tn1jq3gwjArlZFPOlCDgmq0-brbBbTjz2M9VZ9EkzFRLxBpBV8qaX5oHTMk111Va3YkmfoSk1VhMbgxQLegp3hzktrFglODXvSicIa_wQKt4HT6-xOVaQ',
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
                        Colors.black.withValues(alpha: 0.25),
                        Colors.transparent,
                        Colors.black.withValues(alpha: 0.75),
                      ],
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 12,
                left: 12,
                right: 12,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer.withValues(alpha: 0.9),
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.check_circle,
                              size: 14,
                              color: AppColors.onPrimaryContainer),
                          const SizedBox(width: 4),
                          Text(
                            'Confirmed & Assured',
                            style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onPrimaryContainer),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.90),
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text(
                        'Ref: KR-24-10582',
                        style: AppTypography.labelSmall
                            .copyWith(color: AppColors.onSurface),
                      ),
                    ),
                  ],
                ),
              ),
              Positioned(
                bottom: 12,
                left: 12,
                right: 12,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Hotel Kalinga Residency',
                      style: AppTypography.headlineSmall
                          .copyWith(color: Colors.white),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        const Icon(Icons.pin_drop_outlined,
                            size: 13, color: Colors.white70),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            'Chakratirtha Road, Marine Drive, Puri, Odisha',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTypography.bodySmall
                                .copyWith(color: Colors.white70),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          // card body
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              children: [
                // stay details grid
                Container(
                  padding: const EdgeInsets.all(12),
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
                            Row(
                              children: [
                                const Icon(Icons.calendar_today_outlined,
                                    size: 13, color: AppColors.primary),
                                const SizedBox(width: 4),
                                Text(
                                  'Check-in / Check-out',
                                  style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.onSurfaceVariant),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text('Sat, 18 Oct – Mon, 20 Oct',
                                style: AppTypography.labelMedium.copyWith(
                                    fontWeight: FontWeight.w600)),
                            Text('2 Nights',
                                style: AppTypography.bodySmall.copyWith(
                                    color: AppColors.onSurfaceVariant)),
                          ],
                        ),
                      ),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.meeting_room_outlined,
                                    size: 13, color: AppColors.primary),
                                const SizedBox(width: 4),
                                Text(
                                  'Guest & Room',
                                  style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.onSurfaceVariant),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text('Deluxe Room',
                                style: AppTypography.labelMedium.copyWith(
                                    fontWeight: FontWeight.w600)),
                            Text('2 Adults · Free Breakfast',
                                style: AppTypography.bodySmall.copyWith(
                                    color: AppColors.onSurfaceVariant)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                // cancellation notice
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainer,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.verified_user_outlined,
                          size: 18, color: AppColors.primary),
                      const SizedBox(width: 8),
                      Flexible(
                        child: RichText(
                          text: TextSpan(
                            style: AppTypography.bodySmall.copyWith(
                                color: AppColors.onSurfaceVariant),
                            children: const [
                              TextSpan(
                                text: 'Free cancellation',
                                style: TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.onSurface),
                              ),
                              TextSpan(text: ' till 16 Oct, 11:59 PM'),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                // price & coins row
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Total Paid',
                          style: AppTypography.bodySmall
                              .copyWith(color: AppColors.onSurfaceVariant),
                        ),
                        Text('₹6,494',
                            style: AppTypography.currencyLarge()),
                        Row(
                          children: [
                            const Icon(
                                Icons.account_balance_wallet_outlined,
                                size: 13,
                                color: AppColors.primary),
                            const SizedBox(width: 4),
                            Text('Paid via UPI',
                                style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onSurfaceVariant)),
                          ],
                        ),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: AppColors.loyaltyContainer,
                            borderRadius: AppRadius.pillBorder,
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.monetization_on,
                                  size: 17, color: AppColors.loyalty),
                              const SizedBox(width: 6),
                              Text('+260 BP Coins',
                                  style: AppTypography.labelMedium.copyWith(
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.onLoyaltyContainer)),
                            ],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text('Credit upon checkout',
                            style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant)),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                // action buttons
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: onViewDetails,
                    icon: const Icon(Icons.qr_code_2, size: 20),
                    label: const Text('View Voucher & QR'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryContainer,
                      foregroundColor: AppColors.onPrimaryContainer,
                      shape: RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder),
                      elevation: 0,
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
                          icon: const Icon(Icons.near_me_outlined, size: 18),
                          label: const Text('Directions'),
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
                        child: OutlinedButton.icon(
                          onPressed: onManage,
                          icon: const Icon(Icons.tune_outlined, size: 18),
                          label: const Text('Manage'),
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
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────

final class _CompletedTripCard extends StatelessWidget {
  final String hotelName;
  final String dates;
  final String amount;
  final String coinsEarned;
  final String imageUrl;
  final bool showWriteReview;

  const _CompletedTripCard({
    required this.hotelName,
    required this.dates,
    required this.amount,
    required this.coinsEarned,
    required this.imageUrl,
    required this.showWriteReview,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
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
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    width: 140,
                    height: 136,
                    child: Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: AppColors.surfaceContainer,
                        child: const Center(
                          child: Icon(Icons.hotel_outlined,
                              size: 36,
                              color: AppColors.onSurfaceVariant),
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceContainerHighest,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text('Completed',
                          style: AppTypography.labelSmall.copyWith(
                              color: AppColors.onSurfaceVariant)),
                    ),
                  ),
                ],
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        hotelName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTypography.titleLarge,
                      ),
                      const SizedBox(height: 2),
                      Text(dates,
                          style: AppTypography.bodySmall.copyWith(
                              color: AppColors.onSurfaceVariant)),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainerLow,
                          borderRadius: AppRadius.cardBorder,
                        ),
                        child: Row(
                          mainAxisAlignment:
                              MainAxisAlignment.spaceBetween,
                          children: [
                            Text(amount,
                                style: AppTypography.currencyMedium()),
                            Row(
                              children: [
                                const Icon(Icons.monetization_on,
                                    size: 13, color: AppColors.loyalty),
                                const SizedBox(width: 4),
                                Text(
                                  'Earned $coinsEarned Coins',
                                  style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.loyalty,
                                      fontWeight: FontWeight.w600),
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
            ],
          ),
          // action row
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            color: AppColors.surfaceContainerLow.withValues(alpha: 0.5),
            child: Row(
              children: [
                if (showWriteReview)
                  TextButton.icon(
                    onPressed: () {},
                    icon: const Icon(Icons.rate_review_outlined, size: 18),
                    label: const Text('Write Review'),
                    style: TextButton.styleFrom(
                      foregroundColor: AppColors.primary,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 4),
                    ),
                  ),
                if (showWriteReview) const Spacer(),
                TextButton.icon(
                  onPressed: () {},
                  icon: const Icon(Icons.receipt_long_outlined, size: 18),
                  label: const Text('Invoice'),
                  style: TextButton.styleFrom(
                    foregroundColor: AppColors.onSurfaceVariant,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 4),
                  ),
                ),
                if (!showWriteReview) const Spacer(),
                ElevatedButton.icon(
                  onPressed: () => context.push('/hotel/search'),
                  icon: const Icon(Icons.replay_outlined, size: 18),
                  label: const Text('Rebook'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: AppColors.onPrimary,
                    shape: RoundedRectangleBorder(
                        borderRadius: AppRadius.pillBorder),
                    padding: const EdgeInsets.symmetric(
                        horizontal: 16, vertical: 8),
                    elevation: 0,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
