import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/mini_wheel.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// ChatThreadScreen: Dedicated full-screen conversation view with a place (13-chat-thread.png / V4Thread.dc.html).
/// Full screen flow (Tab bar is completely HIDDEN).
class ChatThreadScreen extends StatefulWidget {
  final String placeName;
  final String placeArea;
  final String distance;
  final int points;
  final int pointsNeeded;
  final bool showStructuredReplyFlag; // Feature flag for "Table held" card (default: true per prompt)

  const ChatThreadScreen({
    super.key,
    this.placeName = 'Example Café',
    this.placeArea = 'Patia',
    this.distance = '650 m',
    this.points = 640,
    this.pointsNeeded = 1000,
    this.showStructuredReplyFlag = true,
  });

  @override
  State<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends State<ChatThreadScreen> {
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  final List<String> _quickReplies = [
    'Thank you',
    'Make it 5 people',
    'Is parking nearby?',
  ];

  @override
  void dispose() {
    _textController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendMessage([String? text]) {
    final msg = text ?? _textController.text;
    if (msg.trim().isEmpty) return;

    _textController.clear();
    // In production: dispatch message to repository/socket
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SafeArea(
        top: false,
        bottom: false,
        child: Column(
          children: [
            // a) & b) GLASS HEADER & PINNED POINTS BAR
            _buildHeader(context),

            // c) & d) CONVERSATION MESSAGES & STRUCTURED REPLY CARD
            Expanded(
              child: ListView(
                controller: _scrollController,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                children: [
                  const SizedBox(height: 12),
                  Center(
                    child: Text(
                      'Today',
                      style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontWeight: FontWeight.w600),
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Shared Place Card (photo + name + "From Lane Maps" tag)
                  Align(
                    alignment: Alignment.centerRight,
                    child: Container(
                      width: 236,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.white,
                        borderRadius: const BorderRadius.only(
                          topLeft: Radius.circular(20),
                          topRight: Radius.circular(20),
                          bottomLeft: Radius.circular(20),
                          bottomRight: Radius.circular(6),
                        ),
                        border: Border.all(color: HeyLaneColors.hairline),
                      ),
                      child: ClipRRect(
                        borderRadius: const BorderRadius.only(
                          topLeft: Radius.circular(20),
                          topRight: Radius.circular(20),
                          bottomLeft: Radius.circular(20),
                          bottomRight: Radius.circular(6),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Image.network(
                              'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=600&q=80',
                              height: 96,
                              width: double.infinity,
                              fit: BoxFit.cover,
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    widget.placeName,
                                    style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 14),
                                  ),
                                  Text(
                                    'From Lane Maps',
                                    style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w600),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 8),

                  // User message bubble (night #0B3328 fill, paper text, radius 20 top-right sharp)
                  Align(
                    alignment: Alignment.centerRight,
                    child: Container(
                      constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.76),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: const BoxDecoration(
                        color: HeyLaneColors.night,
                        borderRadius: BorderRadius.only(
                          topLeft: Radius.circular(20),
                          topRight: Radius.circular(6),
                          bottomLeft: Radius.circular(20),
                          bottomRight: Radius.circular(6),
                        ),
                      ),
                      child: Text(
                        'Hi, any table for four around 8 tonight?',
                        style: HeyLaneType.body(color: HeyLaneColors.white),
                      ),
                    ),
                  ),

                  const SizedBox(height: 4),
                  Align(
                    alignment: Alignment.centerRight,
                    child: Padding(
                      padding: const EdgeInsets.only(right: 4),
                      child: Text(
                        '7:38 pm · Seen',
                        style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontSize: 11),
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),

                  // d) STRUCTURED REPLY CARD (BEHIND FEATURE FLAG)
                  if (widget.showStructuredReplyFlag) _buildStructuredReplyCard(),

                  const SizedBox(height: 4),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Padding(
                      padding: const EdgeInsets.only(left: 4),
                      child: Text(
                        '${widget.placeName} · 7:42 pm',
                        style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontSize: 11),
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // e) QUICK REPLIES
                  SizedBox(
                    height: 36,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _quickReplies.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final reply = _quickReplies[index];
                        return GestureDetector(
                          onTap: () => _sendMessage(reply),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.white,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: HeyLaneColors.hairlineStrong),
                            ),
                            child: Center(
                              child: Text(
                                reply,
                                style: const TextStyle(
                                  fontFamily: 'Geist',
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w500,
                                  color: HeyLaneColors.ink,
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),

            // f) & g) COMPOSER & SAFE AREA
            _buildComposer(bottomInset, bottomPadding),
          ],
        ),
      ),
    );
  }

  // a) & b) GLASS HEADER
  Widget _buildHeader(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;

    return Container(
      padding: EdgeInsets.fromLTRB(12, topPadding + 6, 12, 12),
      decoration: BoxDecoration(
        color: const Color(0xFFFAF9F5).withValues(alpha: 0.94),
        border: const Border(bottom: BorderSide(color: HeyLaneColors.hairline)),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.ink.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              // Back button
              GestureDetector(
                onTap: () => Navigator.of(context).maybePop(),
                child: const SizedBox(
                  width: 44,
                  height: 44,
                  child: Center(
                    child: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: HeyLaneColors.ink),
                  ),
                ),
              ),

              // Place Avatar with Points ring
              HeyLaneAvatar(
                name: widget.placeName,
                size: 40,
                ring: HeyLaneAvatarRing.pointsProgress,
                progress: 0.64,
              ),

              const SizedBox(width: 10),

              // Title and status
              Expanded(
                child: GestureDetector(
                  onTap: () => Navigator.of(context).pushNamed('/place'),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.placeName,
                        style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16.5),
                      ),
                      Row(
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              color: HeyLaneColors.openGreen,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 4),
                          Text(
                            'Open · ${widget.placeArea} · ${widget.distance}',
                            style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),

              // Info button
              GestureDetector(
                onTap: () => Navigator.of(context).pushNamed('/place'),
                child: Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(shape: BoxShape.circle),
                  child: const Center(
                    child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 22, color: HeyLaneColors.ink),
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 10),

          // Pinned points bar with MiniWheel
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () {
              Navigator.of(context).pop();
              AppShellController.selectTab(HeyLaneTab.passes);
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 4),
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: HeyLaneColors.night,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                children: [
                  MiniWheel(
                    size: 30,
                    points: widget.points,
                    pointsNeeded: widget.pointsNeeded,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: RichText(
                      text: TextSpan(
                        text: '${widget.points} / ${widget.pointsNeeded}',
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: HeyLaneColors.gold,
                        ),
                        children: [
                          TextSpan(
                            text: ' points here · ${widget.pointsNeeded - widget.points} to your Café pass',
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 13,
                              fontWeight: FontWeight.w400,
                              color: HeyLaneColors.paper,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 14, color: HeyLaneColors.gold),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // d) STRUCTURED REPLY CARD (BEHIND FEATURE FLAG)
  Widget _buildStructuredReplyCard() {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        width: 272,
        decoration: BoxDecoration(
          color: HeyLaneColors.white,
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(20),
            topRight: Radius.circular(20),
            bottomRight: Radius.circular(20),
            bottomLeft: Radius.circular(6),
          ),
          border: Border.all(color: HeyLaneColors.hairline),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.08),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Status chip: "Table held"
                  Container(
                    height: 24,
                    padding: const EdgeInsets.symmetric(horizontal: 9),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emeraldTint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 7,
                          height: 7,
                          decoration: const BoxDecoration(
                            color: HeyLaneColors.emerald,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Text(
                          'Table held',
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: HeyLaneColors.emeraldDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Structured 3-column stats: party size, time, held till
                  Row(
                    children: [
                      _buildStructuredStatCol('4', 'people'),
                      _buildStructuredStatCol('8:00', 'tonight'),
                      _buildStructuredStatCol('8:15', 'held till'),
                    ],
                  ),

                  const SizedBox(height: 10),
                  Text(
                    'Done. Window table held for you till 8:15.',
                    style: HeyLaneType.body(color: HeyLaneColors.ink),
                  ),
                ],
              ),
            ),

            // Bottom action buttons: Directions & Running late
            Container(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: HeyLaneColors.line)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () {
                        Navigator.of(context).pop();
                        AppShellController.selectTab(HeyLaneTab.laneMaps);
                      },
                      child: Container(
                        height: 44,
                        decoration: const BoxDecoration(
                          border: Border(right: BorderSide(color: HeyLaneColors.line)),
                        ),
                        child: const Center(
                          child: Text(
                            'Directions',
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: HeyLaneColors.emerald,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: GestureDetector(
                      onTap: () {
                        _sendMessage('Running 10 mins late');
                      },
                      child: const SizedBox(
                        height: 44,
                        child: Center(
                          child: Text(
                            'Running late',
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: HeyLaneColors.emerald,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStructuredStatCol(String big, String small) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            big,
            style: const TextStyle(
              fontFamily: 'Bricolage Grotesque',
              fontSize: 20,
              fontWeight: FontWeight.w700,
              color: HeyLaneColors.ink,
            ),
          ),
          Text(
            small,
            style: const TextStyle(
              fontFamily: 'Geist',
              fontSize: 11.5,
              color: HeyLaneColors.ink3,
            ),
          ),
        ],
      ),
    );
  }

  // f) & g) COMPOSER
  Widget _buildComposer(double bottomInset, double bottomPadding) {
    return Container(
      padding: EdgeInsets.fromLTRB(12, 10, 12, bottomInset > 0 ? bottomInset + 10 : bottomPadding + 14),
      decoration: BoxDecoration(
        color: const Color(0xFFFAF9F5).withValues(alpha: 0.95),
        border: const Border(top: BorderSide(color: HeyLaneColors.hairline)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          // Plus / Attach button
          Container(
            width: 44,
            height: 44,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: HeyLaneColors.night,
            ),
            child: const Center(
              child: HeyLaneIcon(HeyLaneIconName.uiPlus, size: 20, color: HeyLaneColors.gold),
            ),
          ),

          const SizedBox(width: 8),

          // Message Input Field
          Expanded(
            child: Container(
              constraints: const BoxConstraints(minHeight: 44),
              padding: const EdgeInsets.fromLTRB(16, 0, 6, 0),
              decoration: BoxDecoration(
                color: HeyLaneColors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: HeyLaneColors.hairlineStrong),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _textController,
                      style: HeyLaneType.input(),
                      decoration: InputDecoration(
                        hintText: 'Message ${widget.placeName}',
                        hintStyle: TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 16,
                          color: HeyLaneColors.ink4,
                        ),
                        border: InputBorder.none,
                        isDense: true,
                        contentPadding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                      onSubmitted: (_) => _sendMessage(),
                    ),
                  ),
                  GestureDetector(
                    onTap: () => _sendMessage(),
                    child: Container(
                      width: 34,
                      height: 34,
                      decoration: const BoxDecoration(
                        color: HeyLaneColors.emerald,
                        shape: BoxShape.circle,
                      ),
                      child: const Center(
                        child: HeyLaneIcon(HeyLaneIconName.uiClose, size: 16, color: HeyLaneColors.white),
                      ),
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
