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

class _ChatListScreenState extends ConsumerState<ChatListScreen> {
  final _pages = PageController();
  final _search = TextEditingController();
  final _searchFocus = FocusNode();
  int _filter = 0;

  @override
  void dispose() {
    _pages.dispose();
    _search.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  void _select(int index) {
    HapticFeedback.selectionClick();
    final reduced = MediaQuery.of(context).disableAnimations;
    if (reduced) {
      _pages.jumpToPage(index);
    } else {
      _pages.animateToPage(
        index,
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeOutCubic,
      );
    }
    setState(() => _filter = index);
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
    final chats = ref.watch(chatListStreamProvider);
    final threads = chats.value ?? <Map<String, dynamic>>[];
    final unread = threads.where((t) => customerUnreadCount(t) > 0).length;
    final alerts =
        ref
            .watch(notificationsControllerProvider)
            .value
            ?.items
            .where((n) => !n.isRead)
            .length ??
        0;
    return Scaffold(
      backgroundColor: const Color(0xFFF2F6F3),
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFE1F0E9), Color(0xFFF8F9F6), Color(0xFFF1F4F0)],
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
                            context.tr('Chats'),
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 34,
                              letterSpacing: -1.3,
                              fontWeight: FontWeight.w700,
                              color: chatInk,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            context.tr('A little closer to your neighborhood.'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: Color(0xFF617D70),
                            ),
                          ),
                        ],
                      ),
                    ),
                    ChatGlassButton(
                      icon: Icons.notifications_none_rounded,
                      label: context.tr('Notifications'),
                      badge: alerts,
                      onPressed: () =>
                          Navigator.of(context, rootNavigator: true).push(
                            CupertinoPageRoute<void>(
                              builder: (_) => const NotificationsScreen(),
                            ),
                          ),
                    ),
                    const SizedBox(width: 9),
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
                    style: const TextStyle(fontSize: 15, color: chatInk),
                    decoration: InputDecoration(
                      hintText: context.tr('Search conversations'),
                      hintStyle: const TextStyle(
                        color: Color(0xFF84958C),
                        fontWeight: FontWeight.w400,
                      ),
                      prefixIcon: const Icon(
                        Icons.search_rounded,
                        color: Color(0xFF789084),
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
                child: _LiquidGlassTabs(
                  filter: _filter,
                  unread: unread,
                  labels: [
                    context.tr('All'),
                    context.tr('Unread'),
                    context.tr('Bookings'),
                  ],
                  onSelect: _select,
                  disabled: MediaQuery.of(context).disableAnimations,
                ),
              ),
              const SizedBox(height: 10),
              Expanded(
                child: PageView.builder(
                  controller: _pages,
                  itemCount: 3,
                  onPageChanged: (index) => setState(() => _filter = index),
                  itemBuilder: (context, index) {
                    final filtered = filterChatThreads(
                      threads,
                      filter: index,
                      query: _search.text,
                    );
                    return RefreshIndicator(
                      color: chatGreen,
                      onRefresh: _refresh,
                      child: CustomScrollView(
                        key: PageStorageKey('chats-$index'),
                        controller: index == 0 ? widget.scrollController : null,
                        physics: const AlwaysScrollableScrollPhysics(
                          parent: BouncingScrollPhysics(),
                        ),
                        slivers: [
                          if (index == 0 && _search.text.isEmpty)
                            const SliverToBoxAdapter(child: StatusSection()),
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
                                  label: Text(context.tr('View my bookings')),
                                ),
                              ),
                            ),
                          if (chats.isLoading && threads.isEmpty)
                            const SliverFillRemaining(
                              hasScrollBody: false,
                              child: Center(
                                child: CircularProgressIndicator(
                                  color: chatGreen,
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
                              padding: const EdgeInsets.fromLTRB(20, 5, 20, 0),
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
          child: Icon(icon, color: chatGreen, size: 34),
        ),
        const SizedBox(height: 20),
        Text(
          title,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 19,
            fontWeight: FontWeight.w600,
            color: chatInk,
          ),
        ),
        const SizedBox(height: 9),
        Text(
          subtitle,
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Color(0xFF728779),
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
                                color: chatInk,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            time,
                            style: TextStyle(
                              fontSize: 11,
                              color: unread > 0
                                  ? chatGreen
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
                                    ? const Color(0xFF3E594C)
                                    : const Color(0xFF819084),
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
        decoration: const BoxDecoration(
          color: Color(0xFFF1F7F3),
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
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          color: chatInk,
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
                    ? const Padding(
                        padding: EdgeInsets.all(50),
                        child: CircularProgressIndicator(color: chatGreen),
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
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                color: chatInk,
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
                                : const Icon(
                                    Icons.arrow_forward_ios_rounded,
                                    size: 14,
                                    color: chatGreen,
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
    required this.disabled,
  });

  final int filter;
  final int unread;
  final List<String> labels;
  final void Function(int) onSelect;
  final bool disabled;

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
            color: const Color(0xB8D6EFE2),
            borderRadius: BorderRadius.circular(26),
            border: Border.all(color: const Color(0xCCFFFFFF), width: 1.2),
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
                    duration: disabled
                        ? Duration.zero
                        : const Duration(milliseconds: 340),
                    curve: Curves.easeOutCubic,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(21),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                        child: Container(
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
                                    duration: const Duration(milliseconds: 200),
                                    style: TextStyle(
                                      fontFamily: 'Geist',
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: active
                                          ? Colors.white
                                          : const Color(0xFF2D6150),
                                    ),
                                    child: Text(labels[index]),
                                  ),
                                  if (index == 1 && unread > 0) ...[
                                    const SizedBox(width: 5),
                                    AnimatedContainer(
                                      duration:
                                          const Duration(milliseconds: 200),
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
