import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:ui' show ImageFilter;
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/chat/status_feature.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/screens/notifications_screen.dart';
import 'package:scanloyal_customer/widgets/chat_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';

class ChatListScreen extends ConsumerStatefulWidget {
  const ChatListScreen({super.key, this.scrollController});
  final ScrollController? scrollController;
  @override
  ConsumerState<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends ConsumerState<ChatListScreen>
    with TickerProviderStateMixin {
  static const _tabDuration = Duration(milliseconds: 420);
  TabController? _tabs;
  final _search = TextEditingController();
  final _searchFocus = FocusNode();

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

  void _select(int index) {
    final tabs = _tabs!;
    if (tabs.index == index) return;
    HapticFeedback.selectionClick();
    tabs.animateTo(index, curve: Curves.easeOutCubic);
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
    final threads = chats.value ?? <Map<String, dynamic>>[];
    final rawStatuses = ref.watch(statusesStreamProvider).value ?? const <Map<String, dynamic>>[];
    final statusGroupsMap = <String, List<Map<String, dynamic>>>{};
    for (final s in rawStatuses) {
      final key = (s['businessId'] ?? s['businessName'] ?? 'biz').toString();
      statusGroupsMap.putIfAbsent(key, () => []).add(s);
    }
    final statusGroups = statusGroupsMap.values.toList();
    final alerts = ref.watch(
      notificationsControllerProvider.select(
        (snapshot) => snapshot.value?.items.where((n) => !n.isRead).length ?? 0,
      ),
    );
    return Scaffold(
      backgroundColor: context.heyLane.adaptive(const Color(0xFFF2F6F3), HeyLaneAppearance.darkBackground),
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [context.heyLane.adaptive(const Color(0xFFE1F0E9), HeyLaneAppearance.darkSurface), context.heyLane.adaptive(const Color(0xFFF8F9F6), HeyLaneAppearance.darkBackground), context.heyLane.adaptive(const Color(0xFFF1F4F0), HeyLaneAppearance.darkBackground)],
            stops: [0, .5, 1],
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(22, 12, 20, 16),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Lane Chat',
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 34,
                              letterSpacing: -1.3,
                              fontWeight: FontWeight.w700,
                              color: context.chatText,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            context.tr('A little closer to your neighborhood.'),
                            style: TextStyle(
                              fontSize: 12,
                              color: context.heyLane.adaptive(const Color(0xFF617D70), HeyLaneAppearance.darkMuted),
                            ),
                          ),
                        ],
                      ),
                    ),
                    ChatGlassButton(
                      icon: Icons.edit_square,
                      label: context.tr('New chat'),
                      filled: true,
                      onPressed: () => showModalBottomSheet<void>(
                        context: context,
                        useRootNavigator: true,
                        isScrollControlled: true,
                        backgroundColor: Colors.transparent,
                        builder: (_) => const _NewChatSheet(),
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: ChatGlass(
                  radius: 19,
                  child: TextField(
                    key: const ValueKey('chat-search'),
                    controller: _search,
                    focusNode: _searchFocus,
                    onChanged: (_) => setState(() {}),
                    textInputAction: TextInputAction.search,
                    style: TextStyle(fontSize: 15, color: context.chatText),
                    decoration: InputDecoration(
                      hintText: context.tr('Search conversations'),
                      hintStyle: TextStyle(
                        color: context.heyLane.adaptive(const Color(0xFF84958C), HeyLaneAppearance.darkMuted),
                        fontWeight: FontWeight.w400,
                      ),
                      prefixIcon: Icon(
                        Icons.search_rounded,
                        color: context.heyLane.adaptive(const Color(0xFF789084), HeyLaneAppearance.darkMuted),
                        size: 22,
                      ),
                      suffixIcon: _search.text.isEmpty
                          ? null
                          : IconButton(
                              tooltip: context.tr('Clear search'),
                              onPressed: () => setState(() => _search.clear()),
                              icon: const Icon(Icons.close_rounded, size: 19),
                            ),
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      filled: false,
                      contentPadding: const EdgeInsets.symmetric(vertical: 15),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: ListenableBuilder(
                  listenable: tabs,
                  builder: (context, _) => _LiquidGlassTabs(
                    filter: tabs.index,
                    unread: statusGroups.length,
                    labels: [
                      context.tr('All'),
                      context.tr('Status'),
                      context.tr('Bookings'),
                    ],
                    onSelect: _select,
                    duration: tabs.animationDuration,
                  ),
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
                                  final text = '${first['businessName'] ?? ''} ${first['title'] ?? ''} ${first['caption'] ?? ''}'.toLowerCase();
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
                                      context.tr('No business statuses yet'),
                                      context.tr('When businesses post offers or updates, their status appears here.'),
                                      Icons.amp_stories_outlined,
                                    ),
                                  )
                                else
                                  SliverPadding(
                                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 110),
                                    sliver: SliverList.separated(
                                      itemCount: filteredStatuses.length,
                                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                                      itemBuilder: (_, idx) {
                                        final grp = filteredStatuses[idx];
                                        final first = grp.first;
                                        final bizName = (first['businessName'] ?? 'Business').toString();
                                        final title = (first['title'] ?? 'Status update').toString();
                                        final caption = (first['caption'] ?? '').toString();
                                        return GestureDetector(
                                          onTap: () {
                                            Navigator.of(context, rootNavigator: true).push(
                                              PageRouteBuilder<void>(
                                                opaque: false,
                                                pageBuilder: (_, _, _) => StatusViewer(statuses: grp),
                                                transitionsBuilder: (_, anim, _, child) =>
                                                    FadeTransition(opacity: anim, child: child),
                                              ),
                                            );
                                          },
                                          child: ChatGlass(
                                            radius: 22,
                                            padding: const EdgeInsets.all(14),
                                            child: Row(
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.all(2.5),
                                                  decoration: BoxDecoration(
                                                    shape: BoxShape.circle,
                                                    border: Border.all(
                                                      color: const Color(0xFF007F5F),
                                                      width: 2.2,
                                                    ),
                                                  ),
                                                  child: HeyLaneAvatar(name: bizName, size: 46),
                                                ),
                                                const SizedBox(width: 12),
                                                Expanded(
                                                  child: Column(
                                                    crossAxisAlignment: CrossAxisAlignment.start,
                                                    children: [
                                                      Text(
                                                        bizName,
                                                        maxLines: 1,
                                                        overflow: TextOverflow.ellipsis,
                                                        style: TextStyle(
                                                          fontFamily: 'Geist',
                                                          fontSize: 15,
                                                          fontWeight: FontWeight.w700,
                                                          color: context.chatText,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 2),
                                                      Text(
                                                        caption.isNotEmpty ? '$title · $caption' : title,
                                                        maxLines: 2,
                                                        overflow: TextOverflow.ellipsis,
                                                        style: TextStyle(
                                                          fontSize: 12.5,
                                                          color: context.heyLane.muted,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                                const SizedBox(width: 8),
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                                  decoration: BoxDecoration(
                                                    color: const Color(0x1A007F5F),
                                                    borderRadius: BorderRadius.circular(999),
                                                  ),
                                                  child: Text(
                                                    '${grp.length}',
                                                    style: const TextStyle(
                                                      fontSize: 11,
                                                      fontWeight: FontWeight.w700,
                                                      color: Color(0xFF007F5F),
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
                              if (index == 0 && _search.text.isEmpty)
                                const SliverToBoxAdapter(
                                  child: StatusSection(),
                                ),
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
                                    itemBuilder: (_, i) => _thread(filtered[i]),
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
            color: context.heyLane.adaptive(const Color(0xFF728779), HeyLaneAppearance.darkMuted),
            fontSize: 14,
            height: 1.5,
          ),
        ),
        if (retry)
          TextButton(onPressed: _refresh, child: Text(context.tr('Retry'))),
      ],
    ),
  );

  Widget _thread(Map<String, dynamic> thread) {
    final name = thread['businessName']?.toString() ?? context.tr('Business');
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
        : DateFormat('d MMM').format(date);
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: () => _openThread(thread),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 15, horizontal: 3),
            child: Row(
              children: [
                Stack(
                  children: [
                    HeyLaneAvatar(name: name, size: 56),
                    if (isBookingThread(thread))
                      Positioned(
                        bottom: 0,
                        right: 0,
                        child: Container(
                          padding: const EdgeInsets.all(4),
                          decoration: BoxDecoration(
                            color: chatGreen,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 2),
                          ),
                          child: const Icon(
                            Icons.calendar_today_rounded,
                            size: 10,
                            color: Colors.white,
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: unread > 0
                                    ? FontWeight.w700
                                    : FontWeight.w600,
                                color: context.chatText,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            time,
                            style: TextStyle(
                              fontSize: 11,
                              color: unread > 0
                                  ? context.chatAccent
                                  : const Color(0xFF8B998F),
                              fontWeight: unread > 0
                                  ? FontWeight.w600
                                  : FontWeight.w400,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 7),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              thread['lastMessage']?.toString().isNotEmpty ==
                                      true
                                  ? thread['lastMessage'].toString()
                                  : context.tr('Say hello'),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 13,
                                height: 1.3,
                                color: unread > 0
                                    ? context.heyLane.adaptive(const Color(0xFF3E594C), HeyLaneAppearance.darkText)
                                    : context.heyLane.adaptive(const Color(0xFF819084), HeyLaneAppearance.darkMuted),
                                fontWeight: unread > 0
                                    ? FontWeight.w500
                                    : FontWeight.w400,
                              ),
                            ),
                          ),
                          if (unread > 0)
                            Container(
                              margin: const EdgeInsets.only(left: 10),
                              constraints: const BoxConstraints(minWidth: 22),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: chatGreen,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                unread > 99 ? '99+' : '$unread',
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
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
          color: context.heyLane.adaptive(const Color(0xFFF1F7F3), HeyLaneAppearance.darkSurface),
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
                        child: CircularProgressIndicator(color: context.chatAccent),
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
                          return Material(color: Colors.transparent, borderRadius: BorderRadius.circular(18), child: ListTile(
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
                          ));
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

// ── Liquid Glass Tab Bar ───────────────────────────────────────────────────
class _LiquidGlassTabs extends StatelessWidget {
  const _LiquidGlassTabs({
    required this.filter,
    required this.unread,
    required this.labels,
    required this.onSelect,
    required this.duration,
  });

  final int filter;
  final int unread;
  final List<String> labels;
  final void Function(int) onSelect;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(26),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
        child: Container(
          height: 53,
          padding: const EdgeInsets.all(5),
          decoration: BoxDecoration(
            color: context.heyLane.adaptive(const Color(0xB8D6EFE2), HeyLaneAppearance.darkRaised),
            borderRadius: BorderRadius.circular(26),
            border: Border.all(color: context.heyLane.adaptive(const Color(0xCCFFFFFF), HeyLaneAppearance.darkOutline), width: 1.2),
            boxShadow: const [
              BoxShadow(
                color: Color(0x18006644),
                blurRadius: 20,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final width = constraints.maxWidth / 3;
              return Stack(
                children: [
                  AnimatedPositioned(
                    left: width * filter,
                    top: 0,
                    bottom: 0,
                    width: width,
                    duration: duration,
                    curve: Curves.easeOutCubic,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xE0007F65), Color(0xCC00A37A)],
                        ),
                        borderRadius: BorderRadius.circular(21),
                        border: Border.all(
                          color: const Color(0x66FFFFFF),
                          width: 1,
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x4400A37A),
                            blurRadius: 14,
                            offset: Offset(0, 3),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Row(
                    children: List.generate(labels.length, (index) {
                      final active = filter == index;
                      return Expanded(
                        child: Semantics(
                          selected: active,
                          button: true,
                          label: labels[index],
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () => onSelect(index),
                            child: SizedBox(
                              height: 43,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  AnimatedDefaultTextStyle(
                                    duration: duration,
                                    style: TextStyle(
                                      fontFamily: 'Geist',
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: active
                                          ? Colors.white
                                          : context.heyLane.adaptive(const Color(0xFF2D6150), HeyLaneAppearance.darkMuted),
                                    ),
                                    child: Text(labels[index]),
                                  ),
                                  if (index == 1 && unread > 0) ...[
                                    const SizedBox(width: 5),
                                    AnimatedContainer(
                                      duration: duration,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 5,
                                        vertical: 1,
                                      ),
                                      decoration: BoxDecoration(
                                        color: active
                                            ? const Color(0x44FFFFFF)
                                            : const Color(0xFF007F65),
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Text(
                                        '$unread',
                                        style: const TextStyle(
                                          fontSize: 10,
                                          color: Colors.white,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
