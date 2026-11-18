import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Placeholder screen for Home tab with buttons to test push routes
class HomeTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const HomeTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('HeyLane Home', style: HeyLaneType.title3()),
        actions: [
          // Profile avatar triggers push to ProfilePage
          GestureDetector(
            onTap: () => AppShellController.pushNamed(context, '/profile'),
            child: Container(
              margin: const EdgeInsets.only(right: HeyLaneSpacing.screenMargin),
              width: 36,
              height: 36,
              decoration: const BoxDecoration(
                color: HeyLaneColors.emerald,
                shape: BoxShape.circle,
              ),
              alignment: Alignment.center,
              child: const Text(
                'RP',
                style: TextStyle(
                  color: HeyLaneColors.white,
                  fontWeight: FontWeight.w600,
                  fontSize: 13,
                ),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        controller: scrollController,
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s4,
        ),
        children: [
          // Search field on Home triggers push to SearchPage
          GestureDetector(
            onTap: () => AppShellController.pushNamed(context, '/search'),
            child: Container(
              height: 48,
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.s4),
              decoration: BoxDecoration(
                color: HeyLaneColors.white,
                borderRadius: HeyLaneRadius.borderM,
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: Row(
                children: [
                  const HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.ink3),
                  const SizedBox(width: HeyLaneSpacing.s2),
                  Text('Search lane places & perks...', style: HeyLaneType.body(color: HeyLaneColors.ink4)),
                ],
              ),
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.sectionGap),

          Text('Quick Navigation Test (Push Routes)', style: HeyLaneType.overline()),
          const SizedBox(height: HeyLaneSpacing.s3),
          _NavTile(
            title: 'Place Page (Tab bar visible)',
            subtitle: 'Push /place/kirana-lane',
            icon: HeyLaneIconName.uiPlace,
            onTap: () => AppShellController.pushNamed(context, '/place'),
          ),
          _NavTile(
            title: 'Lane Vibes (Tab bar visible)',
            subtitle: 'Push /vibes',
            icon: HeyLaneIconName.uiStar,
            onTap: () => AppShellController.pushNamed(context, '/vibes'),
          ),
          _NavTile(
            title: 'Rides Coming Soon (Tab bar visible)',
            subtitle: 'Push /rides',
            icon: HeyLaneIconName.catRide,
            onTap: () => AppShellController.pushNamed(context, '/rides'),
          ),
          _NavTile(
            title: 'Profile Page (Tab bar visible)',
            subtitle: 'Push /profile',
            icon: HeyLaneIconName.uiBookmark,
            onTap: () => AppShellController.pushNamed(context, '/profile'),
          ),
          _NavTile(
            title: 'Design System Gallery',
            subtitle: 'Tokens, icons & specs',
            icon: HeyLaneIconName.uiLayers,
            onTap: () => AppShellController.pushNamed(context, '/dev/heylane-tokens'),
          ),

          const SizedBox(height: HeyLaneSpacing.s6),
          Text('Content Under Floating Bar Test', style: HeyLaneType.title3()),
          const SizedBox(height: HeyLaneSpacing.s2),
          Text(
            'This scrollable view has exactly 128px bottom padding to guarantee all items fully clear the floating glass bar.',
            style: HeyLaneType.body(color: HeyLaneColors.ink3),
          ),
          const SizedBox(height: HeyLaneSpacing.s4),
          ...List.generate(15, (index) => Container(
                margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
                padding: const EdgeInsets.all(HeyLaneSpacing.s4),
                decoration: BoxDecoration(
                  color: HeyLaneColors.white,
                  borderRadius: HeyLaneRadius.borderL,
                  border: Border.all(color: HeyLaneColors.hairline),
                ),
                child: Text('Home Feed Item #${index + 1}', style: HeyLaneType.body()),
              )),

          // Required 128px content bottom padding
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }
}

class _NavTile extends StatelessWidget {
  final String title;
  final String subtitle;
  final HeyLaneIconName icon;
  final VoidCallback onTap;

  const _NavTile({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s2),
      decoration: BoxDecoration(
        color: HeyLaneColors.white,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: HeyLaneColors.hairline),
      ),
      child: ListTile(
        leading: HeyLaneIcon(icon, size: 22, color: HeyLaneColors.emerald),
        title: Text(title, style: HeyLaneType.label()),
        subtitle: Text(subtitle, style: HeyLaneType.caption()),
        trailing: const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.ink4),
        onTap: onTap,
      ),
    );
  }
}
