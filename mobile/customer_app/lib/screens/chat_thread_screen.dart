import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:scanloyal_customer/features/chat/campaign_message_card.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/chat/booking_system.dart';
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
  final List<Map<String, dynamic>> _pendingMessages = [];
  List<Map<String, dynamic>> _cachedMessages = [];
  bool _markingRead = false;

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
    final msg = (text ?? _textController.text).trim();
    if (msg.isEmpty) return;

    final tempId = 'local-${DateTime.now().microsecondsSinceEpoch}';
    final optimistic = <String, dynamic>{
      'id': tempId,
      'text': msg,
      'sender': 'CUSTOMER',
      'createdAt': DateTime.now().toIso8601String(),
      'pending': true,
    };

    if (text == null) {
      _textController.clear();
    }
    setState(() {
      _pendingMessages.insert(0, optimistic);
    });

    try {
      await ref.read(chatServiceProvider)?.sendMessage(widget.chatId, msg);
      if (!mounted) return;
      final refreshed = await LaneChatApiClient.request(
        'GET',
        '/customer/chat/threads/${widget.chatId}',
      );
      if (!mounted) return;
      final data = refreshed.data;
      if (data is Map && data['thread'] is Map && data['thread']['messages'] is List) {
        final serverList = (data['thread']['messages'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList()
            .reversed
            .toList();
        setState(() {
          _cachedMessages = serverList;
          _pendingMessages.removeWhere((p) => p['id'] == tempId);
        });
      } else {
        setState(() {
          _pendingMessages.removeWhere((p) => p['id'] == tempId);
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _pendingMessages.removeWhere((p) => p['id'] == tempId);
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not send message. Please try again.')),
        );
      }
    }
  }

  List<Map<String, dynamic>> _mergeMessages(List<Map<String, dynamic>> serverMessages) {
    if (_pendingMessages.isEmpty) return serverMessages;
    final serverTexts = serverMessages.take(5).map((m) => m['text']?.toString() ?? '').toSet();
    final remainingPending = _pendingMessages
        .where((p) => !serverTexts.contains(p['text']?.toString() ?? ''))
        .toList();
    return [...remainingPending, ...serverMessages];
  }

  @override
  Widget build(BuildContext context) {
    final bottomPadding = MediaQuery.of(context).padding.bottom;
    final keyboardOpen = MediaQuery.of(context).viewInsets.bottom > 0;
    final messagesAsync = ref.watch(chatMessagesStreamProvider(widget.chatId));
    final uid = ref.watch(currentUserIdProvider);

    messagesAsync.whenData((list) {
      _cachedMessages = list;
      final hasUnseenBusiness = list.any(
        (m) =>
            (m['sender'] as String? ?? '').toUpperCase() != 'CUSTOMER' &&
            m['seen'] != true,
      );
      if (hasUnseenBusiness && !_markingRead) {
        _markingRead = true;
        WidgetsBinding.instance.addPostFrameCallback((_) async {
          try {
            await ref.read(chatServiceProvider)?.markAsRead(widget.chatId);
          } finally {
            if (mounted) _markingRead = false;
          }
        });
      }
    });

    final serverList = messagesAsync.value ?? _cachedMessages;
    final displayMessages = _mergeMessages(serverList);

    return Scaffold(
      backgroundColor: const Color(0xFFEFEAE2),
      resizeToAvoidBottomInset: true,
      body: Column(
        children: [
          _buildHeader(context),
          Expanded(
            child: messagesAsync.isLoading && displayMessages.isEmpty
                ? const Center(
                    child: CircularProgressIndicator(color: Color(0xFF008069)),
                  )
                : displayMessages.isEmpty
                    ? Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF3C4),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            'Say hello to ${widget.placeName} 👋',
                            style: HeyLaneType.body(color: const Color(0xFF54656F)),
                          ),
                        ),
                      )
                    : ListView.builder(
                        controller: _scrollController,
                        reverse: true,
                        physics: const BouncingScrollPhysics(),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        itemCount: displayMessages.length,
                        itemBuilder: (context, index) =>
                            _buildMessageBubble(displayMessages[index], uid),
                      ),
          ),
          _buildComposer(keyboardOpen, bottomPadding),
        ],
      ),
    );
  }

  Widget _buildMessageBubble(Map<String, dynamic> data, String? uid) {
    final text = data['text'] as String? ?? '';
    final sender = (data['sender'] as String? ?? '').toUpperCase();
    final type = data['type'] as String? ?? 'text';
    final isMe = sender == 'CUSTOMER';
    final isPending = data['pending'] == true;
    final isSeen = data['seen'] == true;
    final rawTs = data['createdAt'] as String?;
    final parsedTs = rawTs != null ? DateTime.tryParse(rawTs) : null;
    final timeLabel = parsedTs != null ? _formatMessageTime(parsedTs.toLocal()) : '';
    final metadata = data['metadata'] is Map<String, dynamic>
        ? data['metadata'] as Map<String, dynamic>
        : <String, dynamic>{};

    if (type == 'image') return _buildImageMessage(metadata, isMe, timeLabel);
    if (type == 'booking_card') return BookingMessageCard(data: metadata, isMe: isMe);
    if (type == 'campaign_card') {
      return Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Align(alignment: Alignment.centerLeft, child: CampaignMessageCard(data: metadata)),
      );
    }
    if (type == 'status_update') return _buildStatusUpdate(text);

    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Align(
        alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
          padding: const EdgeInsets.fromLTRB(12, 8, 10, 6),
          decoration: BoxDecoration(
            color: isMe ? const Color(0xFFD9FDD3) : Colors.white,
            borderRadius: BorderRadius.only(
              topLeft: Radius.circular(isMe ? 14 : 4),
              topRight: Radius.circular(isMe ? 4 : 14),
              bottomLeft: const Radius.circular(14),
              bottomRight: const Radius.circular(14),
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.06),
                blurRadius: 2,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                text,
                style: const TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 15,
                  height: 1.35,
                  color: Color(0xFF111B21),
                ),
              ),
              const SizedBox(height: 3),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (timeLabel.isNotEmpty)
                    Text(
                      timeLabel,
                      style: const TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 11,
                        color: Color(0xFF667781),
                      ),
                    ),
                  if (isMe) ...[
                    const SizedBox(width: 4),
                    Icon(
                      isPending
                          ? Icons.access_time_rounded
                          : (isSeen ? Icons.done_all_rounded : Icons.done_rounded),
                      size: 15,
                      color: isPending || !isSeen
                          ? const Color(0xFF8696A0)
                          : const Color(0xFF53BDEB),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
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
          borderRadius: BorderRadius.circular(14),
          child: SizedBox(
            width: 210,
            height: 210,
            child: url.isNotEmpty
                ? CachedNetworkImage(
                    imageUrl: url,
                    fit: BoxFit.cover,
                    placeholder: (_, __) => Container(color: HeyLaneColors.paper2),
                  )
                : Container(
                    color: HeyLaneColors.paper2,
                    child: const Center(
                      child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 24, color: HeyLaneColors.ink3),
                    ),
                  ),
          ),
        ),
      ),
    );
  }

  Widget _buildStatusUpdate(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          decoration: BoxDecoration(
            color: const Color(0xFFE1F3FB),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            text,
            style: const TextStyle(
              fontFamily: 'Geist',
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Color(0xFF54656F),
            ),
          ),
        ),
      ),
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
      padding: EdgeInsets.fromLTRB(6, topPadding + 6, 10, 10),
      decoration: const BoxDecoration(
        color: Color(0xFF008069),
        boxShadow: [
          BoxShadow(
            color: Color(0x22000000),
            blurRadius: 4,
            offset: Offset(0, 1),
          ),
        ],
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: () => Navigator.of(context).maybePop(),
            icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 22),
          ),
          HeyLaneAvatar(name: widget.placeName, size: 38),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.placeName,
                  style: const TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 16.5,
                    fontWeight: FontWeight.w600,
                    color: Colors.white,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const Text(
                  'online',
                  style: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 12,
                    color: Color(0xFFD9FDD3),
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => Navigator.of(context).pushNamed('/place'),
            icon: const Icon(Icons.info_outline_rounded, color: Colors.white, size: 22),
          ),
        ],
      ),
    );
  }

  Widget _buildComposer(bool keyboardOpen, double bottomPadding) {
    return Container(
      color: const Color(0xFFEFEAE2),
      padding: EdgeInsets.fromLTRB(8, 6, 8, keyboardOpen ? 8 : bottomPadding + 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Container(
              constraints: const BoxConstraints(minHeight: 46, maxHeight: 120),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.05),
                    blurRadius: 3,
                    offset: const Offset(0, 1),
                  ),
                ],
              ),
              child: TextField(
                controller: _textController,
                minLines: 1,
                maxLines: 4,
                textInputAction: TextInputAction.send,
                style: const TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 16,
                  color: Color(0xFF111B21),
                ),
                decoration: const InputDecoration(
                  hintText: 'Message',
                  hintStyle: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 16,
                    color: Color(0xFF8696A0),
                  ),
                  border: InputBorder.none,
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(vertical: 11),
                ),
                onSubmitted: (_) => _sendMessage(),
              ),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: () => _sendMessage(),
            child: Container(
              width: 46,
              height: 46,
              decoration: const BoxDecoration(
                color: Color(0xFF00A884),
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: Color(0x28000000),
                    blurRadius: 4,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: const Icon(Icons.send_rounded, color: Colors.white, size: 21),
            ),
          ),
        ],
      ),
    );
  }
}
