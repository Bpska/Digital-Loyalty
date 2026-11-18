import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// ChatThreadPage - Full-screen flow.
/// TAB BAR IS HIDDEN so composer takes the bottom edge.
class ChatThreadPagePlaceholder extends StatelessWidget {
  const ChatThreadPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Blueberry Kirana Support', style: HeyLaneType.title3()),
            Text('Online now', style: HeyLaneType.caption(color: HeyLaneColors.open)),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
              children: [
                _ChatBubble(
                  isMe: false,
                  text: 'Namaste Rahul! Your order from Biju Mandi is packed and ready.',
                  time: '10:14 AM',
                ),
                _ChatBubble(
                  isMe: true,
                  text: 'Great! Can I add 500g paneer as well?',
                  time: '10:15 AM',
                ),
                _ChatBubble(
                  isMe: false,
                  text: 'Sure, added to your pass rewards bill.',
                  time: '10:16 AM',
                ),
              ],
            ),
          ),

          // Bottom composer (sits directly on bottom safe area)
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: const BoxDecoration(
                color: HeyLaneColors.white,
                border: Border(top: BorderSide(color: HeyLaneColors.hairline)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.paper,
                        borderRadius: HeyLaneRadius.borderFull,
                      ),
                      child: TextField(
                        style: HeyLaneType.input(),
                        decoration: const InputDecoration(
                          hintText: 'Type a message...',
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(vertical: 10),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: HeyLaneSpacing.s2),
                  Container(
                    width: 44,
                    height: 44,
                    decoration: const BoxDecoration(
                      color: HeyLaneColors.night,
                      shape: BoxShape.circle,
                    ),
                    child: IconButton(
                      icon: const HeyLaneIcon(HeyLaneIconName.uiSend, size: 20, color: HeyLaneColors.white),
                      onPressed: () {},
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatBubble extends StatelessWidget {
  final bool isMe;
  final String text;
  final String time;

  const _ChatBubble({
    required this.isMe,
    required this.text,
    required this.time,
  });

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
        padding: const EdgeInsets.all(HeyLaneSpacing.s3),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.75,
        ),
        decoration: BoxDecoration(
          color: isMe ? HeyLaneColors.night : HeyLaneColors.white,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(isMe ? 16 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 16),
          ),
          border: isMe ? null : Border.all(color: HeyLaneColors.hairline),
          boxShadow: isMe ? null : HeyLaneElevation.cardDecoration().boxShadow,
        ),
        child: Column(
          crossAxisAlignment: isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
          children: [
            Text(
              text,
              style: HeyLaneType.body(color: isMe ? HeyLaneColors.white : HeyLaneColors.ink),
            ),
            const SizedBox(height: 4),
            Text(
              time,
              style: HeyLaneType.caption(
                color: isMe ? HeyLaneColors.textSoftOnDark : HeyLaneColors.ink4,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
