import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_list.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Profile screen — Pushed from Home avatar, tab bar remains VISIBLE.
/// Specs: design/docs/05-screens.md §16 and design/09-source-reference/V4Me.dc.html
class ProfileScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;

  const ProfileScreen({
    super.key,
    this.scrollController,
  });

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _contactsOn = true;

  static String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty) return '?';
    if (parts.length == 1) return parts[0][0].toUpperCase();
    return '${parts[0][0]}${parts[parts.length - 1][0]}'.toUpperCase();
  }

  static String _maskPhone(String phone) {
    final digits = phone.replaceAll(RegExp(r'\D'), '');
    if (digits.length < 4) return phone;
    final last4 = digits.substring(digits.length - 4);
    return '+91 ••••• •$last4';
  }

  @override
  Widget build(BuildContext context) {
    final profileAsync = ref.watch(profileControllerProvider);
    final dashStream = ref.watch(dashboardResourceProvider);

    final profile = profileAsync.when(
      data: (p) => p,
      loading: () => null,
      error: (_, __) => null,
    );
    final dashboard = dashStream.when(
      data: (s) => s.data,
      loading: () => null,
      error: (_, __) => null,
    );
    final topPadding = MediaQuery.of(context).padding.top;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SingleChildScrollView(
        controller: widget.scrollController,
        physics: const BouncingScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
          20,
          topPadding > 0 ? topPadding + 8 : 59,
          20,
          HeyLaneSpacing.contentBottomPadding, // 128px clears floating tab bar
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // TOP BAR: Back button + Edit link
            _buildTopBar(context),

            const SizedBox(height: 24),

            // USER HEADER: Avatar + Name + Area & Member since
            _buildUserHeader(profile, dashboard),

            const SizedBox(height: 24),

            // 3 STAT TILES: Places visited, Active pass, Vibes shared
            _buildStatTiles(context, profile, dashboard),

            const SizedBox(height: 24),

            // YOUR ACTIVITY
            _buildActivitySection(context),

            const SizedBox(height: 24),

            // SETTINGS
            _buildSettingsSection(context, profile),

            const SizedBox(height: 24),

            // HELP
            _buildHelpSection(context),

            const SizedBox(height: 24),

            // BUSINESS LINK BANNER
            _buildBusinessBanner(context),

            const SizedBox(height: 28),

            // LOG OUT & VERSION FOOTER
            _buildFooter(context),
          ],
        ),
      ),
    );
  }

  // TOP BAR
  Widget _buildTopBar(BuildContext context) {
    return SizedBox(
      height: 48,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Semantics(
            label: 'Back to Home',
            button: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.lightImpact();
                Navigator.of(context).maybePop();
              },
              child: const SizedBox(
                width: 44,
                height: 44,
                child: Center(
                  child: HeyLaneIcon(
                    HeyLaneIconName.uiBack,
                    size: 22,
                    color: HeyLaneColors.ink,
                    semanticLabel: 'Back',
                  ),
                ),
              ),
            ),
          ),
          Semantics(
            label: 'Edit profile',
            button: true,
            child: GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
              },
              child: Container(
                constraints: const BoxConstraints(minHeight: 44, minWidth: 44),
                alignment: Alignment.centerRight,
                child: Text(
                  'Edit',
                  style: HeyLaneType.body(color: HeyLaneColors.emerald).copyWith(
                    fontWeight: FontWeight.w600,
                    fontSize: 15,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // USER HEADER
  Widget _buildUserHeader(profile, dashboard) {
    final name = profile?.name ?? 'Guest';
    final initials = _initials(name);
    final memberSince = profile?.createdAt != null
        ? 'since ${DateFormat('MMM yyyy').format(profile!.createdAt!)}'
        : 'since Nov 2026';

    return Row(
      children: [
        // 76px Avatar with gold outer ring
        Container(
          width: 76,
          height: 76,
          decoration: BoxDecoration(
            color: HeyLaneColors.night,
            shape: BoxShape.circle,
            border: Border.all(color: HeyLaneColors.gold, width: 2.0),
            boxShadow: [
              BoxShadow(
                color: HeyLaneColors.paper,
                blurRadius: 0,
                spreadRadius: 2,
              ),
            ],
          ),
          alignment: Alignment.center,
          child: Text(
            initials,
            style: const TextStyle(
              fontFamily: 'Bricolage Grotesque',
              fontSize: 26,
              fontWeight: FontWeight.w600,
              color: HeyLaneColors.gold,
            ),
          ),
        ),

        const SizedBox(width: 16),

        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                style: HeyLaneType.title2(color: HeyLaneColors.ink).copyWith(
                  fontFamily: 'Bricolage Grotesque',
                  fontWeight: FontWeight.w600,
                  fontSize: 22,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                memberSince,
                style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(
                  fontSize: 13.5,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // 3 STAT TILES
  Widget _buildStatTiles(BuildContext context, profile, dashboard) {
    final visitsCount = dashboard?.recentVisits.length ?? 0;
    final activePasses = dashboard?.wallets
            .where((w) => w.target > 0 && w.points >= w.target)
            .length ??
        0;

    return Row(
      children: [
        Expanded(
          child: _StatTile(
            number: '$visitsCount',
            label: 'Places visited',
            onTap: () {},
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _StatTile(
            number: '$activePasses',
            label: 'Active pass',
            onTap: () {
              Navigator.of(context).maybePop();
            },
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: const _StatTile(
            number: '0',
            label: 'Vibes shared',
            onTap: null,
          ),
        ),
      ],
    );
  }

  // YOUR ACTIVITY
  Widget _buildActivitySection(BuildContext context) {
    return HeyLaneSettingsGroup(
      header: 'YOUR ACTIVITY',
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiBookmark,
          iconColor: HeyLaneColors.gold,
          title: 'Saved places',
          value: '0',
          onTap: () {},
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiCircle,
          iconColor: HeyLaneColors.emerald,
          title: 'Your vibes',
          value: '0',
          onTap: () {
            AppShellController.pushNamed(context, '/vibes');
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiStar,
          iconColor: HeyLaneColors.gold,
          title: 'Points history',
          value: '',
          showDivider: false,
          onTap: () {
            Navigator.of(context).maybePop();
          },
        ),
      ],
    );
  }

  // SETTINGS
  Widget _buildSettingsSection(BuildContext context, profile) {
    return HeyLaneSettingsGroup(
      header: 'SETTINGS',
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiLanguage,
          iconColor: HeyLaneColors.emerald,
          title: 'Language',
          value: _langLabel(ref.watch(localeProvider).languageCode),
          onTap: () {
            _showLanguageDialog(context);
          },
        ),
        _ProfileSwitchRow(
          icon: HeyLaneIconName.uiCircle,
          iconColor: HeyLaneColors.emerald,
          title: 'Contacts on HeyLane',
          value: _contactsOn,
          onChanged: (val) {
            setState(() {
              _contactsOn = val;
            });
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiLocate,
          iconColor: HeyLaneColors.gold,
          title: 'Location',
          value: 'While using',
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Location permission is active while using')),
            );
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiPhone,
          iconColor: HeyLaneColors.emerald,
          title: 'Phone number',
          value: profile != null ? _maskPhone(profile.phone) : '+91 ••••• •4821',
          showDivider: false,
          onTap: () {},
        ),
      ],
    );
  }

  // HELP
  Widget _buildHelpSection(BuildContext context) {
    return HeyLaneSettingsGroup(
      header: 'HELP',
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiHelp,
          iconColor: HeyLaneColors.emerald,
          title: 'Help and support',
          value: '',
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Support: support@heylane.in')),
            );
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiDocument,
          iconColor: HeyLaneColors.emerald,
          title: 'Terms and privacy',
          value: '',
          showDivider: false,
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('HeyLane Terms & Privacy Policy')),
            );
          },
        ),
      ],
    );
  }

  // BUSINESS LINK BANNER
  Widget _buildBusinessBanner(BuildContext context) {
    return Semantics(
      label: 'Run a business? HeyLane Business: billing, chat and passes',
      button: true,
      child: GestureDetector(
        onTap: () {
          HapticFeedback.lightImpact();
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('HeyLane Business portal')),
          );
        },
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: HeyLaneColors.night,
            borderRadius: BorderRadius.circular(22),
            boxShadow: [
              BoxShadow(
                color: HeyLaneColors.night.withValues(alpha: 0.16),
                blurRadius: 16,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.nightSurface,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(
                    HeyLaneIconName.uiShield,
                    size: 18,
                    color: HeyLaneColors.gold,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Run a business?',
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: HeyLaneColors.paper,
                      ),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'HeyLane Business: billing, chat and passes',
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 12.5,
                        color: HeyLaneColors.textMutedOnDark,
                      ),
                    ),
                  ],
                ),
              ),
              const HeyLaneIcon(
                HeyLaneIconName.uiChevronRight,
                size: 16,
                color: HeyLaneColors.gold,
              ),
            ],
          ),
        ),
      ),
    );
  }

  // FOOTER
  Widget _buildFooter(BuildContext context) {
    return Column(
      children: [
        Semantics(
          label: 'Log out',
          button: true,
          child: GestureDetector(
            onTap: () {
              HapticFeedback.mediumImpact();
              _showLogoutDialog(context);
            },
            child: Container(
              constraints: const BoxConstraints(minHeight: 44),
              alignment: Alignment.center,
              child: Text(
                'Log out',
                style: HeyLaneType.body(color: HeyLaneColors.sos).copyWith(
                  fontWeight: FontWeight.w600,
                  fontSize: 15,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          'HeyLane 1.0 · Made in Bhubaneswar',
          style: HeyLaneType.caption(color: HeyLaneColors.ink4).copyWith(
            fontSize: 12,
          ),
        ),
      ],
    );
  }

  static const _langOptions = [
    (code: 'en', label: 'English'),
    (code: 'or', label: 'Odia (ଓଡ଼ିଆ)'),
    (code: 'hi', label: 'Hindi (हिन्दी)'),
  ];

  static String _langLabel(String code) {
    for (final opt in _langOptions) {
      if (opt.code == code) return opt.label;
    }
    return 'English';
  }

  void _showLanguageDialog(BuildContext context) {
    final currentCode = ref.read(localeProvider).languageCode;
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HeyLaneColors.white,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
        title: Text('Select Language', style: HeyLaneType.title3()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: _langOptions.map((opt) => ListTile(
            title: Text(opt.label),
            trailing: currentCode == opt.code
                ? const HeyLaneIcon(HeyLaneIconName.uiCircle, size: 16, color: HeyLaneColors.emerald)
                : null,
            onTap: () {
              ref.read(localeProvider.notifier).setLocale(Locale(opt.code));
              Navigator.pop(ctx);
            },
          )).toList(),
        ),
      ),
    );
  }

  void _showLogoutDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HeyLaneColors.white,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
        title: Text('Log out of HeyLane?', style: HeyLaneType.title3()),
        content: Text(
          'Your active passes and local places will be remembered when you log back in.',
          style: HeyLaneType.body(color: HeyLaneColors.ink3),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text('Cancel', style: HeyLaneType.label(color: HeyLaneColors.ink3)),
          ),
          TextButton(
            onPressed: () async {
              Navigator.pop(ctx);
              await ref.read(sessionControllerProvider.notifier).logout();
              if (context.mounted) {
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(
                    builder: (_) =>
                        const OpeningAnimationScreen(isReturningUser: false),
                  ),
                  (_) => false,
                );
              }
            },
            child: Text('Log out', style: HeyLaneType.label(color: HeyLaneColors.sos)),
          ),
        ],
      ),
    );
  }
}

// -------------------------------------------------------------
// Stat Tile
// -------------------------------------------------------------
class _StatTile extends StatelessWidget {
  final String number;
  final String label;
  final VoidCallback? onTap;

  const _StatTile({
    required this.number,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '$label: $number',
      button: onTap != null,
      child: GestureDetector(
        onTap: onTap != null
            ? () {
                HapticFeedback.lightImpact();
                onTap!();
              }
            : null,
        child: Container(
          height: 80,
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                number,
                style: const TextStyle(
                  fontFamily: 'Bricolage Grotesque',
                  fontWeight: FontWeight.w700,
                  fontSize: 24,
                  color: HeyLaneColors.emerald,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(
                  fontSize: 12.5,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// -------------------------------------------------------------
// Profile Row
// -------------------------------------------------------------
class _ProfileRow extends StatelessWidget {
  final HeyLaneIconName icon;
  final Color iconColor;
  final String title;
  final String value;
  final bool showDivider;
  final VoidCallback? onTap;

  const _ProfileRow({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.value,
    this.showDivider = true,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap != null
              ? () {
                  HapticFeedback.lightImpact();
                  onTap!();
                }
              : null,
          child: Container(
            height: 56,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.paper,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Center(
                    child: HeyLaneIcon(
                      icon,
                      size: 18,
                      color: iconColor,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Text(
                    title,
                    style: HeyLaneType.body(color: HeyLaneColors.ink).copyWith(
                      fontSize: 15,
                    ),
                  ),
                ),
                if (value.isNotEmpty) ...[
                  Text(
                    value,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(
                      fontSize: 13.5,
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
                const HeyLaneIcon(
                  HeyLaneIconName.uiChevronRight,
                  size: 14,
                  color: HeyLaneColors.ink4,
                ),
              ],
            ),
          ),
        ),
        if (showDivider)
          const Padding(
            padding: EdgeInsets.only(left: 62, right: 16),
            child: Divider(height: 1, color: HeyLaneColors.hairline),
          ),
      ],
    );
  }
}

// -------------------------------------------------------------
// Profile Switch Row
// -------------------------------------------------------------
class _ProfileSwitchRow extends StatelessWidget {
  final HeyLaneIconName icon;
  final Color iconColor;
  final String title;
  final bool value;
  final ValueChanged<bool> onChanged;

  const _ProfileSwitchRow({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          height: 56,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: HeyLaneColors.paper,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Center(
                  child: HeyLaneIcon(
                    icon,
                    size: 18,
                    color: iconColor,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Text(
                  title,
                  style: HeyLaneType.body(color: HeyLaneColors.ink).copyWith(
                    fontSize: 15,
                  ),
                ),
              ),
              Switch.adaptive(
                value: value,
                activeTrackColor: HeyLaneColors.emerald,
                onChanged: onChanged,
              ),
            ],
          ),
        ),
        const Padding(
          padding: EdgeInsets.only(left: 62, right: 16),
          child: Divider(height: 1, color: HeyLaneColors.hairline),
        ),
      ],
    );
  }
}
