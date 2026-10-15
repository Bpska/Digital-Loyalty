import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Screen 13 — Settings
/// Comprehensive preferences control covering Regional & Display (English/Hindi/Odia,
/// Theme), Push Notifications & WhatsApp channel switches, Quiet Hours (Do Not Disturb),
/// Data & Permissions, Cache clearance, and Account Deletion shortcut.
final class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

final class _SettingsScreenState extends State<SettingsScreen> {
  String _selectedLang = 'en';
  String _selectedTheme = 'system';

  bool _ordersNotif = true;
  bool _rewardsNotif = true;
  bool _offersNotif = true;
  bool _hotelNotif = true;
  bool _whatsAppNotif = true;

  bool _quietHoursEnabled = true;
  String _cacheSize = '14.2 MB';

  void _clearCache() {
    setState(() => _cacheSize = '0.0 MB');
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('App cache cleared successfully! (14.2 MB freed)'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  // ── Account Glance Banner ─────────────────────────────────────────────────

  Widget _buildGlanceBanner() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: const BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primaryFixed.withValues(alpha: 0.4),
            ),
            child: const Icon(Icons.tune, color: AppColors.primary, size: 22),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('Account Preferences', style: AppTypography.titleLarge),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: const BoxDecoration(
                        color: AppColors.loyaltyContainer,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: Text(
                        'PRO',
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.onLoyaltyContainer,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  'Customized for Bhubaneswar & Odisha Zone',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: 10,
            height: 10,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: AppColors.primary,
            ),
          ),
        ],
      ),
    );
  }

  // ── Section 1: Regional & Display ─────────────────────────────────────────

  Widget _buildRegionalSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.translate, size: 20, color: AppColors.primary),
            const SizedBox(width: 8),
            Text('Regional & Display', style: AppTypography.headlineSmall),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        Container(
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
                  Text('Language', style: AppTypography.titleLarge),
                  Text(
                    'Active: ${_selectedLang == 'en' ? 'English' : _selectedLang == 'hi' ? 'Hindi' : 'Odia'}',
                    style: AppTypography.labelSmall.copyWith(color: AppColors.primary),
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                'Choose your preferred display language',
                style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
              ),
              const SizedBox(height: 12),
              // 3 Language Cards
              Row(
                children: [
                  _langCard('en', 'English', 'Default'),
                  const SizedBox(width: 8),
                  _langCard('hi', 'हिन्दी', 'Hindi'),
                  const SizedBox(width: 8),
                  _langCard('or', 'ଓଡ଼ିଆ', 'Regional'),
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              const SizedBox(height: AppSpacing.md),
              // Theme selector
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('App Appearance', style: AppTypography.titleLarge),
                  Text(
                    'Theme sync',
                    style: AppTypography.labelSmall.copyWith(color: AppColors.onSurfaceVariant),
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                'Adjust tone and visual brightness',
                style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(4),
                decoration: const BoxDecoration(
                  color: AppColors.surfaceContainer,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Row(
                  children: [
                    _themeButton('system', Icons.brightness_auto, 'System'),
                    _themeButton('light', Icons.light_mode, 'Light'),
                    _themeButton('dark', Icons.dark_mode, 'Dark'),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _langCard(String code, String title, String subtitle) {
    final isSelected = _selectedLang == code;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedLang = code),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
          decoration: BoxDecoration(
            color: isSelected ? AppColors.primaryFixed : AppColors.surfaceContainer,
            borderRadius: AppRadius.cardBorder,
            border: Border.all(
              color: isSelected ? AppColors.primary : Colors.transparent,
              width: 1.5,
            ),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    title,
                    style: AppTypography.labelLarge.copyWith(
                      fontWeight: FontWeight.bold,
                      color: isSelected ? AppColors.onPrimaryContainer : AppColors.onSurface,
                    ),
                  ),
                  if (isSelected) ...[
                    const SizedBox(width: 4),
                    const Icon(Icons.check_circle, size: 14, color: AppColors.primary),
                  ],
                ],
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: AppTypography.labelSmall.copyWith(
                  color: isSelected ? AppColors.primary : AppColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _themeButton(String theme, IconData icon, String label) {
    final isSelected = _selectedTheme == theme;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedTheme = theme),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isSelected ? AppColors.surfaceContainerLowest : Colors.transparent,
            borderRadius: AppRadius.pillBorder,
            boxShadow: isSelected
                ? [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.05),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ]
                : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: isSelected ? AppColors.primary : AppColors.onSurfaceVariant,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: AppTypography.labelMedium.copyWith(
                  color: isSelected ? AppColors.primary : AppColors.onSurfaceVariant,
                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ── Section 2: Notifications ──────────────────────────────────────────────

  Widget _buildNotificationsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                const Icon(Icons.notifications_active, size: 20, color: AppColors.primary),
                const SizedBox(width: 8),
                Text('Push & Channel Alerts', style: AppTypography.headlineSmall),
              ],
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: const BoxDecoration(
                color: AppColors.loyaltyContainer,
                borderRadius: AppRadius.pillBorder,
              ),
              child: Text(
                '5 Active',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.onLoyaltyContainer,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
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
            children: [
              _buildToggleItem(
                icon: Icons.restaurant,
                iconBg: AppColors.primaryFixed.withValues(alpha: 0.5),
                iconColor: AppColors.primary,
                title: 'Orders',
                tag: 'High Priority',
                tagBg: AppColors.primaryContainer,
                tagColor: AppColors.primary,
                subtitle: 'Real-time dine-in updates, table orders & bill generation',
                value: _ordersNotif,
                onChanged: (v) => setState(() => _ordersNotif = v),
              ),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              _buildToggleItem(
                icon: Icons.stars,
                iconBg: AppColors.loyaltyContainer,
                iconColor: AppColors.loyalty,
                title: 'Rewards & points',
                tag: 'Saffron Perks',
                tagBg: AppColors.loyaltyContainer,
                tagColor: AppColors.onLoyaltyContainer,
                subtitle: 'Coin credits, stamp completions & milestone unlocks',
                value: _rewardsNotif,
                onChanged: (v) => setState(() => _rewardsNotif = v),
              ),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              _buildToggleItem(
                icon: Icons.local_offer_outlined,
                iconBg: AppColors.offerContainer,
                iconColor: AppColors.offer,
                title: 'Offers & discounts',
                tag: 'Daily Deals',
                tagBg: AppColors.offerContainer,
                tagColor: AppColors.offer,
                subtitle: 'Flash deals from nearby partner cafés & restaurants',
                value: _offersNotif,
                onChanged: (v) => setState(() => _offersNotif = v),
              ),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              _buildToggleItem(
                icon: Icons.hotel_outlined,
                iconBg: AppColors.surfaceContainerHigh,
                iconColor: AppColors.onSurface,
                title: 'Hotel bookings',
                subtitle: 'Check-in reminders, offline voucher ready & stay updates',
                value: _hotelNotif,
                onChanged: (v) => setState(() => _hotelNotif = v),
              ),
              const SizedBox(height: 6),
              // WhatsApp alerts channel
              Container(
                padding: const EdgeInsets.all(AppSpacing.sm),
                decoration: BoxDecoration(
                  color: AppColors.primaryFixed.withValues(alpha: 0.25),
                  borderRadius: AppRadius.cardBorder,
                ),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.primary,
                      ),
                      child: const Icon(Icons.chat, size: 20, color: AppColors.onPrimary),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text('WhatsApp Alerts', style: AppTypography.titleLarge),
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: const BoxDecoration(
                                  color: AppColors.primary,
                                  borderRadius: AppRadius.pillBorder,
                                ),
                                child: Text(
                                  'Instant',
                                  style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onPrimary,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Receive digital bills, GST receipts & vouchers via WhatsApp',
                            style: AppTypography.bodySmall.copyWith(
                              color: AppColors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Switch(
                      value: _whatsAppNotif,
                      activeThumbColor: AppColors.primary,
                      onChanged: (v) => setState(() => _whatsAppNotif = v),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildToggleItem({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    String? tag,
    Color? tagBg,
    Color? tagColor,
    required String subtitle,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(shape: BoxShape.circle, color: iconBg),
            child: Icon(icon, size: 20, color: iconColor),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(title, style: AppTypography.titleLarge),
                    if (tag != null) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: tagBg ?? AppColors.surfaceContainer,
                          borderRadius: AppRadius.pillBorder,
                        ),
                        child: Text(
                          tag,
                          style: AppTypography.labelSmall.copyWith(
                            color: tagColor ?? AppColors.onSurfaceVariant,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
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

  // ── Section 3: Do Not Disturb ─────────────────────────────────────────────

  Widget _buildDndSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.bedtime, size: 20, color: AppColors.primary),
            const SizedBox(width: 8),
            Text('Do Not Disturb', style: AppTypography.headlineSmall),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        Container(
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
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.surfaceContainer,
                        ),
                        child: const Icon(Icons.nightlight_round, size: 20, color: AppColors.onSurfaceVariant),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Quiet hours', style: AppTypography.titleLarge),
                          Text(
                            'Mute non-urgent local buzz',
                            style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Switch(
                    value: _quietHoursEnabled,
                    activeThumbColor: AppColors.primary,
                    onChanged: (v) => setState(() => _quietHoursEnabled = v),
                  ),
                ],
              ),
              if (_quietHoursEnabled) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: const BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: AppRadius.cardBorder,
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              const Icon(Icons.schedule, size: 18, color: AppColors.loyalty),
                              const SizedBox(width: 6),
                              Text('Active Window', style: AppTypography.labelLarge),
                            ],
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: const BoxDecoration(
                              color: AppColors.surfaceContainerLowest,
                              borderRadius: AppRadius.pillBorder,
                            ),
                            child: Row(
                              children: [
                                const Icon(Icons.edit, size: 14, color: AppColors.primary),
                                const SizedBox(width: 4),
                                Text(
                                  '10:00 PM – 8:00 AM',
                                  style: AppTypography.labelMedium.copyWith(
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Non-critical promotional notifications will be silenced during this window. Order alerts will still come through.',
                        style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  // ── Section 4: Data & Permissions ─────────────────────────────────────────

  Widget _buildDataSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.security, size: 20, color: AppColors.primary),
            const SizedBox(width: 8),
            Text('Data & Permissions', style: AppTypography.headlineSmall),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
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
            children: [
              // Permissions tile
              Material(
                color: Colors.transparent,
                child: ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8),
                  leading: Container(
                    width: 40,
                    height: 40,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.surfaceContainer,
                    ),
                    child: const Icon(Icons.perm_device_information, size: 20, color: AppColors.primary),
                  ),
                  title: Text('App Permissions', style: AppTypography.titleLarge),
                  subtitle: Text('Camera • Location (GPS)', style: AppTypography.bodySmall),
                  trailing: const Icon(Icons.chevron_right, color: AppColors.onSurfaceVariant),
                  onTap: () {},
                ),
              ),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              // Clear cache
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.surfaceContainer,
                      ),
                      child: const Icon(Icons.cleaning_services, size: 20, color: AppColors.offer),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Clear App Cache', style: AppTypography.titleLarge),
                          Text('Frees temporary merchant images', style: AppTypography.bodySmall),
                        ],
                      ),
                    ),
                    OutlinedButton.icon(
                      onPressed: _clearCache,
                      icon: const Icon(Icons.delete_sweep, size: 16),
                      label: Text(_cacheSize),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.onSurface,
                        backgroundColor: AppColors.surfaceContainerHigh,
                        side: BorderSide.none,
                        shape: const RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(color: AppColors.surfaceContainerHigh, height: 1),
              // Delete Account
              Material(
                color: Colors.transparent,
                child: ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8),
                  leading: Container(
                    width: 40,
                    height: 40,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.errorContainer,
                    ),
                    child: const Icon(Icons.person_remove_outlined, size: 20, color: AppColors.error),
                  ),
                  title: Text(
                    'Delete Account',
                    style: AppTypography.titleLarge.copyWith(color: AppColors.error, fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    'Permanent closure with 30-day grace period',
                    style: AppTypography.bodySmall.copyWith(color: AppColors.onSurfaceVariant),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: AppColors.error),
                  onTap: () => context.push('/settings/delete-account'),
                ),
              ),
            ],
          ),
        ),
      ],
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
          onPressed: () => context.canPop() ? context.pop() : context.go('/profile'),
        ),
        title: Text('Settings', style: AppTypography.headlineMedium),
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
            _buildGlanceBanner(),
            const SizedBox(height: AppSpacing.md),
            _buildRegionalSection(),
            const SizedBox(height: AppSpacing.md),
            _buildNotificationsSection(),
            const SizedBox(height: AppSpacing.md),
            _buildDndSection(),
            const SizedBox(height: AppSpacing.md),
            _buildDataSection(),
            const SizedBox(height: AppSpacing.lg),
            Text(
              'BharatPerks v2.4.1 (Build 412)\nCrafted for Odisha & Indian Neighborhoods',
              textAlign: TextAlign.center,
              style: AppTypography.labelSmall.copyWith(color: AppColors.onSurfaceVariant),
            ),
            const SizedBox(height: AppSpacing.lg),
          ],
        ),
      ),
    );
  }
}
