import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// RidesPage - Pushed screen (coming soon) where floating tab bar remains visible.
class RidesPagePlaceholder extends StatelessWidget {
  const RidesPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('HeyLane Rides', style: HeyLaneType.title3()),
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
          child: Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s6),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderXl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const HeyLaneIcon(HeyLaneIconName.catRide, size: 48),
                const SizedBox(height: HeyLaneSpacing.s4),
                Text('Lane Auto & Cabs', style: HeyLaneType.title2()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'Local rides with zero surge and community rewards. Coming soon to Bhubaneswar.',
                  textAlign: TextAlign.center,
                  style: HeyLaneType.body(color: HeyLaneColors.ink3),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
