import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// PlacePage - Pushed screen where the floating tab bar remains visible.
/// Features the secondary floating action dock 12pt above the tab bar.
class PlacePagePlaceholder extends StatelessWidget {
  const PlacePagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;
    final effectiveBottomInset = bottomInset > 0 ? bottomInset : HeyLaneSpacing.safeBottom;

    // Action dock sits 12pt above the 64pt tab bar (which sits 20pt above safe bottom)
    final dockBottom = effectiveBottomInset +
        HeyLaneSpacing.tabBarInsetBottom +
        HeyLaneSpacing.tabBarHeight +
        12.0;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Place Details', style: HeyLaneType.title3()),
      ),
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.symmetric(
              horizontal: HeyLaneSpacing.screenMargin,
              vertical: HeyLaneSpacing.s4,
            ),
            children: [
              Container(
                height: 180,
                decoration: BoxDecoration(
                  color: HeyLaneColors.nightSurface,
                  borderRadius: HeyLaneRadius.borderXl,
                ),
                alignment: Alignment.center,
                child: Text(
                  'Hero Photo Area',
                  style: HeyLaneType.displayL(color: HeyLaneColors.textOnDark),
                ),
              ),
              const SizedBox(height: HeyLaneSpacing.s4),
              Text('Blueberry Kirana & Cafe', style: HeyLaneType.title1()),
              const SizedBox(height: HeyLaneSpacing.s1),
              Text('Saheed Nagar, Bhubaneswar · Open now', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
              const SizedBox(height: HeyLaneSpacing.sectionGap),
              Container(
                padding: const EdgeInsets.all(HeyLaneSpacing.s4),
                decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Place Features & Perks', style: HeyLaneType.title3()),
                    const SizedBox(height: HeyLaneSpacing.s2),
                    Text(
                      'Notice how both the floating action dock and the main floating tab bar sit over this screen, and content scrolls cleanly under both.',
                      style: HeyLaneType.body(color: HeyLaneColors.ink3),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: HeyLaneSpacing.s4),
              ...List.generate(
                10,
                (i) => Container(
                  margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
                  padding: const EdgeInsets.all(HeyLaneSpacing.s4),
                  decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderM),
                  child: Text('Review / Update #${i + 1}', style: HeyLaneType.body()),
                ),
              ),
              // Extra bottom padding to clear both the dock and tab bar (64 + 12 + 64 + 20)
              const SizedBox(height: 180),
            ],
          ),

          // Floating Action Dock (same glass recipe, 64 height, sits 12pt above tab bar)
          Positioned(
            left: HeyLaneSpacing.tabBarInsetSide,
            right: HeyLaneSpacing.tabBarInsetSide,
            bottom: dockBottom,
            height: 64,
            child: Container(
              decoration: BoxDecoration(
                borderRadius: HeyLaneRadius.borderFull,
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x330B3328), // 0 14px 34px rgba(11, 51, 40, 0.20)
                    offset: Offset(0, 14),
                    blurRadius: 34,
                    spreadRadius: 0,
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: HeyLaneRadius.borderFull,
                child: GlassContainer(
                  spec: HeyLaneGlass.light,
                  borderRadius: HeyLaneRadius.borderFull,
                  child: Padding(
                    padding: const EdgeInsets.all(6.0),
                    child: Row(
                      children: [
                        // Main emerald action button
                        Expanded(
                          child: ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: HeyLaneColors.emerald,
                              foregroundColor: HeyLaneColors.white,
                              shape: const StadiumBorder(),
                              elevation: 0,
                            ),
                            icon: const HeyLaneIcon(HeyLaneIconName.tabChat, size: 20, color: HeyLaneColors.white),
                            label: Text('Message Place', style: HeyLaneType.label(color: HeyLaneColors.white)),
                            onPressed: () {},
                          ),
                        ),
                        const SizedBox(width: HeyLaneSpacing.s2),
                        // Round night-green Directions button
                        Container(
                          width: 52,
                          height: 52,
                          decoration: const BoxDecoration(
                            color: HeyLaneColors.night,
                            shape: BoxShape.circle,
                          ),
                          child: IconButton(
                            icon: const HeyLaneIcon(HeyLaneIconName.uiDirections, size: 20, color: HeyLaneColors.white),
                            onPressed: () {},
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
