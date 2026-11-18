import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';

/// VibesPage - Pushed screen where floating tab bar remains visible.
class VibesPagePlaceholder extends StatelessWidget {
  const VibesPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Lane Vibes', style: HeyLaneType.title3()),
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
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Neighborhood Lane Vibes', style: HeyLaneType.title2()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'Community updates, tips, and highlights from local businesses. Tab bar remains visible at bottom.',
                  style: HeyLaneType.body(color: HeyLaneColors.ink3),
                ),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.s4),
          ...List.generate(
            8,
            (i) => Container(
              margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
              padding: const EdgeInsets.all(HeyLaneSpacing.s4),
              decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderM),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Vibe #${i + 1} - Fresh harvest arrived at Biju Mandi', style: HeyLaneType.label()),
                  const SizedBox(height: 4),
                  Text('2 hours ago · Saheed Nagar', style: HeyLaneType.caption()),
                ],
              ),
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }
}
