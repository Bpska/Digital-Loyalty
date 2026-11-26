import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/chat/status_feature.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';

class ChatListScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;

  const ChatListScreen({super.key, this.scrollController});

  @override
  ConsumerState<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends ConsumerState<ChatListScreen> {
  int _selectedFilterIndex = 0;

  @override
  Widget build(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;
    final bottomInset = MediaQuery.of(context).padding.bottom;
    final chatListAsync = ref.watch(chatListStreamProvider);

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SingleChildScrollView(
        controller: widget.scrollController,
        padding: EdgeInsets.fromLTRB(0, topPadding + HeyLaneSpacing.s2, 0, bottomInset + 128),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // TITLE & HEADER
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Row(
                children: [
                  Text('Chat', style: HeyLaneType.displayL()),
                  const Spacer(),
                  GestureDetector(
                    onTap: () => Navigator.of(context).pushNamed('/search'),
                    child: Container(
                      width: 44, height: 44,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle, color: HeyLaneColors.white,
                        border: Border.all(color: HeyLaneColors.hairlineStrong),
                      ),
                      child: const Center(
                        child: HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.ink),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => _openStartChatSheet(context),
                    child: Container(
                      width: 44, height: 44,
                      decoration: const BoxDecoration(shape: BoxShape.circle, color: HeyLaneColors.night),
                      child: const Center(
                        child: HeyLaneIcon(HeyLaneIconName.uiPlus, size: 20, color: HeyLaneColors.gold),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // SEGMENTED CONTROL
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Container(
                height: 40, padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(color: HeyLaneColors.segment, borderRadius: BorderRadius.circular(999)),
                child: Row(
                  children: [
                    _buildSegmentButton(title: 'All', index: 0, chatListAsync: chatListAsync),
                    _buildSegmentButton(title: 'Unread', index: 1, chatListAsync: chatListAsync),
                    _buildSegmentButton(title: 'Bookings', index: 2, chatListAsync: chatListAsync),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 8),

            // STATUS SECTION (24h business stories)
            const StatusSection(),

            // CHAT ROWS
            chatListAsync.when(
              loading: () => _buildLoadingSkeletons(),
              error: (_, __) => _buildErrorState(),
              data: (threads) {
                final docs = _filterDocs(threads);
                if (docs.isEmpty) return _buildEmptyState();
                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
                  child: Column(
                    children: docs.map((doc) => _buildThreadRow(context, doc)).toList(),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  List<Map<String, dynamic>> _filterDocs(List<Map<String, dynamic>> docs) {
    if (_selectedFilterIndex == 1) {
      return docs.where((data) {
        return (data['unreadCount_user'] as int? ?? data['unreadCount'] as int? ?? 0) > 0;
      }).toList();
    } else if (_selectedFilterIndex == 2) {
      return docs.where((data) {
        final type = data['type'] as String? ?? '';
        return type == 'booking' || type == 'table';
      }).toList();
    }
    return docs;
  }

  Widget _buildSegmentButton({
    required String title,
    required int index,
    required AsyncValue<List<Map<String, dynamic>>> chatListAsync,
  }) {
    final isSelected = _selectedFilterIndex == index;
    int? badgeCount;
    if (index == 1) {
      chatListAsync.whenData((list) {
        final count = list.where((data) {
          return (data['unreadCount_user'] as int? ?? data['unreadCount'] as int? ?? 0) > 0;
        }).length;
        if (count > 0) badgeCount = count;
      });
    }

    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedFilterIndex = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          decoration: BoxDecoration(
            color: isSelected ? HeyLaneColors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(999),
            boxShadow: isSelected
                ? [BoxShadow(color: HeyLaneColors.night.withValues(alpha: 0.12), blurRadius: 6, offset: const Offset(0, 2))]
                : null,
          ),
          child: Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(title, style: TextStyle(
                  fontFamily: 'Geist', fontSize: 13.5,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                  color: isSelected ? HeyLaneColors.ink : HeyLaneColors.ink2,
                )),
                if (badgeCount != null) ...[
                  const SizedBox(width: 6),
                  Container(
                    width: 18, height: 18,
                    decoration: const BoxDecoration(color: HeyLaneColors.sos, shape: BoxShape.circle),
                    child: Center(child: Text('$badgeCount', style: const TextStyle(
                      fontFamily: 'Geist', fontSize: 10.5, fontWeight: FontWeight.w700, color: Colors.white,
                    ))),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildThreadRow(BuildContext context, Map<String, dynamic> data) {
    final name = data['businessName'] as String? ?? data['customerName'] as String? ?? 'Business';
    final lastMessage = data['lastMessage'] as String? ?? 'Tap to chat';
    final unread = (data['unreadCount_user'] as int? ?? 0) > 0;
    final rawTime = data['updatedAt'] as String?;
    final parsed = rawTime != null ? DateTime.tryParse(rawTime) : null;
    final timeLabel = parsed != null ? _formatTime(parsed.toLocal()) : '';
    final chatId = data['id']?.toString() ?? '';

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Navigator.of(context, rootNavigator: true).push(
          MaterialPageRoute(
            fullscreenDialog: true,
            builder: (_) => ChatThreadScreen(chatId: chatId, placeName: name),
          ),
        );
      },
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: HeyLaneColors.hairline)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            HeyLaneAvatar(name: name, size: 52, ring: HeyLaneAvatarRing.pointsProgress, progress: 0.0),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(child: Text(name, style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16), maxLines: 1, overflow: TextOverflow.ellipsis)),
                      Text(timeLabel, style: HeyLaneType.caption(color: unread ? HeyLaneColors.emerald : HeyLaneColors.ink3).copyWith(fontWeight: unread ? FontWeight.w600 : FontWeight.w400)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Expanded(child: Text(lastMessage, style: TextStyle(
                        fontFamily: 'Geist', fontSize: 14, height: 1.35,
                        fontWeight: unread ? FontWeight.w600 : FontWeight.w400,
                        color: unread ? HeyLaneColors.ink : HeyLaneColors.ink3,
                      ), maxLines: 1, overflow: TextOverflow.ellipsis)),
                      if (unread) ...[
                        const SizedBox(width: 8),
                        Container(width: 10, height: 10, decoration: const BoxDecoration(color: HeyLaneColors.emerald, shape: BoxShape.circle)),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatTime(DateTime dt) {
    final now = DateTime.now();
    final diff = now.difference(dt);
    if (diff.inMinutes < 1) return 'now';
    if (diff.inHours < 1) return '${diff.inMinutes}m';
    if (diff.inHours < 24) return '${diff.inHours}h';
    if (diff.inDays < 7) return '${diff.inDays}d';
    return '${dt.day}/${dt.month}';
  }

  Widget _buildLoadingSkeletons() {
    return Padding(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      child: Column(
        children: List.generate(4, (index) => Container(
          margin: const EdgeInsets.only(bottom: 16), height: 72,
          decoration: BoxDecoration(color: HeyLaneColors.white, borderRadius: BorderRadius.circular(16)),
        )),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 60),
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64, height: 64,
              decoration: const BoxDecoration(color: HeyLaneColors.paper2, shape: BoxShape.circle),
              child: const Center(child: HeyLaneIcon(HeyLaneIconName.tabChat, size: 28, color: HeyLaneColors.ink3)),
            ),
            const SizedBox(height: 16),
            Text('No messages yet', style: HeyLaneType.title3()),
            const SizedBox(height: 8),
            Text('Message a place from its page or the map.', style: HeyLaneType.body(color: HeyLaneColors.ink3), textAlign: TextAlign.center),
            const SizedBox(height: 20),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: HeyLaneColors.emerald, foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12), elevation: 0,
              ),
              onPressed: () => _openStartChatSheet(context),
              child: Text('Start a Chat', style: HeyLaneType.label(color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }

  void _openStartChatSheet(BuildContext context) {
    final businesses = ref.read(availableBusinessesProvider);
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: HeyLaneColors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Message a Business', style: HeyLaneType.title3()),
                const SizedBox(height: 6),
                Text(
                  'Choose a business to start a live chat.',
                  style: HeyLaneType.body(color: HeyLaneColors.ink3),
                ),
                const SizedBox(height: 16),
                if (businesses.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 20),
                    child: Center(
                      child: TextButton(
                        onPressed: () {
                          Navigator.pop(sheetCtx);
                          AppShellController.selectTab(HeyLaneTab.laneMaps);
                        },
                        child: const Text('Explore businesses on Lane Map'),
                      ),
                    ),
                  )
                else
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 320),
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: businesses.length,
                      separatorBuilder: (_, __) => const Divider(height: 1),
                      itemBuilder: (_, idx) {
                        final biz = businesses[idx];
                        final bizId = biz['id']?.toString() ?? '';
                        final bizName = biz['name']?.toString() ?? 'Business';
                        final bizCat = biz['category']?.toString() ?? '';
                        return ListTile(
                          leading: HeyLaneAvatar(name: bizName, size: 42),
                          title: Text(bizName, style: HeyLaneType.label()),
                          subtitle: bizCat.isNotEmpty ? Text(bizCat) : null,
                          trailing: const Icon(Icons.chat_bubble_outline, color: HeyLaneColors.emerald),
                          onTap: () async {
                            Navigator.pop(sheetCtx);
                            final chatSvc = ref.read(chatServiceProvider);
                            if (chatSvc == null) return;
                            try {
                              final chatId = await chatSvc.getOrCreateChat(
                                businessId: bizId,
                                businessName: bizName,
                              );
                              if (context.mounted) {
                                Navigator.of(context, rootNavigator: true).push(
                                  MaterialPageRoute(
                                    fullscreenDialog: true,
                                    builder: (_) => ChatThreadScreen(chatId: chatId, placeName: bizName),
                                  ),
                                );
                              }
                            } catch (_) {}
                          },
                        );
                      },
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildErrorState() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 60),
      child: Center(
        child: Column(
          children: [
            const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 36, color: HeyLaneColors.sos),
            const SizedBox(height: 12),
            Text('Could not load chats', style: HeyLaneType.title3()),
            const SizedBox(height: 6),
            Text('Please check your connection and retry.', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: () => ref.invalidate(chatListStreamProvider),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}
