import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' show ImageFilter;
import 'package:flutter/foundation.dart' show compute;
// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/services/push_notification_service.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/widgets/chat_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/campaign_message_card.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/chat/booking_system.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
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
  bool _searching = false;
  String _query = '';
  Uint8List? _attachment;
  bool _picking = false;
  bool _sendingPhoto = false;

  @override
  void initState() {
    super.initState();
    PushNotificationService.activeChatId = widget.chatId;
    WidgetsBinding.instance.addPostFrameCallback((_) => _markAsRead());
  }

  @override
  void dispose() {
    if (PushNotificationService.activeChatId == widget.chatId) {
      PushNotificationService.activeChatId = null;
    }
    _textController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _markAsRead() {
    ref.read(chatServiceProvider)?.markAsRead(widget.chatId).then((_) {
      if (mounted) ref.invalidate(notificationsControllerProvider);
    });
  }

  Future<void> _pickImage(ImageSource source) async {
    if (_picking || _sendingPhoto) return;
    setState(() => _picking = true);
    try {
      final image = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1080,
        maxHeight: 1080,
        imageQuality: 72,
      );
      if (image == null) return;
      final bytes = await image.readAsBytes();
      if (bytes.length > 5 * 1024 * 1024) {
        throw StateError('Choose an image under 5 MB');
      }
      if (mounted) setState(() => _attachment = bytes);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Could not select this photo. Choose a JPEG, PNG or WebP under 5 MB.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _picking = false);
    }
  }

  void _attach() {
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      backgroundColor: context.heyLane.adaptive(const Color(0xFFF0F6F2), HeyLaneAppearance.darkSurface),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (sheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: Icon(
                  Icons.photo_library_outlined,
                  color: context.chatAccent,
                ),
                title: Text(context.tr('Photo library')),
                onTap: () {
                  Navigator.pop(sheet);
                  _pickImage(ImageSource.gallery);
                },
              ),
              ListTile(
                leading: Icon(
                  Icons.camera_alt_outlined,
                  color: context.chatAccent,
                ),
                title: Text(context.tr('Camera')),
                onTap: () {
                  Navigator.pop(sheet);
                  _pickImage(ImageSource.camera);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _sendMessage([String? text]) async {
    if (_sendingPhoto) return;
    final msg = (text ?? _textController.text).trim();
    final photo = _attachment;
    if (msg.isEmpty && photo == null) return;
    final tempId = 'local-${DateTime.now().microsecondsSinceEpoch}';
    final optimistic = <String, dynamic>{
      'id': tempId,
      'text': msg,
      'sender': 'CUSTOMER',
      'type': photo == null ? 'text' : 'image',
      'createdAt': DateTime.now().toIso8601String(),
      'pending': true,
      if (photo != null) 'localImage': photo,
    };
    if (text == null) _textController.clear();
    setState(() {
      _pendingMessages.insert(0, optimistic);
      _attachment = null;
      _sendingPhoto = photo != null;
    });
    try {
      Map<String, dynamic>? metadata;
      if (photo != null) {
        final mime = photo.length > 3 && photo[0] == 137 && photo[1] == 80
            ? 'png'
            : photo.length > 12 && String.fromCharCodes(photo.take(4)) == 'RIFF'
            ? 'webp'
            : 'jpeg';
        final b64 = await compute(base64Encode, photo);
        final uploaded = await LaneChatApiClient.request(
          'POST',
          '/customer/chat/media',
          data: {'image': 'data:image/$mime;base64,$b64'},
        );
        metadata = {'imageUrl': uploaded.data['imageUrl']};
      }
      final service = ref.read(chatServiceProvider);
      if (service == null) throw StateError('Sign in to send messages');
      final sent = await service.sendMessage(
        widget.chatId,
        msg,
        type: photo == null ? 'text' : 'image',
        metadata: metadata,
      );
      if (!mounted) return;
      setState(() {
        final index = _pendingMessages.indexWhere((p) => p['id'] == tempId);
        if (index >= 0) _pendingMessages[index] = sent;
      });
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          0,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          optimistic['pending'] = false;
          optimistic['failed'] = true;
        });
      }
    } finally {
      if (mounted) setState(() => _sendingPhoto = false);
    }
  }

  List<Map<String, dynamic>> _mergeMessages(
    List<Map<String, dynamic>> serverMessages,
  ) {
    final ids = serverMessages.map((m) => m['id']).toSet();
    _pendingMessages.removeWhere((p) => ids.contains(p['id']));
    final merged = [..._pendingMessages, ...serverMessages];
    merged.sort(
      (a, b) => (b['createdAt']?.toString() ?? '').compareTo(
        a['createdAt']?.toString() ?? '',
      ),
    );
    return merged
        .where(
          (m) =>
              _query.isEmpty ||
              (m['text']?.toString() ?? '').toLowerCase().contains(
                _query.toLowerCase(),
              ),
        )
        .toList();
  }

  Future<void> _openPlace() async {
    try {
      final response = await LaneChatApiClient.request(
        'GET',
        '/customer/chat/threads/${widget.chatId}',
      );
      final id = response.data?['thread']?['businessId']?.toString();
      if (!mounted || id == null || id.isEmpty) return;
      Navigator.of(context).push(
        CupertinoPageRoute<void>(
          builder: (_) => PlacePageScreen(businessId: id),
        ),
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not load this place. Please try again.'),
          ),
        );
      }
    }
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
            if (mounted) ref.invalidate(notificationsControllerProvider);
          } finally {
            if (mounted) _markingRead = false;
          }
        });
      }
    });

    final serverList = messagesAsync.value ?? _cachedMessages;
    final displayMessages = _mergeMessages(serverList);

    return Scaffold(
      backgroundColor: context.heyLane.adaptive(const Color(0xFFEBF2EC), HeyLaneAppearance.darkBackground),
      resizeToAvoidBottomInset: false,
      body: Column(
        children: [
          _buildHeader(context),
          if (_searching)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: ChatGlass(
                radius: 18,
                child: TextField(
                  autofocus: true,
                  onChanged: (value) => setState(() => _query = value),
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.search_rounded),
                    hintText: context.tr('Search messages'),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                  ),
                ),
              ),
            ),
          Expanded(
            child: Stack(
              children: [
                const Positioned.fill(
                  child: IgnorePointer(
                    child: RepaintBoundary(
                      child: CustomPaint(painter: _ChatWallpaper()),
                    ),
                  ),
                ),
                Positioned.fill(
                  child: messagesAsync.hasError && displayMessages.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.cloud_off_rounded,
                                size: 32,
                                color: context.chatAccent,
                              ),
                              const SizedBox(height: 12),
                              Text(context.tr('Could not load messages')),
                              TextButton(
                                onPressed: () => ref.invalidate(
                                  chatMessagesStreamProvider(widget.chatId),
                                ),
                                child: Text(context.tr('Retry')),
                              ),
                            ],
                          ),
                        )
                      : messagesAsync.isLoading && displayMessages.isEmpty
                      ? Center(
                          child: CircularProgressIndicator(
                            color: context.heyLane.adaptive(const Color(0xFF008069), HeyLaneAppearance.darkAccent),
                          ),
                        )
                      : displayMessages.isEmpty
                      ? Center(
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 10,
                            ),
                            decoration: BoxDecoration(
                              color: context.heyLane.adaptive(const Color(0xFFFFF3C4), const Color(0xFF3B3323)),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              _query.isNotEmpty
                                  ? context.tr('No matching messages')
                                  : context.tr('Say hello to {0}', {
                                      '0': widget.placeName,
                                    }),
                              style: HeyLaneType.body(
                                color: context.heyLane.adaptive(const Color(0xFF54656F), HeyLaneAppearance.darkMuted),
                              ),
                            ),
                          ),
                        )
                      : RepaintBoundary(
                          child: ListView.builder(
                          controller: _scrollController,
                          reverse: true,
                          physics: const BouncingScrollPhysics(),
                          padding: EdgeInsets.only(
                            left: 12,
                            right: 12,
                            top: 10,
                            bottom: 10,
                          ),
                          itemCount: displayMessages.length,
                          itemBuilder: (context, index) {
                            final message = displayMessages[index];
                            final date = DateTime.tryParse(
                              message['createdAt']?.toString() ?? '',
                            )?.toLocal();
                            final older = index + 1 < displayMessages.length
                                ? DateTime.tryParse(
                                    displayMessages[index + 1]['createdAt']
                                            ?.toString() ??
                                        '',
                                  )?.toLocal()
                                : null;
                            final showDate =
                                date != null &&
                                (older == null ||
                                    !DateUtils.isSameDay(date, older));
                            return Column(
                              children: [
                                if (showDate)
                                  Padding(
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 14,
                                    ),
                                    child: ChatGlass(
                                      radius: 12,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 5,
                                      ),
                                      child: Text(
                                        DateUtils.isSameDay(
                                              date,
                                              DateTime.now(),
                                            )
                                            ? context.tr('Today')
                                            : '${date.day}/${date.month}/${date.year}',
                                        style: TextStyle(
                                          color: context.heyLane.adaptive(const Color(0xFF5E7769), HeyLaneAppearance.darkMuted),
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                  ),
                                _buildMessageBubble(message, uid),
                              ],
                            );
                          },
                        )),  // closes RepaintBoundary
                ),
              ],
            ),
          ),
          if (_attachment != null)
            Container(
              padding: const EdgeInsets.all(12),
              color: context.heyLane.surface.withValues(alpha: .8),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.memory(
                      _attachment!,
                      width: 70,
                      height: 70,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(child: Text(context.tr('Photo ready to send'))),
                  IconButton(
                    tooltip: context.tr('Remove photo'),
                    onPressed: () => setState(() => _attachment = null),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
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
    final timeLabel = parsedTs != null
        ? _formatMessageTime(parsedTs.toLocal())
        : '';
    final metadata = data['metadata'] is Map<String, dynamic>
        ? data['metadata'] as Map<String, dynamic>
        : <String, dynamic>{};

    if (type == 'image') {
      return _buildImageMessage(data, metadata, isMe, timeLabel);
    }
    if (type == 'booking_card') {
      return BookingMessageCard(data: metadata, isMe: isMe);
    }
    if (type == 'campaign_card') {
      return Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Align(
          alignment: Alignment.centerLeft,
          child: CampaignMessageCard(data: metadata),
        ),
      );
    }
    if (type == 'status_update') return _buildStatusUpdate(text);

    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Align(
        alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          constraints: BoxConstraints(
            maxWidth: MediaQuery.of(context).size.width * 0.78,
          ),
          padding: const EdgeInsets.fromLTRB(12, 8, 10, 6),
          decoration: BoxDecoration(
            color: isMe
                ? context.heyLane.adaptive(const Color(0xFFD5EDD9), const Color(0xFF234236))
                : context.heyLane.surface.withValues(alpha: .95),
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
                style: TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 15,
                  height: 1.35,
                  color: context.heyLane.adaptive(const Color(0xFF111B21), HeyLaneAppearance.darkText),
                ),
              ),
              if (data['failed'] == true)
                TextButton.icon(
                  onPressed: () {
                    setState(() {
                      _pendingMessages.removeWhere(
                        (p) => p['id'] == data['id'],
                      );
                      if (data['localImage'] is Uint8List) {
                        _attachment = data['localImage'] as Uint8List;
                      }
                    });
                    _sendMessage(text);
                  },
                  icon: const Icon(Icons.refresh_rounded, size: 14),
                  label: Text(
                    context.tr('Not sent. Tap to retry'),
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFFB74A38),
                    ),
                  ),
                ),
              const SizedBox(height: 3),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (timeLabel.isNotEmpty)
                    Text(
                      timeLabel,
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 11,
                        color: context.heyLane.adaptive(const Color(0xFF667781), HeyLaneAppearance.darkMuted),
                      ),
                    ),
                  if (isMe) ...[
                    const SizedBox(width: 4),
                    Icon(
                      isPending
                          ? Icons.access_time_rounded
                          : (isSeen
                                ? Icons.done_all_rounded
                                : Icons.done_rounded),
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

  Widget _buildImageMessage(
    Map<String, dynamic> data,
    Map<String, dynamic> metadata,
    bool isMe,
    String timeLabel,
  ) {
    final url = metadata['imageUrl']?.toString() ?? '';
    final local = data['localImage'];
    final caption = data['text']?.toString() ?? '';
    final image = local is Uint8List
        ? Image.memory(local, width: 235, height: 210, fit: BoxFit.cover)
        : HeyLaneNetworkImage(url: url, width: 235, height: 210);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Align(
        alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          width: 243,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: isMe ? context.heyLane.adaptive(const Color(0xFFD5EDD9), const Color(0xFF234236)) : context.heyLane.surface,
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              GestureDetector(
                onTap: () => showDialog<void>(
                  context: context,
                  builder: (_) => Dialog(
                    backgroundColor: Colors.transparent,
                    insetPadding: const EdgeInsets.all(16),
                    child: Stack(
                      children: [
                        InteractiveViewer(
                          child: local is Uint8List
                              ? Image.memory(local)
                              : HeyLaneNetworkImage(
                                  url: url,
                                  fit: BoxFit.contain,
                                ),
                        ),
                        Positioned(
                          right: 0,
                          top: 0,
                          child: IconButton.filled(
                            tooltip: context.tr('Close'),
                            onPressed: () => Navigator.pop(context),
                            icon: const Icon(Icons.close_rounded),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: image,
                ),
              ),
              if (caption.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.all(8),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(caption),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.all(5),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      timeLabel,
                      style: TextStyle(
                        fontSize: 10,
                        color: context.heyLane.adaptive(const Color(0xFF6E8375), HeyLaneAppearance.darkMuted),
                      ),
                    ),
                    if (isMe) ...[
                      const SizedBox(width: 4),
                      Icon(
                        data['pending'] == true
                            ? Icons.schedule_rounded
                            : data['failed'] == true
                            ? Icons.error_outline_rounded
                            : data['seen'] == true
                            ? Icons.done_all_rounded
                            : Icons.done_rounded,
                        size: 14,
                        color: data['seen'] == true
                            ? const Color(0xFF3986B4)
                            : context.heyLane.adaptive(const Color(0xFF6E8375), HeyLaneAppearance.darkMuted),
                      ),
                    ],
                  ],
                ),
              ),
              if (data['failed'] == true)
                TextButton(
                  onPressed: () {
                    setState(() {
                      _pendingMessages.removeWhere(
                        (p) => p['id'] == data['id'],
                      );
                      if (local is Uint8List) _attachment = local;
                    });
                    _sendMessage(caption);
                  },
                  child: Text(context.tr('Not sent. Tap to retry')),
                ),
            ],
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
            color: context.heyLane.adaptive(const Color(0xFFE1F3FB), const Color(0xFF203E43)),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            text,
            style: TextStyle(
              fontFamily: 'Geist',
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: context.heyLane.adaptive(const Color(0xFF54656F), HeyLaneAppearance.darkMuted),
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
    final isDark = context.heyLane.isDark;
    final glassColor = isDark
        ? const Color(0xCC1C2228)
        : Colors.white.withValues(alpha: 0.78);
    final glassBorder = isDark
        ? Colors.white.withValues(alpha: 0.14)
        : Colors.black.withValues(alpha: 0.08);
    final glassShadow = BoxShadow(
      color: Colors.black.withValues(alpha: isDark ? 0.26 : 0.08),
      blurRadius: 18,
      offset: const Offset(0, 6),
    );

    return Padding(
      padding: EdgeInsets.fromLTRB(
        12,
        MediaQuery.of(context).padding.top + 8,
        12,
        10,
      ),
      child: Row(
        children: [
          // Separate circular Liquid Glass Back pill
          ClipOval(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
              child: Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: glassColor,
                  shape: BoxShape.circle,
                  border: Border.all(color: glassBorder, width: 1),
                  boxShadow: [glassShadow],
                ),
                child: IconButton(
                  tooltip: context.tr('Back'),
                  onPressed: () => Navigator.of(context).maybePop(),
                  icon: Icon(
                    Icons.arrow_back_ios_new_rounded,
                    color: context.chatText,
                    size: 19,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          // Separate Liquid Glass Business Profile pill
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                child: InkWell(
                  onTap: _openPlace,
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    height: 48,
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    decoration: BoxDecoration(
                      color: glassColor,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: glassBorder, width: 1),
                      boxShadow: [glassShadow],
                    ),
                    child: Row(
                      children: [
                        HeyLaneAvatar(name: widget.placeName, size: 34),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                widget.placeName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontFamily: 'Geist',
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: context.chatText,
                                ),
                              ),
                              Text(
                                context.tr('Business chat'),
                                style: TextStyle(
                                  fontSize: 10.5,
                                  color: context.heyLane.adaptive(
                                    const Color(0xFF789082),
                                    HeyLaneAppearance.darkMuted,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          // Separate circular Liquid Glass Search pill
          ClipOval(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
              child: Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: glassColor,
                  shape: BoxShape.circle,
                  border: Border.all(color: glassBorder, width: 1),
                  boxShadow: [glassShadow],
                ),
                child: IconButton(
                  tooltip: context.tr('Search messages'),
                  onPressed: () => setState(() {
                    _searching = !_searching;
                    if (!_searching) _query = '';
                  }),
                  icon: Icon(
                    _searching ? Icons.close_rounded : Icons.search_rounded,
                    color: context.chatText,
                    size: 20,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 6),
          // Separate circular Liquid Glass Place Info pill
          ClipOval(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
              child: Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: glassColor,
                  shape: BoxShape.circle,
                  border: Border.all(color: glassBorder, width: 1),
                  boxShadow: [glassShadow],
                ),
                child: IconButton(
                  tooltip: context.tr('View place'),
                  onPressed: _openPlace,
                  icon: Icon(
                    Icons.info_outline_rounded,
                    color: context.chatText,
                    size: 20,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildComposer(bool keyboardOpen, double bottomPadding) {
    final kb = MediaQuery.of(context).viewInsets.bottom;
    final isDark = context.heyLane.isDark;
    final glassColor = isDark
        ? const Color(0xCC1C2228)
        : Colors.white.withValues(alpha: 0.82);
    final glassBorder = isDark
        ? Colors.white.withValues(alpha: 0.14)
        : Colors.black.withValues(alpha: 0.08);
    return Padding(
      padding: EdgeInsets.fromLTRB(10, 6, 10, bottomPadding + kb + 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          // Separate Liquid Glass Attach Photo pill
          ClipOval(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
              child: Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: glassColor,
                  shape: BoxShape.circle,
                  border: Border.all(color: glassBorder, width: 1),
                ),
                child: IconButton(
                  tooltip: context.tr('Attach a photo'),
                  onPressed: _picking || _sendingPhoto ? null : _attach,
                  icon: Icon(
                    _picking ? Icons.hourglass_empty_rounded : Icons.add_rounded,
                    color: context.chatText,
                    size: 22,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 46, maxHeight: 120),
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2),
                  decoration: BoxDecoration(
                    color: glassColor,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: glassBorder, width: 1),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: isDark ? 0.22 : 0.06),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
              child: TextField(
                controller: _textController,
                minLines: 1,
                maxLines: 4,
                textInputAction: TextInputAction.send,
                scrollPadding: EdgeInsets.zero,
                style: TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 16,
                  color: context.heyLane.adaptive(const Color(0xFF111B21), HeyLaneAppearance.darkText),
                ),
                decoration: InputDecoration(
                  hintText: context.tr('Message'),
                  hintStyle: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 16,
                    color: Color(0xFF8696A0),
                  ),
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  filled: false,
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(vertical: 11),
                ),
                onSubmitted: (_) => _sendMessage(),
              ),
            ),
          ),
          ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: _sendingPhoto ? null : () => _sendMessage(),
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
              child: _sendingPhoto
                  ? const Padding(
                      padding: EdgeInsets.all(13),
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Icon(
                      Icons.arrow_upward_rounded,
                      color: Colors.white,
                      size: 23,
                    ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatWallpaper extends CustomPainter {
  const _ChatWallpaper();

  @override
  void paint(Canvas canvas, Size size) {
    // All shapes at very low opacity — exact WhatsApp feel
    final strokePaint = Paint()
      ..color = const Color(0xFF4D876A).withValues(alpha: .085)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0
      ..strokeCap = StrokeCap.round;

    final fillPaint = Paint()
      ..color = const Color(0xFF4D876A).withValues(alpha: .045)
      ..style = PaintingStyle.fill;

    // Grid step — tighter than before so it feels dense like WhatsApp
    const double stepX = 52;
    const double stepY = 52;

    // Stagger offsets for 5 shape types cycling across the grid
    for (double y = 10; y < size.height + stepY; y += stepY) {
      for (double x = 6; x < size.width + stepX; x += stepX) {
        final col = (x / stepX).floor();
        final row = (y / stepY).floor();
        final variant = (col * 3 + row * 7) % 10;
        final cx = x + (row.isEven ? 0 : stepX / 2);
        final cy = y;

        canvas.save();
        canvas.translate(cx, cy);

        switch (variant) {
          case 0: // small chat bubble
            canvas.rotate(0.15);
            final rr = RRect.fromRectAndRadius(
              const Rect.fromLTWH(-10, -7, 20, 14),
              const Radius.circular(5),
            );
            canvas.drawRRect(rr, strokePaint);
            canvas.drawLine(
              const Offset(-4, 7),
              const Offset(-8, 12),
              strokePaint,
            );
            break;

          case 1: // tiny heart
            final hPath = Path();
            hPath.moveTo(0, 2);
            hPath.cubicTo(-8, -6, -14, 2, 0, 10);
            hPath.cubicTo(14, 2, 8, -6, 0, 2);
            canvas.scale(0.5);
            canvas.drawPath(hPath, strokePaint);
            break;

          case 2: // small circle
            canvas.drawCircle(Offset.zero, 5, strokePaint);
            break;

          case 3: // double tick (WhatsApp read receipt style)
            strokePaint.strokeWidth = 1.1;
            canvas.drawLine(
              const Offset(-6, 0),
              const Offset(-2, 4),
              strokePaint,
            );
            canvas.drawLine(
              const Offset(-2, 4),
              const Offset(5, -4),
              strokePaint,
            );
            canvas.drawLine(
              const Offset(-3, 0),
              const Offset(1, 4),
              strokePaint,
            );
            canvas.drawLine(
              const Offset(1, 4),
              const Offset(8, -4),
              strokePaint,
            );
            strokePaint.strokeWidth = 1.0;
            break;

          case 4: // leaf / rounded diamond
            canvas.rotate(0.4);
            canvas.drawOval(
              const Rect.fromLTWH(-4, -8, 8, 16),
              strokePaint,
            );
            break;

          case 5: // tiny dot cluster (3 dots)
            canvas.drawCircle(const Offset(-5, 0), 2, fillPaint);
            canvas.drawCircle(const Offset(0, 0), 2, fillPaint);
            canvas.drawCircle(const Offset(5, 0), 2, fillPaint);
            break;

          case 6: // asterisk / star lines
            for (int i = 0; i < 4; i++) {
              canvas.save();
              canvas.rotate(i * 0.785); // 45°
              canvas.drawLine(
                const Offset(0, -6),
                const Offset(0, 6),
                strokePaint,
              );
              canvas.restore();
            }
            break;

          case 7: // small rounded square
            canvas.rotate(0.3);
            canvas.drawRRect(
              RRect.fromRectAndRadius(
                const Rect.fromLTWH(-5, -5, 10, 10),
                const Radius.circular(3),
              ),
              strokePaint,
            );
            break;

          case 8: // arc (smile)
            canvas.drawArc(
              const Rect.fromLTWH(-6, -4, 12, 12),
              0.3,
              2.5,
              false,
              strokePaint,
            );
            break;

          case 9: // tiny triangle
            final triPath = Path()
              ..moveTo(0, -6)
              ..lineTo(5, 4)
              ..lineTo(-5, 4)
              ..close();
            canvas.drawPath(triPath, strokePaint);
            break;
        }

        canvas.restore();
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
