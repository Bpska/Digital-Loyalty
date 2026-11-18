import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';

/// ProfilePage - Pushed screen from avatar where floating tab bar remains visible.
class ProfilePagePlaceholder extends StatelessWidget {
  const ProfilePagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Profile & Settings', style: HeyLaneType.title3()),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s4,
        ),
        children: [
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Row(
              children: [
                Container(
                  width: 56,
                  height: 56,
                  decoration: const BoxDecoration(
                    color: HeyLaneColors.emerald,
                    shape: BoxShape.circle,
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'RP',
                    style: TextStyle(
                      color: HeyLaneColors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const SizedBox(width: HeyLaneSpacing.s3),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Rahul Patnaik', style: HeyLaneType.title3()),
                    const SizedBox(height: 2),
                    Text('+91 98765 43210', style: HeyLaneType.caption()),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.s4),
          Container(
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Column(
              children: [
                ListTile(
                  title: Text('Membership Tier', style: HeyLaneType.body()),
                  trailing: Text('Lane Hero', style: HeyLaneType.label(color: HeyLaneColors.emerald)),
                ),
                const Divider(height: 1, color: HeyLaneColors.hairline),
                ListTile(
                  title: Text('Language Preference', style: HeyLaneType.body()),
                  trailing: Text('English / ଓଡ଼ିଆ', style: HeyLaneType.bodyS(color: HeyLaneColors.ink3)),
                ),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }
}
