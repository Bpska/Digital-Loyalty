import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/chat/status_feature.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/widgets/chat_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

class ChatListScreen extends ConsumerStatefulWidget {
  const ChatListScreen({super.key, this.scrollController});
  final ScrollController? scrollController;
  @override
  ConsumerState<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends ConsumerState<ChatListScreen>
    with TickerProviderStateMixin {
  static const _tabDuration = Duration(milliseconds: 220);
  TabController? _tabs;
  final _search = TextEditingController();
  final _searchFocus = FocusNode();
  final Set<String> _selectedIds = <String>{};
  final Set<String> _hiddenDeletedIds = <String>{};

  bool get _selectionMode => _selectedIds.isNotEmpty;

  void _toggleSelection(String id) {
    if (id.isEmpty) return;
    HapticFeedback.selectionClick();
    setState(() {
      if (_selectedIds.contains(id)) {
        _selectedIds.remove(id);
      } else {
        _selectedIds.add(id);
      }
    });
  }

  Future<void> _confirmAndDeleteSelected() async {
    final ids = _selectedIds.toList();
    if (ids.isEmpty) return;
    final count = ids.length;
    final label = count == 1 ? 'this chat' : '$count chats';

    // First confirmation
    final firstConfirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.tr('Delete chat?')),
        content: Text(
          context.tr('Do you want to delete $label from your chat list?'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(context.tr('Cancel')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFD64545),
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(context.tr('Delete')),
          ),
        ],
      ),
    );
    if (firstConfirm != true || !mounted) return;

    // Second confirmation
    final secondConfirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.tr('Are you sure?')),
        content: Text(
          context.tr(
            'Confirm again: delete $label permanently from your chat section?',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(context.tr('No')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFB42318),
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(context.tr('Yes, Delete')),
          ),
        ],
      ),
    );
    if (secondConfirm != true || !mounted) return;

    final service = ref.read(chatServiceProvider);
    setState(() {
      _hiddenDeletedIds.addAll(ids);
      _selectedIds.clear();
    });
    var failed = 0;
    for (final id in ids) {
      try {
        await service?.deleteThread(id);
      } catch (_) {
        failed++;
      }
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          failed == 0
              ? context.tr(count == 1 ? 'Chat deleted' : '$count chats deleted')
              : context.tr('Could not delete $failed chat(s).'),
        ),
      ),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final duration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : _tabDuration;
    final previous = _tabs;
    if (previous?.animationDuration == duration) return;
    _tabs = TabController(
      length: 3,
      initialIndex: previous?.index ?? 0,
      animationDuration: duration,
      vsync: this,
    );
    previous?.dispose();
  }

  @override
  void dispose() {
    _tabs?.dispose();
    _search.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    ref.invalidate(chatFeedStreamProvider);
    await ref.read(chatFeedStreamProvider.future);
  }

  void _openThread(Map<String, dynamic> data) async {
    final id = data['id']?.toString() ?? '';
    if (id.isEmpty) return;
    await Navigator.of(context, rootNavigator: true).push(
      CupertinoPageRoute<void>(
        builder: (_) => ChatThreadScreen(
          chatId: id,
          placeName: data['businessName']?.toString() ?? context.tr('Business'),
        ),
      ),
    );
    if (mounted) ref.invalidate(chatFeedStreamProvider);
  }

  @override
  Widget build(BuildContext context) {
    final tabs = _tabs!;
    final chats = ref.watch(chatListStreamProvider);
    final threads = (chats.value ?? <Map<String, dynamic>>[])
        .where((t) => !_hiddenDeletedIds.contains(t['id']?.toString() ?? ''))
        .toList();
    final rawStatuses =
        ref.watch(statusesStreamProvider).value ??
        const <Map<String, dynamic>>[];
    final statusGroupsMap = <String, List<Map<String, dynamic>>>{};
    for (final s in rawStatuses) {
      final key = (s['businessId'] ?? s['businessName'] ?? 'biz').toString();
      statusGroupsMap.putIfAbsent(key, () => []).add(s);
    }
    final statusGroups = statusGroupsMap.values.toList();
    return Scaffold(
      backgroundColor: context.heyLane.surface,
      floatingActionButton: Padding(
        padding: EdgeInsets.only(
          bottom:
              floatingTabBarBottom(context) +
              floatingTabBarHeight(context) +
              12,
        ),
        child: FloatingActionButton(
          heroTag: 'compose-lane-chat',
          tooltip: context.tr('New chat'),
          backgroundColor: const Color(0xFF07512F),
          foregroundColor: Colors.white,
          onPressed: () => showModalBottomSheet<void>(
            context: context,
            useRootNavigator: true,
            isScrollControlled: true,
            useSafeArea: true,
            backgroundColor: Colors.transparent,
            builder: (_) => const _NewChatSheet(),
          ),
          child: const Icon(Icons.add_comment_outlined),
        ),
      ),
      body: SafeArea(
        child: ResponsiveContent(
          child: LayoutBuilder(
            builder: (context, constraints) {
              return Column(
                children: [
                  _buildHeader(),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 0),
                    child: SizedBox(
                      width: double.infinity,
                      child: ChatGlass(
                        radius: 999,
                        blurBackdrop: true,
                        child: TextField(
                          key: const ValueKey('chat-search'),
                          controller: _search,
                          focusNode: _searchFocus,
                          onChanged: (_) => setState(() {}),
                          textInputAction: TextInputAction.search,
                          style: TextStyle(
                            fontSize: 15,
                            color: context.chatText,
                          ),
                          decoration: InputDecoration(
                            hintText: context.tr('Search conversations'),
                            hintStyle: TextStyle(
                              color: context.heyLane.adaptive(
                                const Color(0xFF84958C),
                                HeyLaneAppearance.darkMuted,
                              ),
                              fontWeight: FontWeight.w400,
                            ),
                            prefixIcon: Icon(
                              Icons.search_rounded,
                              color: context.heyLane.adaptive(
                                const Color(0xFF789084),
                                HeyLaneAppearance.darkMuted,
                              ),
                              size: 22,
                            ),
                            suffixIcon: _search.text.isEmpty
                                ? null
                                : IconButton(
                                    tooltip: context.tr('Clear search'),
                                    onPressed: () =>
                                        setState(() => _search.clear()),
                                    icon: const Icon(
                                      Icons.close_rounded,
                                      size: 19,
                                    ),
                                  ),
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            filled: false,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 18,
                              vertical: 14,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: _ChatFilterTabs(
                      controller: tabs,
                      counts: [
                        threads.length,
                        statusGroups.length,
                        threads.where(isBookingThread).length,
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                  Expanded(
                    child: TabBarView(
                      controller: tabs,
                      children: List.generate(
                        tabs.length,
                        (index) => Builder(
                          builder: (context) {
                            if (index == 1) {
                              final q = _search.text.trim().toLowerCase();
                              final filteredStatuses = q.isEmpty
                                  ? statusGroups
                                  : statusGroups.where((grp) {
                                      final first = grp.first;
                                      final text =
                                          '${first['businessName'] ?? ''} ${first['title'] ?? ''} ${first['caption'] ?? ''}'
                                              .toLowerCase();
                                      return text.contains(q);
                                    }).toList();
                              return RefreshIndicator(
                                color: context.chatAccent,
                                onRefresh: _refresh,
                                child: CustomScrollView(
                                  key: const PageStorageKey('chats-status'),
                                  physics: const AlwaysScrollableScrollPhysics(
                                    parent: BouncingScrollPhysics(),
                                  ),
                                  slivers: [
                                    if (filteredStatuses.isEmpty)
                                      SliverFillRemaining(
                                        hasScrollBody: false,
                                        child: _empty(
                                          context.tr(
                                            'No business statuses yet',
                                          ),
                                          context.tr(
                                            'When businesses post offers or updates, their status appears here.',
                                          ),
                                          Icons.amp_stories_outlined,
                                        ),
                                      )
                                    else
                                      SliverPadding(
                                        padding: const EdgeInsets.fromLTRB(
                                          20,
                                          4,
                                          20,
                                          110,
                                        ),
                                        sliver: SliverList.separated(
                                          itemCount: filteredStatuses.length,
                                          separatorBuilder: (_, _) =>
                                              const SizedBox(height: 10),
                                          itemBuilder: (_, idx) {
                                            final grp = filteredStatuses[idx];
                                            final first = grp.first;
                                            final bizName =
                                                (first['businessName'] ??
                                                        'Business')
                                                    .toString();
                                            final title =
                                                (first['title'] ??
                                                        'Status update')
                                                    .toString();
                                            final caption =
                                                (first['caption'] ?? '')
                                                    .toString();
                                            return GestureDetector(
                                              onTap: () {
                                                Navigator.of(
                                                  context,
                                                  rootNavigator: true,
                                                ).push(
                                                  PageRouteBuilder<void>(
                                                    opaque: false,
                                                    pageBuilder: (_, _, _) =>
                                                        StatusViewer(
                                                          statuses: grp,
                                                        ),
                                                    transitionsBuilder:
                                                        (_, anim, _, child) =>
                                                            FadeTransition(
                                                              opacity: anim,
                                                              child: child,
                                                            ),
                                                  ),
                                                );
                                              },
                                              child: ChatGlass(
                                                radius: 22,
                                                padding: const EdgeInsets.all(
                                                  14,
                                                ),
                                                child: Row(
                                                  children: [
                                                    Container(
                                                      padding:
                                                          const EdgeInsets.all(
                                                            2.5,
                                                          ),
                                                      decoration: BoxDecoration(
                                                        shape: BoxShape.circle,
                                                        border: Border.all(
                                                          color: const Color(
                                                            0xFF007F5F,
                                                          ),
                                                          width: 2.2,
                                                        ),
                                                      ),
                                                      child: HeyLaneAvatar(
                                                        name: bizName,
                                                        size: 46,
                                                      ),
                                                    ),
                                                    const SizedBox(width: 12),
                                                    Expanded(
                                                      child: Column(
                                                        crossAxisAlignment:
                                                            CrossAxisAlignment
                                                                .start,
                                                        children: [
                                                          Text(
                                                            bizName,
                                                            maxLines: 1,
                                                            overflow:
                                                                TextOverflow
                                                                    .ellipsis,
                                                            style: TextStyle(
                                                              fontFamily:
                                                                  'Geist',
                                                              fontSize: 15,
                                                              fontWeight:
                                                                  FontWeight
                                                                      .w700,
                                                              color: context
                                                                  .chatText,
                                                            ),
                                                          ),
                                                          const SizedBox(
                                                            height: 2,
                                                          ),
                                                          Text(
                                                            caption.isNotEmpty
                                                                ? '$title · $caption'
                                                                : title,
                                                            maxLines: 2,
                                                            overflow:
                                                                TextOverflow
                                                                    .ellipsis,
                                                            style: TextStyle(
                                                              fontSize: 12.5,
                                                              color: context
                                                                  .heyLane
                                                                  .muted,
                                                            ),
                                                          ),
                                                        ],
                                                      ),
                                                    ),
                                                    const SizedBox(width: 8),
                                                    Container(
                                                      padding:
                                                          const EdgeInsets.symmetric(
                                                            horizontal: 8,
                                                            vertical: 4,
                                                          ),
                                                      decoration: BoxDecoration(
                                                        color: const Color(
                                                          0x1A007F5F,
                                                        ),
                                                        borderRadius:
                                                            BorderRadius.circular(
                                                              999,
                                                            ),
                                                      ),
                                                      child: Text(
                                                        '${grp.length}',
                                                        style: const TextStyle(
                                                          fontSize: 11,
                                                          fontWeight:
                                                              FontWeight.w700,
                                                          color: Color(
                                                            0xFF007F5F,
                                                          ),
                                                        ),
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            );
                                          },
                                        ),
                                      ),
                                  ],
                                ),
                              );
                            }
                            final filtered = filterChatThreads(
                              threads,
                              filter: index == 2 ? 2 : 0,
                              query: _search.text,
                            );
                            return RefreshIndicator(
                              color: context.chatAccent,
                              onRefresh: _refresh,
                              child: CustomScrollView(
                                key: PageStorageKey('chats-$index'),
                                controller: index == 0
                                    ? widget.scrollController
                                    : null,
                                primary: false,
                                physics: const AlwaysScrollableScrollPhysics(
                                  parent: BouncingScrollPhysics(),
                                ),
                                slivers: [
                                  if (index == 2)
                                    SliverToBoxAdapter(
                                      child: Padding(
                                        padding: const EdgeInsets.fromLTRB(
                                          20,
                                          10,
                                          20,
                                          8,
                                        ),
                                        child: TextButton.icon(
                                          onPressed: () =>
                                              Navigator.of(
                                                context,
                                                rootNavigator: true,
                                              ).push(
                                                CupertinoPageRoute<void>(
                                                  builder: (_) =>
                                                      const MyBookingsScreen(),
                                                ),
                                              ),
                                          icon: const Icon(
                                            Icons.calendar_month_rounded,
                                            size: 18,
                                          ),
                                          label: Text(
                                            context.tr('View my bookings'),
                                          ),
                                        ),
                                      ),
                                    ),
                                  if (chats.isLoading && threads.isEmpty)
                                    SliverFillRemaining(
                                      hasScrollBody: false,
                                      child: Center(
                                        child: CircularProgressIndicator(
                                          color: context.chatAccent,
                                        ),
                                      ),
                                    )
                                  else if (chats.hasError && threads.isEmpty)
                                    SliverFillRemaining(
                                      hasScrollBody: false,
                                      child: _empty(
                                        context.tr('Could not load chats'),
                                        context.tr(
                                          'Check your connection and pull down to retry.',
                                        ),
                                        Icons.cloud_off_rounded,
                                        retry: true,
                                      ),
                                    )
                                  else if (filtered.isEmpty)
                                    SliverFillRemaining(
                                      hasScrollBody: false,
                                      child: _empty(
                                        context.tr(
                                          _search.text.isNotEmpty
                                              ? 'No matching conversations'
                                              : index == 1
                                              ? "You're all caught up"
                                              : index == 2
                                              ? 'No booking conversations yet'
                                              : 'Your next hello starts here',
                                        ),
                                        context.tr(
                                          _search.text.isNotEmpty
                                              ? 'Try a place name or a message.'
                                              : index == 1
                                              ? 'New messages will appear here.'
                                              : index == 2
                                              ? 'Booking updates from places will appear here.'
                                              : 'Tap the compose button to message a local place.',
                                        ),
                                        index == 1
                                            ? Icons.mark_chat_read_outlined
                                            : index == 2
                                            ? Icons.event_note_rounded
                                            : Icons.chat_bubble_outline_rounded,
                                      ),
                                    )
                                  else
                                    SliverPadding(
                                      padding: const EdgeInsets.fromLTRB(
                                        20,
                                        5,
                                        20,
                                        0,
                                      ),
                                      sliver: SliverList.builder(
                                        itemCount: filtered.length,
                                        itemBuilder: (_, i) =>
                                            _thread(filtered[i]),
                                      ),
                                    ),
                                  const SliverToBoxAdapter(
                                    child: SizedBox(height: 125),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _empty(
    String title,
    String subtitle,
    IconData icon, {
    bool retry = false,
  }) => Padding(
    padding: const EdgeInsets.fromLTRB(32, 35, 32, 70),
    child: Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        ChatGlass(
          radius: 26,
          padding: const EdgeInsets.all(21),
          child: Icon(icon, color: context.chatAccent, size: 34),
        ),
        const SizedBox(height: 20),
        Text(
          title,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 19,
            fontWeight: FontWeight.w600,
            color: context.chatText,
          ),
        ),
        const SizedBox(height: 9),
        Text(
          subtitle,
          textAlign: TextAlign.center,
          style: TextStyle(
            color: context.heyLane.adaptive(
              const Color(0xFF728779),
              HeyLaneAppearance.darkMuted,
            ),
            fontSize: 14,
            height: 1.5,
          ),
        ),
        if (retry)
          TextButton(onPressed: _refresh, child: Text(context.tr('Retry'))),
      ],
    ),
  );

  Widget _buildHeader() {
    if (_selectionMode) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(20, 10, 20, 8),
        child: ChatGlass(
          radius: 999,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            children: [
              IconButton(
                tooltip: context.tr('Cancel selection'),
                onPressed: () => setState(() => _selectedIds.clear()),
                icon: Icon(Icons.close_rounded, color: context.chatText),
              ),
              Expanded(
                child: Text(
                  '${_selectedIds.length} ${context.tr('selected')}',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: context.chatText,
                  ),
                ),
              ),
              IconButton(
                tooltip: context.tr('Delete selected'),
                onPressed: _confirmAndDeleteSelected,
                icon: const Icon(
                  Icons.delete_outline_rounded,
                  color: Color(0xFFD64545),
                ),
              ),
            ],
          ),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          ChatGlass(
            radius: 999,
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
            child: Text(
              context.tr('Chat'),
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                height: 1.1,
                letterSpacing: -0.4,
                color: context.chatText,
              ),
            ),
          ),
          ChatGlass(
            radius: 999,
            padding: const EdgeInsets.all(4),
            child: InkWell(
              borderRadius: BorderRadius.circular(999),
              onTap: () => AppShellController.pushNamed(context, '/profile'),
              child: Tooltip(
                message: context.tr('Profile'),
                child: Padding(
                  padding: const EdgeInsets.all(2),
                  child: CurrentUserAvatar(
                    size: 36,
                    fallbackName: context.tr('User'),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  (String, IconData, bool) _threadLabel(Map<String, dynamic> thread) {
    final messages = thread['messages'];
    final kinds = [
      thread['type'],
      if (messages is List)
        for (final message in messages.whereType<Map>()) message['type'],
    ].whereType<String>().map((type) => type.toLowerCase());
    if (kinds.any(
      (type) => ['order', 'order_card', 'qr_order'].contains(type),
    )) {
      return (context.tr('QR Order'), Icons.restaurant_rounded, true);
    }
    if (kinds.any(
      (type) => ['reservation', 'reservation_card'].contains(type),
    )) {
      return (context.tr('Reservation'), Icons.event_outlined, true);
    }
    if (isBookingThread(thread)) {
      return (context.tr('Booking'), Icons.calendar_today_outlined, false);
    }
    return (context.tr('Inquiry'), Icons.chat_bubble_outline, false);
  }

  Widget _thread(Map<String, dynamic> thread) {
    final appearance = context.heyLane;
    final name = thread['businessName']?.toString() ?? context.tr('Business');
    final message = thread['lastMessage']?.toString().trim();
    final unread = customerUnreadCount(thread);
    final date = DateTime.tryParse(
      thread['updatedAt']?.toString() ?? '',
    )?.toLocal();
    final now = DateTime.now();
    final time = date == null
        ? ''
        : DateUtils.isSameDay(date, now)
        ? DateFormat('h:mm a').format(date)
        : DateUtils.isSameDay(date, now.subtract(const Duration(days: 1)))
        ? context.tr('Yesterday')
        : now.difference(date).inDays < 7
        ? DateFormat('EEE').format(date)
        : DateFormat('d MMM').format(date);
    final (label, icon, purple) = _threadLabel(thread);
    final badgeColor = purple
        ? appearance.adaptive(const Color(0xFFF3EAFE), const Color(0xFF392451))
        : appearance.selection;
    final badgeInk = purple
        ? appearance.adaptive(const Color(0xFF572593), const Color(0xFFDDB7FF))
        : appearance.accent;
    final threadId = thread['id']?.toString() ?? '';
    final isSelected = _selectedIds.contains(threadId);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: isSelected
            ? appearance.accent.withValues(alpha: 0.12)
            : appearance.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(21),
          side: BorderSide(
            color: isSelected
                ? appearance.accent
                : appearance.border.withValues(alpha: .55),
            width: isSelected ? 1.5 : 1,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            if (_selectionMode) {
              _toggleSelection(threadId);
            } else {
              _openThread(thread);
            }
          },
          onLongPress: () => _toggleSelection(threadId),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 11),
            child: Row(
              children: [
                if (_selectionMode)
                  Padding(
                    padding: const EdgeInsets.only(right: 10),
                    child: Icon(
                      isSelected
                          ? Icons.check_circle_rounded
                          : Icons.radio_button_unchecked_rounded,
                      color: isSelected
                          ? appearance.accent
                          : appearance.secondaryText,
                      size: 24,
                    ),
                  ),
                HeyLaneAvatar(
                  name: name,
                  size: 48,
                  imageUrl:
                      (thread['businessImageUrl'] ?? thread['businessLogo'])
                          ?.toString(),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: appearance.text,
                        ),
                      ),
                      if (message != null && message.isNotEmpty)
                        Text(
                          message,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14,
                            color: appearance.secondaryText,
                          ),
                        ),
                      const SizedBox(height: 5),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          color: badgeColor,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(icon, color: badgeInk, size: 13),
                              const SizedBox(width: 5),
                              Flexible(
                                child: Text(
                                  label,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: badgeInk,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                if (time.isNotEmpty || unread > 0) ...[
                  const SizedBox(width: 5),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      if (time.isNotEmpty)
                        Text(
                          time,
                          style: TextStyle(
                            fontSize: 11,
                            color: appearance.secondaryText,
                          ),
                        ),
                      if (unread > 0)
                        Container(
                          margin: const EdgeInsets.only(top: 5),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF07512F),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            unread > 99 ? '99+' : '$unread',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
                Icon(Icons.chevron_right, size: 19, color: appearance.muted),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _NewChatSheet extends ConsumerStatefulWidget {
  const _NewChatSheet();
  @override
  ConsumerState<_NewChatSheet> createState() => _NewChatSheetState();
}

class _NewChatSheetState extends ConsumerState<_NewChatSheet> {
  String _query = '';
  String? _opening;

  Future<void> _open(Map<String, dynamic> business) async {
    if (_opening != null) return;
    final id = business['id']?.toString() ?? '';
    final name = business['name']?.toString() ?? 'Business';
    if (id.isEmpty) return;
    setState(() => _opening = id);
    try {
      final service = ref.read(chatServiceProvider);
      if (service == null) throw StateError('Please sign in to chat');
      final thread = await service.getOrCreateChat(
        businessId: id,
        businessName: name,
      );
      if (!mounted) return;
      final navigator = Navigator.of(context, rootNavigator: true);
      navigator.pop();
      navigator.push(
        CupertinoPageRoute<void>(
          builder: (_) => ChatThreadScreen(chatId: thread, placeName: name),
        ),
      );
    } catch (_) {
      if (mounted) {
        setState(() => _opening = null);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not open this chat. Please try again.'),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final feed = ref.watch(chatFeedStreamProvider);
    final businesses = ref
        .watch(availableBusinessesProvider)
        .where(
          (b) => '${b['name']} ${b['category']}'.toLowerCase().contains(
            _query.toLowerCase(),
          ),
        )
        .toList();
    return Padding(
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 35,
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Container(
        decoration: BoxDecoration(
          color: context.heyLane.adaptive(
            const Color(0xFFF1F7F3),
            HeyLaneAppearance.darkSurface,
          ),
          borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 36,
                height: 4,
                margin: const EdgeInsets.only(top: 12, bottom: 18),
                decoration: BoxDecoration(
                  color: const Color(0xFFB7C7BD),
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        context.tr('New conversation'),
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          color: context.chatText,
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: context.tr('Close'),
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 12, 24, 18),
                child: ChatGlass(
                  radius: 18,
                  child: TextField(
                    onChanged: (value) => setState(() => _query = value),
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded),
                      hintText: context.tr('Find a local place'),
                      filled: false,
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                    ),
                  ),
                ),
              ),
              Flexible(
                child: feed.isLoading
                    ? Padding(
                        padding: EdgeInsets.all(50),
                        child: CircularProgressIndicator(
                          color: context.chatAccent,
                        ),
                      )
                    : businesses.isEmpty
                    ? Padding(
                        padding: const EdgeInsets.all(40),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              context.tr(
                                feed.hasError
                                    ? 'Could not load places'
                                    : 'No places found',
                              ),
                            ),
                            if (feed.hasError)
                              TextButton(
                                onPressed: () =>
                                    ref.invalidate(chatFeedStreamProvider),
                                child: Text(context.tr('Retry')),
                              ),
                          ],
                        ),
                      )
                    : ListView.separated(
                        shrinkWrap: true,
                        keyboardDismissBehavior:
                            ScrollViewKeyboardDismissBehavior.onDrag,
                        padding: const EdgeInsets.fromLTRB(14, 0, 14, 24),
                        itemCount: businesses.length,
                        separatorBuilder: (_, i) => const SizedBox(height: 3),
                        itemBuilder: (_, index) {
                          final business = businesses[index];
                          return Material(
                            color: Colors.transparent,
                            borderRadius: BorderRadius.circular(18),
                            child: ListTile(
                              enabled: _opening == null,
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 7,
                              ),
                              leading: HeyLaneAvatar(
                                name: business['name']?.toString() ?? 'Place',
                                size: 44,
                              ),
                              title: Text(
                                business['name']?.toString() ?? 'Place',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: context.chatText,
                                ),
                              ),
                              subtitle: Text(
                                business['category']
                                        ?.toString()
                                        .replaceAll('_', ' ')
                                        .toLowerCase() ??
                                    '',
                              ),
                              trailing: _opening == business['id']
                                  ? const SizedBox(
                                      width: 20,
                                      height: 20,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : Icon(
                                      Icons.arrow_forward_ios_rounded,
                                      size: 14,
                                      color: context.chatAccent,
                                    ),
                              onTap: () => _open(business),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ChatFilterTabs extends StatelessWidget {
  const _ChatFilterTabs({required this.controller, required this.counts});

  final TabController controller;
  final List<int> counts;

  @override
  Widget build(BuildContext context) {
    final labels = [
      context.tr('All'),
      context.tr('Status'),
      context.tr('Bookings'),
    ];
    const icons = [
      Icons.chat_bubble_outline,
      Icons.donut_large_rounded,
      Icons.calendar_today_outlined,
    ];
    return Material(
      color: context.heyLane.surfaceMuted,
      borderRadius: BorderRadius.circular(20),
      clipBehavior: Clip.antiAlias,
      child: TabBar(
        controller: controller,
        onTap: (_) => HapticFeedback.selectionClick(),
        dividerHeight: 0,
        dividerColor: Colors.transparent,
        indicatorSize: TabBarIndicatorSize.tab,
        indicatorAnimation: TabIndicatorAnimation.linear,
        indicator: BoxDecoration(
          color: const Color(0xFF07512F),
          borderRadius: BorderRadius.circular(17),
        ),
        padding: const EdgeInsets.all(3),
        labelPadding: const EdgeInsets.symmetric(horizontal: 4),
        labelColor: Colors.white,
        unselectedLabelColor: context.chatText,
        labelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
        ),
        unselectedLabelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
        ),
        tabs: [
          for (var index = 0; index < labels.length; index++)
            Container(
              alignment: Alignment.center,
              constraints: const BoxConstraints(minHeight: 48),
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icons[index], size: 17),
                  const SizedBox(width: 5),
                  Text(labels[index], textAlign: TextAlign.center),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
