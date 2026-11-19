import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';

/// Chat thread list item model
class ChatThreadItem {
  final String id;
  final String name;
  final String lastMessage;
  final String time;
  final String imageUrl;
  final double pointsProgress; // 0.0 to 1.0
  final bool hasPass;
  final bool isUnread;
  final String statusChipText;
  final HeyLaneIconName statusChipIcon;
  final Color statusChipBg;
  final Color statusChipFg;

  const ChatThreadItem({
    required this.id,
    required this.name,
    required this.lastMessage,
    required this.time,
    required this.imageUrl,
    required this.pointsProgress,
    this.hasPass = false,
    this.isUnread = false,
    required this.statusChipText,
    required this.statusChipIcon,
    required this.statusChipBg,
    required this.statusChipFg,
  });
}

/// ChatListScreen: Chat tab screen (12-chat-list.png / V4Chats.dc.html).
/// Tab bar remains VISIBLE.
class ChatListScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;

  const ChatListScreen({super.key, this.scrollController});

  @override
  ConsumerState<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends ConsumerState<ChatListScreen> {
  int _selectedFilterIndex = 0; // 0 = All, 1 = Unread, 2 = Bookings
  bool _isLoading = false;
  bool _isError = false;
  final bool _isOffline = false;

  // "Your places" horizontal row data
  List<Map<String, dynamic>> _yourPlaces = [
    {
      'name': 'Masala Brew Café',
      'progress': 0.64,
      'hasPass': false,
      'imageUrl': 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80',
    },
    {
      'name': 'dmd',
      'progress': 0.80,
      'hasPass': true,
      'imageUrl': 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80',
    },
    {
      'name': 'dibya',
      'progress': 0.32,
      'hasPass': false,
      'imageUrl': 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
    },
    {
      'name': 'Hotel Kalinga Residency & Palace',
      'progress': 0.45,
      'hasPass': false,
      'imageUrl': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=400&q=80',
    },
    {
      'name': 'Asha Mart',
      'progress': 0.15,
      'hasPass': false,
      'imageUrl': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
    },
  ];

  // Chat threads data matching live registered businesses
  List<ChatThreadItem> _allThreads = [
    const ChatThreadItem(
      id: 'thread_masala_brew',
      name: 'Masala Brew Café',
      lastMessage: 'Done. Window table held for you till 8:15.',
      time: '7:42 pm',
      imageUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.64,
      isUnread: true,
      statusChipText: 'Table · Tonight 8:00',
      statusChipIcon: HeyLaneIconName.uiCalendar,
      statusChipBg: HeyLaneColors.emeraldTint,
      statusChipFg: HeyLaneColors.emeraldDark,
    ),
    const ChatThreadItem(
      id: 'thread_dmd',
      name: 'dmd',
      lastMessage: 'Your favorite coffee blend is reserved for pickup!',
      time: '6:15 pm',
      imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.80,
      hasPass: true,
      isUnread: true,
      statusChipText: 'Member · pass active',
      statusChipIcon: HeyLaneIconName.tabPasses,
      statusChipBg: HeyLaneColors.night,
      statusChipFg: HeyLaneColors.gold,
    ),
    const ChatThreadItem(
      id: 'thread_hotel_kalinga',
      name: 'Hotel Kalinga Residency & Palace',
      lastMessage: 'Your sea beach cottage booking is confirmed. Check-in from 12.',
      time: '5:10 pm',
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.45,
      isUnread: false,
      statusChipText: 'Booking · Sat 22',
      statusChipIcon: HeyLaneIconName.uiCalendar,
      statusChipBg: HeyLaneColors.emeraldTint,
      statusChipFg: HeyLaneColors.emeraldDark,
    ),
    const ChatThreadItem(
      id: 'thread_dibya',
      name: 'dibya',
      lastMessage: 'You: Is the special thali available tonight?',
      time: 'Yesterday',
      imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.32,
      hasPass: false,
      isUnread: false,
      statusChipText: 'Kitchen open',
      statusChipIcon: HeyLaneIconName.catRestaurant,
      statusChipBg: HeyLaneColors.emeraldTint,
      statusChipFg: HeyLaneColors.emeraldDark,
    ),
    const ChatThreadItem(
      id: 'thread_asha_mart',
      name: 'Asha Mart',
      lastMessage: 'Your grocery preorder is packed. Pick up any time today.',
      time: 'Mon',
      imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.15,
      hasPass: false,
      isUnread: false,
      statusChipText: 'Preorder ready',
      statusChipIcon: HeyLaneIconName.catGrocery,
      statusChipBg: HeyLaneColors.goldTint,
      statusChipFg: HeyLaneColors.goldInk,
    ),
    const ChatThreadItem(
      id: 'thread_bps_hotel',
      name: 'Bps Hotel',
      lastMessage: 'Thank you for choosing Bps Hotel! We look forward to hosting you.',
      time: 'Sun',
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=400&q=80',
      pointsProgress: 0.25,
      hasPass: false,
      isUnread: false,
      statusChipText: 'Inquiry',
      statusChipIcon: HeyLaneIconName.catStay,
      statusChipBg: HeyLaneColors.paper,
      statusChipFg: HeyLaneColors.ink3,
    ),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadLiveBusinesses());
  }

  Future<void> _loadLiveBusinesses() async {
    try {
      final snapshot = await ref.read(nearbyRepositoryProvider).load(
            latitude: 20.3550,
            longitude: 85.8180,
          );
      if (!mounted || snapshot.branches.isEmpty) return;
      
      // Update yourPlaces from top registered businesses
      final places = snapshot.branches.take(5).map((b) {
        return {
          'name': b.businessName.isNotEmpty ? b.businessName : b.branchName,
          'progress': 0.5,
          'hasPass': false,
          'imageUrl': b.coverUrl ?? b.logoUrl ?? 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80',
        };
      }).toList();

      setState(() {
        _yourPlaces = places;
      });
    } catch (_) {
      // Keep seeded list
    }
  }

  List<ChatThreadItem> get _filteredThreads {
    if (_selectedFilterIndex == 1) {
      return _allThreads.where((t) => t.isUnread).toList();
    } else if (_selectedFilterIndex == 2) {
      return _allThreads.where((t) => t.statusChipText.contains('Table') || t.statusChipText.contains('Booking')).toList();
    }
    return _allThreads;
  }

  @override
  Widget build(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SingleChildScrollView(
        controller: widget.scrollController,
        // Bottom padding ensures clearance of floating tab bar (64 + 20 + bottomInset + margin)
        padding: EdgeInsets.fromLTRB(
          0,
          topPadding + HeyLaneSpacing.s2,
          0,
          bottomInset + 128,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // a) TITLE & HEADER (Title "Chat" display-l + search icon + new-chat icon)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Row(
                children: [
                  Text('Chat', style: HeyLaneType.displayL()),
                  const Spacer(),
                  // Search icon button
                  GestureDetector(
                    onTap: () {
                      Navigator.of(context).pushNamed('/search');
                    },
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: HeyLaneColors.white,
                        border: Border.all(color: HeyLaneColors.hairlineStrong),
                      ),
                      child: const Center(
                        child: HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.ink),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  // New-chat action button (night with gold plus icon)
                  GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      AppShellController.selectTab(HeyLaneTab.laneMaps);
                    },
                    child: Container(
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
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // b) YOUR PLACES ROW (Avatars with points rings: conic emerald arc, gold when pass active)
            SizedBox(
              height: 90,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
                itemCount: _yourPlaces.length,
                separatorBuilder: (_, __) => const SizedBox(width: 14),
                itemBuilder: (context, index) {
                  final place = _yourPlaces[index];
                  final progress = place['progress'] as double;
                  final hasPass = place['hasPass'] as bool;

                  return GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      Navigator.of(context, rootNavigator: true).push(
                        MaterialPageRoute(
                          fullscreenDialog: true,
                          builder: (_) => ChatThreadScreen(placeName: place['name'] as String),
                        ),
                      );
                    },
                    child: SizedBox(
                      width: 68,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          HeyLaneAvatar(
                            name: place['name'] as String,
                            size: 60,
                            ring: HeyLaneAvatarRing.pointsProgress,
                            progress: progress,
                            isPassActive: hasPass,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            place['name'] as String,
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                              color: HeyLaneColors.ink,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 16),

            // c) SEGMENTED CONTROL: All / Unread (with badge 2) / Bookings
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Container(
                height: 40,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: HeyLaneColors.segment,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  children: [
                    _buildSegmentButton(title: 'All', index: 0),
                    _buildSegmentButton(title: 'Unread', index: 1, badgeCount: 2),
                    _buildSegmentButton(title: 'Bookings', index: 2),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 8),

            // d) & e) CHAT ROWS / STATES (Loading, Error, Offline, Empty, Content)
            if (_isLoading)
              _buildLoadingSkeletons()
            else if (_isError)
              _buildErrorState()
            else if (_isOffline)
              _buildOfflineState()
            else if (_filteredThreads.isEmpty)
              _buildEmptyState()
            else
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
                child: Column(
                  children: _filteredThreads.map((thread) => _buildThreadRow(context, thread)).toList(),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildSegmentButton({
    required String title,
    required int index,
    int? badgeCount,
  }) {
    final isSelected = _selectedFilterIndex == index;

    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedFilterIndex = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          decoration: BoxDecoration(
            color: isSelected ? HeyLaneColors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(999),
            boxShadow: isSelected
                ? [
                    BoxShadow(
                      color: HeyLaneColors.night.withValues(alpha: 0.12),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ]
                : null,
          ),
          child: Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 13.5,
                    fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                    color: isSelected ? HeyLaneColors.ink : HeyLaneColors.ink2,
                  ),
                ),
                if (badgeCount != null) ...[
                  const SizedBox(width: 6),
                  Container(
                    width: 18,
                    height: 18,
                    decoration: const BoxDecoration(
                      color: HeyLaneColors.sos,
                      shape: BoxShape.circle,
                    ),
                    child: Center(
                      child: Text(
                        '$badgeCount',
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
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
  }

  // CHAT ROW (ListRow style)
  Widget _buildThreadRow(BuildContext context, ChatThreadItem thread) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Navigator.of(context, rootNavigator: true).push(
          MaterialPageRoute(
            fullscreenDialog: true,
            builder: (_) => ChatThreadScreen(placeName: thread.name),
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
            // Place photo with points ring
            HeyLaneAvatar(
              name: thread.name,
              size: 52,
              ring: HeyLaneAvatarRing.pointsProgress,
              progress: thread.pointsProgress,
              isPassActive: thread.hasPass,
            ),

            const SizedBox(width: 14),

            // Message Info
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          thread.name,
                          style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Text(
                        thread.time,
                        style: HeyLaneType.caption(
                          color: thread.isUnread ? HeyLaneColors.emerald : HeyLaneColors.ink3,
                        ).copyWith(fontWeight: thread.isUnread ? FontWeight.w600 : FontWeight.w400),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),

                  // Message preview + Unread green dot
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          thread.lastMessage,
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 14,
                            height: 1.35,
                            fontWeight: thread.isUnread ? FontWeight.w600 : FontWeight.w400,
                            color: thread.isUnread ? HeyLaneColors.ink : HeyLaneColors.ink3,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      if (thread.isUnread) ...[
                        const SizedBox(width: 8),
                        Container(
                          width: 10,
                          height: 10,
                          decoration: const BoxDecoration(
                            color: HeyLaneColors.emerald,
                            shape: BoxShape.circle,
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),

                  // Status tag chip
                  Container(
                    height: 24,
                    padding: const EdgeInsets.symmetric(horizontal: 9),
                    decoration: BoxDecoration(
                      color: thread.statusChipBg,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        HeyLaneIcon(thread.statusChipIcon, size: 14, color: thread.statusChipFg),
                        const SizedBox(width: 5),
                        Text(
                          thread.statusChipText,
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: thread.statusChipFg,
                          ),
                        ),
                      ],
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

  // SKELETON LOADERS
  Widget _buildLoadingSkeletons() {
    return Padding(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      child: Column(
        children: List.generate(
          4,
          (index) => Container(
            margin: const EdgeInsets.only(bottom: 16),
            height: 72,
            decoration: BoxDecoration(
              color: HeyLaneColors.white,
              borderRadius: BorderRadius.circular(16),
            ),
          ),
        ),
      ),
    );
  }

  // EMPTY STATE
  Widget _buildEmptyState() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 60),
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper2,
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: HeyLaneIcon(HeyLaneIconName.tabChat, size: 28, color: HeyLaneColors.ink3),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'No messages yet',
              style: HeyLaneType.title3(),
            ),
            const SizedBox(height: 8),
            Text(
              'Message a place from its page or the map.',
              style: HeyLaneType.body(color: HeyLaneColors.ink3),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: HeyLaneColors.emerald,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                elevation: 0,
              ),
              onPressed: () {
                AppShellController.selectTab(HeyLaneTab.laneMaps);
              },
              child: Text('Find places', style: HeyLaneType.label(color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }

  // ERROR STATE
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
              onPressed: () => setState(() => _isError = false),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }

  // OFFLINE STATE
  Widget _buildOfflineState() {
    return Container(
      margin: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: HeyLaneColors.nightSurface,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 20, color: HeyLaneColors.gold),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'You are offline. Showing cached messages.',
              style: HeyLaneType.bodyS(color: HeyLaneColors.textOnDark),
            ),
          ),
        ],
      ),
    );
  }
}
