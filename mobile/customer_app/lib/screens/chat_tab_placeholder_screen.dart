import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Placeholder screen for Chat tab
class ChatTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const ChatTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Chat', style: HeyLaneType.title3()),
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
                Text('Chat Messages', style: HeyLaneType.title2()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'Notice the red unread badge (#C8352E) in the tab bar. Pushing into an active thread hides the tab bar so the composer has the full bottom area.',
                  style: HeyLaneType.body(color: HeyLaneColors.ink3),
                ),
                const SizedBox(height: HeyLaneSpacing.s4),
                ElevatedButton.icon(
                  icon: const HeyLaneIcon(HeyLaneIconName.uiSend, size: 18, color: HeyLaneColors.white),
                  label: const Text('Open Chat Thread (Full Screen)'),
                  onPressed: () => AppShellController.pushNamed(context, '/chat/thread'),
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
