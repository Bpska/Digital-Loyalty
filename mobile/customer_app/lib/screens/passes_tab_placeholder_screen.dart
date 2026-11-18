import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Placeholder screen for Passes tab
class PassesTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const PassesTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Passes', style: HeyLaneType.title3()),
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
              color: HeyLaneColors.white,
              borderRadius: HeyLaneRadius.borderL,
              border: Border.all(color: HeyLaneColors.hairline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Active Passes', style: HeyLaneType.title2()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'Your local merchant loyalty cards and passes. Tapping "Show at Counter" opens the full-screen view (hides tab bar).',
                  style: HeyLaneType.body(color: HeyLaneColors.ink3),
                ),
                const SizedBox(height: HeyLaneSpacing.s4),
                ElevatedButton.icon(
                  icon: const HeyLaneIcon(HeyLaneIconName.tabPasses, size: 18, color: HeyLaneColors.white),
                  label: const Text('Show Pass at Counter (Full Screen)'),
                  onPressed: () => AppShellController.pushNamed(context, '/pass/counter'),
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
