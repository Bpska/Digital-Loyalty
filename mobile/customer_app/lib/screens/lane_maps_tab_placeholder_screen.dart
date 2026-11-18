import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Placeholder screen for Lane Maps tab
class LaneMapsTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const LaneMapsTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.nightDeep,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.nightSurface,
        foregroundColor: HeyLaneColors.textOnDark,
        title: Text('Lane Maps', style: HeyLaneType.title3(color: HeyLaneColors.textOnDark)),
        actions: [
          IconButton(
            icon: const HeyLaneIcon(HeyLaneIconName.uiLocate, size: 20, color: HeyLaneColors.openGreen),
            onPressed: () {},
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
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: BoxDecoration(
              color: HeyLaneColors.nightSurface,
              borderRadius: HeyLaneRadius.borderL,
              border: Border.all(color: HeyLaneColors.hairlineOnDark),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Lane Maps View',
                  style: HeyLaneType.title2(color: HeyLaneColors.textOnDark),
                ),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'On Lane Maps, the floating tab bar sits directly over the map with dark glass or day glass variant.',
                  style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark),
                ),
                const SizedBox(height: HeyLaneSpacing.s4),
                ElevatedButton.icon(
                  icon: const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 18, color: HeyLaneColors.night),
                  label: const Text('Open Place Details'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HeyLaneColors.gold,
                    foregroundColor: HeyLaneColors.night,
                  ),
                  onPressed: () => AppShellController.pushNamed(context, '/place'),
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
