import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// PassAtCounterPage - Full-screen flow.
/// TAB BAR IS HIDDEN. Background is nightDeep (#071E18).
class PassAtCounterPagePlaceholder extends StatelessWidget {
  const PassAtCounterPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.nightDeep,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.nightDeep,
        foregroundColor: HeyLaneColors.textOnDark,
        title: Text('Pass at Counter', style: HeyLaneType.title3(color: HeyLaneColors.textOnDark)),
        actions: [
          IconButton(
            icon: const HeyLaneIcon(HeyLaneIconName.uiClose, size: 20, color: HeyLaneColors.textOnDark),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(HeyLaneSpacing.s6),
                decoration: BoxDecoration(
                  color: HeyLaneColors.night,
                  borderRadius: HeyLaneRadius.borderXl,
                  boxShadow: HeyLaneElevation.passCard,
                  border: Border.all(color: HeyLaneColors.hairlineOnDark),
                ),
                child: Column(
                  children: [
                    Text('BLUEBERRY CAFE', style: HeyLaneType.overline(color: HeyLaneColors.gold)),
                    const SizedBox(height: HeyLaneSpacing.s2),
                    Text('350 Points', style: HeyLaneType.displayL(color: HeyLaneColors.textOnDark)),
                    const SizedBox(height: HeyLaneSpacing.s4),
                    // Mock QR Container
                    Container(
                      width: 180,
                      height: 180,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.white,
                        borderRadius: HeyLaneRadius.borderM,
                      ),
                      alignment: Alignment.center,
                      child: const Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          HeyLaneIcon(HeyLaneIconName.tabPasses, size: 48, color: HeyLaneColors.night),
                          SizedBox(height: 8),
                          Text('SCAN AT TILL', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                        ],
                      ),
                    ),
                    const SizedBox(height: HeyLaneSpacing.s4),
                    Text(
                      'Hold your phone close to the merchant scanner.',
                      textAlign: TextAlign.center,
                      style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: HeyLaneSpacing.s6),
              Text(
                'Full-screen flow: Tab bar is hidden.',
                style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
