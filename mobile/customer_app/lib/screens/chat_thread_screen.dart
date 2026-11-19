import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';

class ChatThreadScreen extends ConsumerStatefulWidget {
  final String chatId;
  final String placeName;

  const ChatThreadScreen({
    super.key,
    required this.chatId,
    this.placeName = 'Place',
  });

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  bool _isSending = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _markAsRead());
  }

  @override
  void dispose() {
    _textController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _markAsRead() {
    ref.read(chatServiceProvider)?.markAsRead(widget.chatId);
  }

  Future<void> _sendMessage([String? text]) async {
    final msg = text ?? _textController.text;
    if (msg.trim().isEmpty || _isSending) return;

    _textController.clear();
    setState(() => _isSending = true);

    try {
      await ref.read(chatServiceProvider)?.sendMessage(widget.chatId, msg);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to send message')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final bottomPadding = MediaQuery.of(context).padding.bottom;
    final messagesAsync = ref.watch(chatMessagesStreamProvider(widget.chatId));
    final uid = ref.watch(currentUserIdProvider);

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SafeArea(
        top: false,
        bottom: false,
        child: Column(
          children: [
            _buildHeader(context),
            Expanded(
              child: messagesAsync.when(
                loading: () => const Center(child: CircularProgressIndicator(color: HeyLaneColors.emerald)),
                error: (_, __) => Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 36, color: HeyLaneColors.sos),
                      const SizedBox(height: 12),
                      Text('Could not load messages', style: HeyLaneType.title3()),
                      const SizedBox(height: 16),
                      OutlinedButton(
                        onPressed: () => ref.invalidate(chatMessagesStreamProvider(widget.chatId)),
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                ),
                data: (snapshot) {
                  final docs = snapshot.docs;
                  if (docs.isEmpty) {
                    return Center(
                      child: Text('Send a message to start chatting', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
                    );
                  }
                  return ListView.builder(
                    controller: _scrollController,
                    reverse: true,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    itemCount: docs.length,
                    itemBuilder: (context, index) => _buildMessageBubble(docs[index], uid),
                  );
                },
              ),
            ),
            _buildComposer(bottomInset, bottomPadding),
          ],
        ),
      ),
    );
  }

  Widget _buildMessageBubble(QueryDocumentSnapshot doc, String? uid) {
    final data = doc.data() as Map<String, dynamic>;
    final text = data['text'] as String? ?? '';
    final senderId = data['senderId'] as String? ?? '';
    final type = data['type'] as String? ?? 'text';
    final isMe = senderId == uid;
    final ts = data['timestamp'] as Timestamp?;
    final timeLabel = ts != null ? _formatMessageTime(ts.toDate()) : '';
    final metadata = data['metadata'] as Map<String, dynamic>? ?? {};

    if (type == 'image') return _buildImageMessage(metadata, isMe, timeLabel);
    if (type == 'booking_card') return _buildBookingCard(metadata, timeLabel);
    if (type == 'campaign_card') return _buildCampaignCard(metadata, timeLabel);
    if (type == 'status_update') return _buildStatusUpdate(text);

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Column(
        crossAxisAlignment: isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          Container(
            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.76),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: isMe ? HeyLaneColors.night : HeyLaneColors.white,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(20),
                topRight: const Radius.circular(20),
                bottomLeft: Radius.circular(isMe ? 20 : 6),
                bottomRight: Radius.circular(isMe ? 6 : 20),
              ),
              border: isMe ? null : Border.all(color: HeyLaneColors.hairline),
            ),
            child: Text(text, style: HeyLaneType.body(color: isMe ? HeyLaneColors.white : HeyLaneColors.ink)),
          ),
          if (timeLabel.isNotEmpty)
            Padding(
              padding: EdgeInsets.only(top: 3, left: isMe ? 0 : 4, right: isMe ? 4 : 0),
              child: Text(timeLabel, style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontSize: 11)),
            ),
        ],
      ),
    );
  }

  Widget _buildImageMessage(Map<String, dynamic> metadata, bool isMe, String timeLabel) {
    final url = metadata['imageUrl'] as String? ?? '';
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Align(
        alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: SizedBox(
            width: 200, height: 200,
            child: url.isNotEmpty
                ? CachedNetworkImage(imageUrl: url, fit: BoxFit.cover, placeholder: (_, __) => Container(color: HeyLaneColors.paper2))
                : Container(color: HeyLaneColors.paper2, child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 24, color: HeyLaneColors.ink3))),
          ),
        ),
      ),
    );
  }

  Widget _buildBookingCard(Map<String, dynamic> metadata, String timeLabel) {
    final status = metadata['status'] as String? ?? 'confirmed';
    final guests = metadata['guests'] as int? ?? 0;
    final time = metadata['time'] as String? ?? '';
    final note = metadata['note'] as String? ?? '';

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Container(
          width: 272,
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            borderRadius: const BorderRadius.only(
              topLeft: Radius.circular(20), topRight: Radius.circular(20),
              bottomRight: Radius.circular(20), bottomLeft: Radius.circular(6),
            ),
            border: Border.all(color: HeyLaneColors.hairline),
            boxShadow: [BoxShadow(color: HeyLaneColors.night.withValues(alpha: 0.08), blurRadius: 16, offset: const Offset(0, 6))],
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  height: 24, padding: const EdgeInsets.symmetric(horizontal: 9),
                  decoration: BoxDecoration(color: HeyLaneColors.emeraldTint, borderRadius: BorderRadius.circular(999)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Container(width: 7, height: 7, decoration: const BoxDecoration(color: HeyLaneColors.emerald, shape: BoxShape.circle)),
                    const SizedBox(width: 6),
                    Text(status, style: const TextStyle(fontFamily: 'Geist', fontSize: 12, fontWeight: FontWeight.w700, color: HeyLaneColors.emeraldDark)),
                  ]),
                ),
                const SizedBox(height: 12),
                Row(children: [
                  _buildStatCol('$guests', 'people'),
                  _buildStatCol(time, 'time'),
                ]),
                if (note.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text(note, style: HeyLaneType.body(color: HeyLaneColors.ink)),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildCampaignCard(Map<String, dynamic> metadata, String timeLabel) {
    final title = metadata['title'] as String? ?? '';
    final body = metadata['body'] as String? ?? '';

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Container(
          width: 272,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: HeyLaneColors.nightSurface,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: HeyLaneType.label(color: HeyLaneColors.gold)),
            if (body.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(body, style: HeyLaneType.bodyS(color: HeyLaneColors.textOnDark)),
            ],
          ]),
        ),
      ),
    );
  }

  Widget _buildStatusUpdate(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          decoration: BoxDecoration(color: HeyLaneColors.paper2, borderRadius: BorderRadius.circular(999)),
          child: Text(text, style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontWeight: FontWeight.w600)),
        ),
      ),
    );
  }

  Widget _buildStatCol(String big, String small) {
    return Expanded(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(big, style: const TextStyle(fontFamily: 'Bricolage Grotesque', fontSize: 20, fontWeight: FontWeight.w700, color: HeyLaneColors.ink)),
        Text(small, style: const TextStyle(fontFamily: 'Geist', fontSize: 11.5, color: HeyLaneColors.ink3)),
      ]),
    );
  }

  String _formatMessageTime(DateTime dt) {
    final h = dt.hour > 12 ? dt.hour - 12 : (dt.hour == 0 ? 12 : dt.hour);
    final m = dt.minute.toString().padLeft(2, '0');
    final ampm = dt.hour >= 12 ? 'pm' : 'am';
    return '$h:$m $ampm';
  }

  Widget _buildHeader(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;

    return Container(
      padding: EdgeInsets.fromLTRB(12, topPadding + 6, 12, 12),
      decoration: BoxDecoration(
        color: const Color(0xFFFAF9F5).withValues(alpha: 0.94),
        border: const Border(bottom: BorderSide(color: HeyLaneColors.hairline)),
        boxShadow: [BoxShadow(color: HeyLaneColors.ink.withValues(alpha: 0.04), blurRadius: 10, offset: const Offset(0, 2))],
      ),
      child: Row(
        children: [
          GestureDetector(
            onTap: () => Navigator.of(context).maybePop(),
            child: const SizedBox(width: 44, height: 44, child: Center(child: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: HeyLaneColors.ink))),
          ),
          HeyLaneAvatar(name: widget.placeName, size: 40, ring: HeyLaneAvatarRing.pointsProgress, progress: 0.0),
          const SizedBox(width: 10),
          Expanded(
            child: Text(widget.placeName, style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16.5), maxLines: 1, overflow: TextOverflow.ellipsis),
          ),
          GestureDetector(
            onTap: () => Navigator.of(context).pushNamed('/place'),
            child: const SizedBox(width: 44, height: 44, child: Center(child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 22, color: HeyLaneColors.ink))),
          ),
        ],
      ),
    );
  }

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
          Container(
            width: 44, height: 44,
            decoration: const BoxDecoration(shape: BoxShape.circle, color: HeyLaneColors.night),
            child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiPlus, size: 20, color: HeyLaneColors.gold)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Container(
              constraints: const BoxConstraints(minHeight: 44),
              padding: const EdgeInsets.fromLTRB(16, 0, 6, 0),
              decoration: BoxDecoration(
                color: HeyLaneColors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: HeyLaneColors.hairlineStrong),
              ),
              child: Row(children: [
                Expanded(
                  child: TextField(
                    controller: _textController,
                    style: HeyLaneType.input(),
                    decoration: InputDecoration(
                      hintText: 'Message ${widget.placeName}',
                      hintStyle: TextStyle(fontFamily: 'Geist', fontSize: 16, color: HeyLaneColors.ink4),
                      border: InputBorder.none, isDense: true,
                      contentPadding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                    onSubmitted: (_) => _sendMessage(),
                  ),
                ),
                GestureDetector(
                  onTap: _isSending ? null : () => _sendMessage(),
                  child: Container(
                    width: 34, height: 34,
                    decoration: BoxDecoration(color: _isSending ? HeyLaneColors.ink3 : HeyLaneColors.emerald, shape: BoxShape.circle),
                    child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiClose, size: 16, color: HeyLaneColors.white)),
                  ),
                ),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}
