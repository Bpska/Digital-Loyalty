import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';

/// Screen 07 — Delete Account
/// Account termination flow featuring 30-day grace period protection,
/// detailed list of forfeited assets (points, active stamp cards, hotel vouchers, tax invoices),
/// mandatory reason selection, optional feedback, acknowledgment checkbox, and OTP verification trigger.
final class DeleteAccountScreen extends ConsumerStatefulWidget {
  const DeleteAccountScreen({super.key});

  @override
  ConsumerState<DeleteAccountScreen> createState() => _DeleteAccountScreenState();
}

final class _DeleteAccountScreenState extends ConsumerState<DeleteAccountScreen> {
  String _selectedReason = 'moved';
  bool _acknowledged = false;
  final _feedbackController = TextEditingController();

  final List<({String id, String label})> _reasons = const [
    (id: 'moved', label: 'I no longer visit partner outlets / moved away'),
    (id: 'notifications', label: 'Too many notifications / alerts'),
    (id: 'duplicate', label: 'Created a duplicate / another account'),
    (id: 'privacy', label: 'Privacy or security concerns'),
    (id: 'other', label: 'Other reason'),
  ];

  @override
  void dispose() {
    _feedbackController.dispose();
    super.dispose();
  }

  void _handleDelete() {
    if (!_acknowledged) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please check the acknowledgment box before proceeding.'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    showDialog<void>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.cardBorder),
        backgroundColor: AppColors.surfaceContainerLowest,
        title: Row(
          children: [
            const Icon(Icons.security, color: AppColors.error),
            const SizedBox(width: 8),
            Text('Verify Deletion', style: AppTypography.titleLarge),
          ],
        ),
        content: Text(
          'An OTP has been sent to +91 98765 43210. Your 30-day grace period will begin immediately after OTP verification.',
          style: AppTypography.bodyMedium.copyWith(color: AppColors.onSurfaceVariant),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.of(dialogCtx).pop();
              try {
                await ref.read(profileRepositoryProvider).deleteAccount();
                await ref.read(sessionControllerProvider.notifier).logout();
              } catch (_) {}
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Deletion request submitted. Account closed.'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
                context.go('/auth/login');
              }
            },
            style: FilledButton.styleFrom(backgroundColor: AppColors.error),
            child: const Text('Confirm & Log Out'),
          ),
        ],
      ),
    );
  }

  // ── Warning Header ────────────────────────────────────────────────────────

  Widget _buildWarningHeader() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: const BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.errorContainer.withValues(alpha: 0.6),
            ),
            child: const Icon(
              Icons.warning_amber_rounded,
              size: 32,
              color: AppColors.error,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'Are you sure you want to delete your account?',
            textAlign: TextAlign.center,
            style: AppTypography.headlineSmall.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 6),
          Text.rich(
            TextSpan(
              style: AppTypography.bodyMedium.copyWith(color: AppColors.onSurfaceVariant),
              children: [
                const TextSpan(text: 'This will begin the permanent closure of your BharatPerks account for '),
                TextSpan(
                  text: 'Rajesh Mohanty',
                  style: AppTypography.labelLarge.copyWith(color: AppColors.onSurface),
                ),
                const TextSpan(text: ' (+91 98765 43210).'),
              ],
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  // ── Grace Period Card ─────────────────────────────────────────────────────

  Widget _buildGracePeriodCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.primaryFixed.withValues(alpha: 0.25),
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primary,
            ),
            child: const Icon(Icons.schedule, size: 20, color: AppColors.onPrimary),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('30-Day Grace Period', style: AppTypography.titleLarge),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: const BoxDecoration(
                        color: AppColors.primary,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text(
                        'Active Protection',
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.onPrimary,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Your account is scheduled for permanent removal after 30 days. If you change your mind, simply log in before then to cancel the deletion request and restore everything.',
                  style: AppTypography.bodyMedium.copyWith(color: AppColors.onSurfaceVariant),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── What You Will Lose ────────────────────────────────────────────────────

  Widget _buildLossCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('What you will lose immediately', style: AppTypography.titleLarge),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: const BoxDecoration(
                  color: AppColors.offerContainer,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Text(
                  'Irreversible',
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.offer,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Loss item 1: Points
          _lossItem(
            icon: Icons.monetization_on_outlined,
            iconBg: AppColors.loyaltyContainer,
            iconColor: AppColors.loyalty,
            title: '1,240 BharatPerks Points',
            badge: 'Gold Tier',
            badgeBg: AppColors.loyaltyContainer,
            badgeColor: AppColors.onLoyaltyContainer,
            description: 'Forfeited wallet balance, instant merchant cashback, and VIP rewards.',
          ),
          const SizedBox(height: 10),
          // Loss item 2: Stamps
          _lossItem(
            icon: Icons.loyalty_outlined,
            iconBg: AppColors.loyaltyContainer.withValues(alpha: 0.4),
            iconColor: AppColors.loyalty,
            title: 'Masala Brew Café & 3 Active Cards',
            badge: '7/10 stamps',
            badgeBg: AppColors.surfaceContainerHigh,
            badgeColor: AppColors.onSurfaceVariant,
            description: 'Free hand-crafted filter coffee reward expiring soon will be forfeited.',
          ),
          const SizedBox(height: 10),
          // Loss item 3: Hotel
          _lossItem(
            icon: Icons.hotel_outlined,
            iconBg: AppColors.offerContainer,
            iconColor: AppColors.offer,
            title: '1 Upcoming Hotel Booking in Puri',
            badge: 'At Risk',
            badgeBg: AppColors.errorContainer,
            badgeColor: AppColors.error,
            description: 'Express digital check-in privileges and complimentary breakfast pass will terminate.',
          ),
          const SizedBox(height: 10),
          // Loss item 4: Tax history
          _lossItem(
            icon: Icons.receipt_long_outlined,
            iconBg: AppColors.surfaceContainerHigh,
            iconColor: AppColors.onSurfaceVariant,
            title: 'Order History & Tax Invoices',
            badge: null,
            badgeBg: null,
            badgeColor: null,
            description: 'Access to past GST invoices and transaction history across all partner stores.',
          ),
        ],
      ),
    );
  }

  Widget _lossItem({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    String? badge,
    Color? badgeBg,
    Color? badgeColor,
    required String description,
  }) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: const BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(shape: BoxShape.circle, color: iconBg),
            child: Icon(icon, size: 20, color: iconColor),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: AppTypography.titleLarge.copyWith(fontSize: 14),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (badge != null)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: badgeBg ?? AppColors.surfaceContainer,
                          borderRadius: AppRadius.pillBorder,
                        ),
                        child: Text(
                          badge,
                          style: AppTypography.labelSmall.copyWith(
                            color: badgeColor ?? AppColors.onSurfaceVariant,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  description,
                  style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── Reason Selection Card ─────────────────────────────────────────────────

  Widget _buildReasonCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Please tell us why you\'re leaving', style: AppTypography.titleLarge),
              Text(
                'Required',
                style: AppTypography.labelSmall.copyWith(color: AppColors.error),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ..._reasons.map((r) {
            final isSelected = _selectedReason == r.id;
            return GestureDetector(
              onTap: () => setState(() => _selectedReason = r.id),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.surfaceContainerLow : AppColors.surfaceContainerLowest,
                  borderRadius: AppRadius.cardBorder,
                  border: Border.all(
                    color: isSelected ? AppColors.primary : AppColors.divider,
                    width: isSelected ? 1.5 : 1,
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: isSelected ? AppColors.primary : Colors.transparent,
                        border: Border.all(
                          color: isSelected ? AppColors.primary : AppColors.outline,
                          width: 2,
                        ),
                      ),
                      child: isSelected
                          ? const Center(
                              child: SizedBox(
                                width: 8,
                                height: 8,
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            )
                          : null,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        r.label,
                        style: AppTypography.bodyMedium.copyWith(
                          fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),
          const SizedBox(height: 10),
          Text(
            'Tell us how we could have done better (Optional)',
            style: AppTypography.labelMedium.copyWith(color: AppColors.onSurfaceVariant),
          ),
          const SizedBox(height: 6),
          TextField(
            controller: _feedbackController,
            maxLines: 3,
            style: AppTypography.bodyMedium,
            decoration: InputDecoration(
              hintText: 'Share your experience or suggestions for our local partner network...',
              hintStyle: AppTypography.bodyMedium.copyWith(color: AppColors.outline),
              filled: true,
              fillColor: AppColors.surfaceContainerLow,
              border: OutlineInputBorder(
                borderRadius: AppRadius.cardBorder,
                borderSide: BorderSide.none,
              ),
              contentPadding: const EdgeInsets.all(12),
            ),
          ),
        ],
      ),
    );
  }

  // ── Acknowledgment Checkbox ───────────────────────────────────────────────

  Widget _buildAckCard() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Checkbox(
            value: _acknowledged,
            activeColor: AppColors.primary,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
            onChanged: (v) => setState(() => _acknowledged = v ?? false),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _acknowledged = !_acknowledged),
              child: Text(
                'I understand that after 30 days, all my points, vouchers, and rewards cannot be recovered and will be permanently erased.',
                style: AppTypography.bodyMedium.copyWith(color: AppColors.onSurface),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Build ─────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.92),
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          color: AppColors.onSurface,
          onPressed: () => context.canPop() ? context.pop() : context.go('/settings'),
        ),
        title: Text('Delete Account', style: AppTypography.headlineMedium),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.screenMargin),
            child: Container(
              width: 32,
              height: 32,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary,
              ),
              child: const Icon(Icons.person, color: AppColors.onPrimary, size: 18),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.screenMargin),
        child: Column(
          children: [
            _buildWarningHeader(),
            const SizedBox(height: AppSpacing.md),
            _buildGracePeriodCard(),
            const SizedBox(height: AppSpacing.md),
            _buildLossCard(),
            const SizedBox(height: AppSpacing.md),
            _buildReasonCard(),
            const SizedBox(height: AppSpacing.md),
            _buildAckCard(),
            const SizedBox(height: AppSpacing.lg),
            // Actions
            SizedBox(
              width: double.infinity,
              height: 48,
              child: FilledButton.icon(
                onPressed: _handleDelete,
                icon: const Icon(Icons.security, size: 18),
                label: const Text('Verify with OTP and Delete Account'),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.error,
                  foregroundColor: AppColors.onError,
                  shape: const RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
                ),
              ),
            ),
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: OutlinedButton.icon(
                onPressed: () => context.pop(),
                icon: const Icon(Icons.arrow_back, size: 18),
                label: const Text('Keep My Account'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.primary,
                  backgroundColor: AppColors.surfaceContainer,
                  side: BorderSide.none,
                  shape: const RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            // Reassurance Footer
            Container(
              padding: const EdgeInsets.all(12),
              decoration: const BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: AppRadius.cardBorder,
              ),
              child: Row(
                children: [
                  const Icon(Icons.notifications_paused_outlined, size: 20, color: AppColors.loyalty),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Need a temporary break instead? You can simply mute notifications in Settings.',
                      style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
          ],
        ),
      ),
    );
  }
}
