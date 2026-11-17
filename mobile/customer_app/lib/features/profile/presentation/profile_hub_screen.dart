import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';

/// Screen 53 — Profile Hub
/// High-density user profile overview featuring tier status,
/// engagement metrics, milestone progress, quick activity links,
/// preferences, support shortcuts, and logout.
final class ProfileHubScreen extends ConsumerStatefulWidget {
  const ProfileHubScreen({super.key});

  @override
  ConsumerState<ProfileHubScreen> createState() => _ProfileHubScreenState();
}

final class _ProfileHubScreenState extends ConsumerState<ProfileHubScreen> {
  void _confirmLogout() {
    showDialog<void>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.cardBorder),
        backgroundColor: AppColors.surfaceContainerLowest,
        title: Text('Log out of BharatPerks?', style: AppTypography.titleLarge),
        content: Text(
          'You will need to verify your phone number via OTP to log in again.',
          style: AppTypography.bodyMedium.copyWith(color: AppColors.onSurfaceVariant),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(),
            child: Text('Cancel', style: AppTypography.labelLarge.copyWith(color: AppColors.onSurfaceVariant)),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.of(dialogCtx).pop();
              try {
                await ref.read(sessionControllerProvider.notifier).logout();
              } catch (_) {}
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Logged out successfully'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
                context.go('/login');
              }
            },
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.error,
              foregroundColor: AppColors.onError,
            ),
            child: const Text('Log out'),
          ),
        ],
      ),
    );
  }

  // ── Top Profile Card ──────────────────────────────────────────────────────

  Widget _buildProfileCard(CustomerProfile? profile, int totalVisits, int totalPoints, int rewardsCount) {
    dynamic sessionUser;
    try {
      sessionUser = ref.watch(sessionControllerProvider).value?.user;
    } catch (_) {}
    
    final userName = (profile?.name.isNotEmpty == true)
        ? profile!.name
        : (sessionUser?.name != null && (sessionUser.name as String).isNotEmpty)
            ? (sessionUser.name as String)
            : 'Member';
    final userPhone = (profile?.phone.isNotEmpty == true)
        ? profile!.phone
        : (sessionUser?.phone != null && (sessionUser.phone as String).isNotEmpty)
            ? (sessionUser.phone as String)
            : '';
    final avatarUrl = profile?.avatarUrl;
    final initialParts = userName.trim().split(' ');
    final initial = initialParts.length >= 2
        ? '${initialParts[0][0]}${initialParts[1][0]}'.toUpperCase()
        : userName.substring(0, userName.length >= 2 ? 2 : 1).toUpperCase();

    final tier = totalVisits >= 10 ? 'Platinum' : totalVisits >= 5 ? 'Gold' : totalVisits >= 2 ? 'Silver' : 'Bronze';

    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          // Ambient teal glow
          Positioned(
            right: -24,
            top: -24,
            child: Container(
              width: 120,
              height: 120,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primaryFixed.withValues(alpha: 0.35),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Avatar with verified badge
                    Stack(
                      children: [
                        Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.primaryContainer,
                            border: Border.all(color: AppColors.primaryFixed, width: 2),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: (avatarUrl != null && avatarUrl.isNotEmpty)
                              ? AppNetworkImage(
                                  imageUrl: avatarUrl,
                                  fit: BoxFit.cover,
                                  category: ImageCategory.logo,
                                  placeholder: (_) => Center(
                                    child: Text(
                                      initial,
                                      style: AppTypography.headlineSmall.copyWith(
                                        color: AppColors.primary,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                  errorWidget: (_) => Center(
                                    child: Text(
                                      initial,
                                      style: AppTypography.headlineSmall.copyWith(
                                        color: AppColors.primary,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                )
                              : Center(
                                  child: Text(
                                    initial,
                                    style: AppTypography.headlineSmall.copyWith(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                        ),
                        Positioned(
                          right: 0,
                          bottom: 0,
                          child: Container(
                            width: 20,
                            height: 20,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.primary,
                              border: Border.all(
                                color: AppColors.surfaceContainerLowest,
                                width: 2,
                              ),
                            ),
                            child: const Icon(
                              Icons.check,
                              size: 12,
                              color: AppColors.onPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    // User info
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            userName,
                            style: AppTypography.headlineSmall.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 2),
                          if (userPhone.isNotEmpty)
                            Text(
                              userPhone,
                              style: AppTypography.bodySmall.copyWith(
                                color: AppColors.onSurfaceVariant,
                              ),
                            ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: const BoxDecoration(
                                  color: AppColors.loyaltyContainer,
                                  borderRadius: AppRadius.pillBorder,
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(
                                      Icons.workspace_premium,
                                      size: 14,
                                      color: AppColors.loyalty,
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      '$tier Tier',
                                      style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.onLoyaltyContainer,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.verified_user,
                                    size: 13,
                                    color: AppColors.primary,
                                  ),
                                  const SizedBox(width: 3),
                                  Text(
                                    'Active',
                                    style: AppTypography.labelSmall.copyWith(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    // Edit button
                    OutlinedButton.icon(
                      onPressed: () => context.push('/profile/edit'),
                      icon: const Icon(Icons.edit, size: 15),
                      label: const Text('Edit'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.primary,
                        backgroundColor: AppColors.surfaceContainer,
                        side: BorderSide.none,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        shape: const RoundedRectangleBorder(
                          borderRadius: AppRadius.pillBorder,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                // Stats row
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
                  decoration: const BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          children: [
                            Text(
                              '$totalVisits',
                              style: AppTypography.currencyLarge(),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Visits',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        height: 32,
                        width: 1,
                        color: AppColors.surfaceContainerHigh,
                      ),
                      Expanded(
                        child: Column(
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(
                                  Icons.stars,
                                  size: 18,
                                  color: AppColors.loyalty,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  '$totalPoints',
                                  style: AppTypography.currencyLarge(
                                    color: AppColors.loyalty,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Points',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.loyalty,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        height: 32,
                        width: 1,
                        color: AppColors.surfaceContainerHigh,
                      ),
                      Expanded(
                        child: Column(
                          children: [
                            Text(
                              '$rewardsCount',
                              style: AppTypography.currencyLarge(),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Rewards',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant,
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
          ),
        ],
      ),
    );
  }

  // ── Milestone Card ────────────────────────────────────────────────────────

  Widget _buildMilestoneCard(int points) {
    const goal = 1500;
    final progress = (points / goal).clamp(0.0, 1.0);
    final remaining = (goal - points).clamp(0, goal);
    final percentage = (progress * 100).toInt();

    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppColors.loyaltyContainer.withValues(alpha: 0.4),
            AppColors.surfaceContainerLowest,
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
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
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.loyaltyContainer,
                    ),
                    child: const Icon(
                      Icons.military_tech,
                      size: 20,
                      color: AppColors.loyalty,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Platinum Milestone',
                        style: AppTypography.titleLarge.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      Text(
                        remaining > 0
                            ? '$remaining pts to unlock Free Lounge & 2x Perks'
                            : 'Platinum perks unlocked!',
                        style: AppTypography.bodySmall.copyWith(
                          color: AppColors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              Text(
                '$percentage%',
                style: AppTypography.labelLarge.copyWith(
                  color: AppColors.loyalty,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Progress bar
          ClipRRect(
            borderRadius: AppRadius.pillBorder,
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 10,
              backgroundColor: AppColors.surfaceContainerHighest,
              valueColor: const AlwaysStoppedAnimation<Color>(AppColors.loyalty),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Current: $points pts',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.onSurfaceVariant,
                ),
              ),
              Text(
                'Goal: $goal pts',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.onSurface,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Nav Group Card ────────────────────────────────────────────────────────

  Widget _buildSection({
    required String title,
    required List<Widget> children,
  }) {
    return Container(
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
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(AppSpacing.md, 14, AppSpacing.md, 6),
            child: Text(
              title.toUpperCase(),
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.onSurfaceVariant,
                letterSpacing: 1.0,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          ...children,
        ],
      ),
    );
  }

  Widget _buildTile({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    required String subtitle,
    Widget? trailingBadge,
    VoidCallback? onTap,
    bool isDanger = false,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: 12,
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: iconBg,
              ),
              child: Icon(icon, size: 20, color: iconColor),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTypography.titleLarge.copyWith(
                      color: isDanger ? AppColors.error : AppColors.onSurface,
                      fontWeight: isDanger ? FontWeight.bold : FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: AppTypography.bodySmall.copyWith(
                      color: isDanger ? AppColors.onSurfaceVariant : AppColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            if (trailingBadge != null) ...[
              trailingBadge,
              const SizedBox(width: 4),
            ],
            Icon(
              isDanger ? Icons.arrow_forward : Icons.chevron_right,
              size: 20,
              color: isDanger ? AppColors.error : AppColors.onSurfaceVariant,
            ),
          ],
        ),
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
        automaticallyImplyLeading: false,
        leading: Navigator.of(context).canPop()
            ? IconButton(
                icon: const Icon(Icons.arrow_back_rounded),
                color: AppColors.onSurfaceVariant,
                onPressed: () => context.pop(),
              )
            : null,
        title: Text(
          'Profile Hub',
          style: AppTypography.headlineMedium.copyWith(fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            color: AppColors.onSurfaceVariant,
            tooltip: 'Notifications',
            onPressed: () => context.push('/notifications'),
          ),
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
      body: Consumer(
        builder: (context, ref, _) {
          final profileAsync = ref.watch(profileControllerProvider);
          final dashboardAsync = ref.watch(dashboardControllerProvider);

          return profileAsync.when(
            loading: () => const Center(
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 60),
                child: CircularProgressIndicator(),
              ),
            ),
            error: (err, _) => Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.cloud_off_rounded, size: 48, color: AppColors.outline),
                    const SizedBox(height: 12),
                    Text(
                      'Failed to load profile details',
                      style: AppTypography.titleMedium,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      err.toString().replaceFirst('Exception: ', ''),
                      style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: () => ref.read(profileControllerProvider.notifier).refresh(),
                      icon: const Icon(Icons.refresh, size: 18),
                      label: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            ),
            data: (profile) {
              final dashboard = dashboardAsync.value;
              final totalVisits = dashboard?.recentVisits.length ?? 0;
              final totalPoints = dashboard?.wallets.fold<int>(0, (acc, w) => acc + w.points) ?? 0;
              final rewardsCount = dashboard?.rewards.length ?? 0;

              return RefreshIndicator(
                onRefresh: () async {
                  await Future.wait([
                    ref.read(profileControllerProvider.notifier).refresh(),
                    ref.read(dashboardControllerProvider.notifier).refresh(),
                  ]);
                },
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(AppSpacing.screenMargin),
                  child: Column(
                    children: [
                      // Top Profile Card
                      _buildProfileCard(profile, totalVisits, totalPoints, rewardsCount),
                      const SizedBox(height: AppSpacing.md),
                      // Milestone Card
                      _buildMilestoneCard(totalPoints),
                      const SizedBox(height: AppSpacing.md),
                      // Section 1: Activity & Perks
                      _buildSection(
                        title: 'Activity & Perks',
                        children: [
                          _buildTile(
                            icon: Icons.hotel_outlined,
                            iconBg: AppColors.primaryFixed.withValues(alpha: 0.4),
                            iconColor: AppColors.primary,
                            title: 'My trips',
                            subtitle: 'View hotel bookings',
                            onTap: () => context.push('/trips'),
                          ),
                          _buildTile(
                            icon: Icons.receipt_long_outlined,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'My orders',
                            subtitle: 'Bills and dine-in sessions',
                            onTap: () => context.push('/activity'),
                          ),
                          _buildTile(
                            icon: Icons.bookmark_border,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'Nearby businesses',
                            subtitle: 'Explore active local stores',
                            onTap: () => context.push('/lane-map'),
                          ),
                          _buildTile(
                            icon: Icons.redeem_outlined,
                            iconBg: AppColors.loyaltyContainer.withValues(alpha: 0.5),
                            iconColor: AppColors.loyalty,
                            title: 'Rewards & Coupons',
                            subtitle: '$rewardsCount active rewards available',
                            onTap: () => context.push('/rewards'),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.md),
                      // Section 2: Preferences
                      _buildSection(
                        title: 'Preferences',
                        children: [
                          _buildTile(
                            icon: Icons.notifications_active_outlined,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'Notifications',
                            subtitle: 'Alerts, deals & order updates',
                            onTap: () => context.push('/notifications'),
                          ),
                          _buildTile(
                            icon: Icons.translate,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'Language',
                            subtitle: 'English (IN)',
                            trailingBadge: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: const BoxDecoration(
                                color: AppColors.primaryContainer,
                                borderRadius: AppRadius.pillBorder,
                              ),
                              child: Text(
                                'English',
                                style: AppTypography.labelSmall.copyWith(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            onTap: () => context.push('/settings'),
                          ),
                          _buildTile(
                            icon: Icons.shield_outlined,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'Privacy & security',
                            subtitle: 'Biometrics, data sharing & account',
                            onTap: () => context.push('/settings/privacy'),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.md),
                      // Section 3: Support & App
                      _buildSection(
                        title: 'Support & App',
                        children: [
                          _buildTile(
                            icon: Icons.support_agent_outlined,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'Help & support',
                            subtitle: 'Support chat & ticket FAQs',
                            onTap: () => context.push('/support'),
                          ),
                          _buildTile(
                            icon: Icons.info_outline,
                            iconBg: AppColors.surfaceContainer,
                            iconColor: AppColors.onSurfaceVariant,
                            title: 'About HeyLane',
                            subtitle: 'Terms of service & licenses',
                            trailingBadge: Text(
                              'v2.4.1',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.onSurfaceVariant,
                              ),
                            ),
                            onTap: () {},
                          ),
                          _buildTile(
                            icon: Icons.logout,
                            iconBg: AppColors.errorContainer,
                            iconColor: AppColors.error,
                            title: 'Log out',
                            subtitle: 'Sign out of this account',
                            isDanger: true,
                            onTap: _confirmLogout,
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      // Pride badge
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.favorite, size: 16, color: AppColors.primary),
                          const SizedBox(width: 6),
                          Text(
                            'Made for Local Neighborhoods • HeyLane',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.lg),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
