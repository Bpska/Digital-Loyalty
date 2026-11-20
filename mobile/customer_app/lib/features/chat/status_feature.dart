import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

/// Real-time stream provider for active statuses valid within 24 hours
final statusesStreamProvider = StreamProvider.autoDispose<QuerySnapshot>((ref) {
  return FirebaseFirestore.instance
      .collection('statuses')
      .where('isActive', isEqualTo: true)
      .where('expiresAt', isGreaterThan: Timestamp.now())
      .orderBy('expiresAt')
      .orderBy('createdAt', descending: true)
      .snapshots();
});

/// WhatsApp-style Status Section for circular thumbnails at the top of the chat tab
class StatusSection extends ConsumerWidget {
  const StatusSection({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statusAsync = ref.watch(statusesStreamProvider);

    return statusAsync.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (snapshot) {
        if (snapshot.docs.isEmpty) {
          return const SizedBox.shrink(); // hide section if no active statuses
        }

        // Group statuses by business
        final grouped = _groupByBusiness(snapshot.docs);
        if (grouped.isEmpty) {
          return const SizedBox.shrink();
        }

        final currentUserId = ref.watch(currentUserIdProvider);

        return SizedBox(
          height: 106,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            itemCount: grouped.length,
            itemBuilder: (context, index) {
              final businessStatuses = grouped[index];
              final hasUnseen = _hasUnseenStatus(businessStatuses, currentUserId);
              final firstStatus = businessStatuses.first;
              final businessName = (firstStatus['businessName'] as String?)?.trim();
              final businessLogo = (firstStatus['businessLogo'] as String?)?.trim() ?? '';

              return GestureDetector(
                onTap: () => _openStatusViewer(context, businessStatuses),
                child: Padding(
                  padding: const EdgeInsets.only(right: 14),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Ring colour: emerald (#007F5F) if unseen, grey (#B5B1A8) if all seen
                      Container(
                        padding: const EdgeInsets.all(2.5),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: hasUnseen
                                ? const Color(0xFF007F5F) // emerald
                                : const Color(0xFFB5B1A8), // grey
                            width: 2.2,
                          ),
                        ),
                        child: CircleAvatar(
                          radius: 28,
                          backgroundColor: const Color(0xFFE5E5EA),
                          backgroundImage: businessLogo.isNotEmpty
                              ? CachedNetworkImageProvider(businessLogo)
                              : null,
                          child: businessLogo.isEmpty
                              ? Text(
                                  (businessName != null && businessName.isNotEmpty)
                                      ? businessName[0].toUpperCase()
                                      : 'B',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 18,
                                    color: Color(0xFF007F5F),
                                  ),
                                )
                              : null,
                        ),
                      ),
                      const SizedBox(height: 5),
                      SizedBox(
                        width: 72,
                        child: Text(
                          businessName ?? 'Business',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w500,
                            color: Color(0xFF1B1B18),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }

  static List<List<Map<String, dynamic>>> _groupByBusiness(List<QueryDocumentSnapshot> docs) {
    final Map<String, List<Map<String, dynamic>>> map = {};
    for (final doc in docs) {
      final data = Map<String, dynamic>.from(doc.data() as Map);
      data['id'] = doc.id;
      final bizId = (data['businessId'] as String?) ?? 'unknown';
      map.putIfAbsent(bizId, () => []).add(data);
    }
    return map.values.toList();
  }

  static bool _hasUnseenStatus(List<Map<String, dynamic>> statuses, String? userId) {
    if (userId == null) return true;
    for (final status in statuses) {
      final viewedBy = (status['viewedBy'] as List?)?.map((e) => e.toString()).toList() ?? [];
      if (!viewedBy.contains(userId)) {
        return true;
      }
    }
    return false;
  }

  static void _openStatusViewer(BuildContext context, List<Map<String, dynamic>> statuses) {
    Navigator.of(context).push(
      PageRouteBuilder(
        opaque: false,
        pageBuilder: (context, _, __) => StatusViewer(statuses: statuses),
        transitionsBuilder: (context, animation, _, child) {
          return FadeTransition(opacity: animation, child: child);
        },
      ),
    );
  }
}

/// Full-screen status viewer with auto-advancing progress indicators and tap gesture navigation
class StatusViewer extends StatefulWidget {
  final List<Map<String, dynamic>> statuses;

  const StatusViewer({super.key, required this.statuses});

  @override
  State<StatusViewer> createState() => _StatusViewerState();
}

class _StatusViewerState extends State<StatusViewer>
    with SingleTickerProviderStateMixin {
  int _currentIndex = 0;
  late AnimationController _progressController;

  @override
  void initState() {
    super.initState();
    _progressController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 5), // 5 seconds per status
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed) {
          _nextStatus();
        }
      });

    _markAsViewed();
    _progressController.forward();
  }

  void _nextStatus() {
    if (_currentIndex < widget.statuses.length - 1) {
      setState(() => _currentIndex++);
      _markAsViewed();
      _progressController.reset();
      _progressController.forward();
    } else {
      if (mounted) Navigator.pop(context);
    }
  }

  void _prevStatus() {
    if (_currentIndex > 0) {
      setState(() => _currentIndex--);
      _progressController.reset();
      _progressController.forward();
    }
  }

  Future<void> _markAsViewed() async {
    try {
      final statusId = widget.statuses[_currentIndex]['id'];
      final container = ProviderScope.containerOf(context, listen: false);
      final userId = container.read(currentUserIdProvider);
      if (userId == null || statusId == null) return;

      await FirebaseFirestore.instance.collection('statuses').doc(statusId).update({
        'viewedBy': FieldValue.arrayUnion([userId]),
      });
    } catch (_) {
      // Ignore background analytics / mark viewed errors
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.statuses.isEmpty) {
      return const Scaffold(backgroundColor: Colors.black);
    }

    final current = widget.statuses[_currentIndex];
    final type = (current['type'] as String?)?.toLowerCase() ?? 'text';
    final content = (current['content'] as String?) ?? '';
    final caption = (current['caption'] as String?) ?? '';
    final rawBg = (current['backgroundColor'] as String?) ?? '#007F5F';
    final cleanBg = rawBg.replaceAll('#', '');
    final bgColor = Color(int.tryParse('0xFF$cleanBg') ?? 0xFF007F5F);

    return Scaffold(
      backgroundColor: Colors.black,
      body: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapUp: (details) {
          final screenWidth = MediaQuery.of(context).size.width;
          if (details.globalPosition.dx < screenWidth / 3) {
            _prevStatus();
          } else {
            _nextStatus();
          }
        },
        onLongPressStart: (_) => _progressController.stop(),
        onLongPressEnd: (_) => _progressController.forward(),
        child: Stack(
          children: [
            // Status content
            Positioned.fill(
              child: type == 'image'
                  ? (content.isNotEmpty
                      ? CachedNetworkImage(
                          imageUrl: content,
                          fit: BoxFit.contain,
                          placeholder: (context, url) => const Center(
                            child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                          ),
                          errorWidget: (context, url, error) => const Center(
                            child: Icon(Icons.broken_image, color: Colors.white70, size: 48),
                          ),
                        )
                      : const Center(
                          child: Icon(Icons.broken_image, color: Colors.white70, size: 48),
                        ))
                  : Container(
                      color: bgColor,
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 80),
                      child: Text(
                        content,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 24,
                          fontWeight: FontWeight.w600,
                          height: 1.35,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ),
            ),

            // Top gradient overlay for contrast
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              height: 120,
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.7),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),

            // Bottom gradient overlay for caption contrast
            if (caption.isNotEmpty)
              Positioned(
                bottom: 0,
                left: 0,
                right: 0,
                height: 120,
                child: Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [
                        Colors.black.withValues(alpha: 0.8),
                        Colors.transparent,
                      ],
                    ),
                  ),
                ),
              ),

            // Progress bars at top
            Positioned(
              top: MediaQuery.of(context).padding.top + 8,
              left: 8,
              right: 8,
              child: Row(
                children: List.generate(widget.statuses.length, (i) {
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: i == _currentIndex
                          ? AnimatedBuilder(
                              animation: _progressController,
                              builder: (_, __) => LinearProgressIndicator(
                                value: _progressController.value,
                                backgroundColor: Colors.white38,
                                valueColor: const AlwaysStoppedAnimation(Colors.white),
                                minHeight: 2.5,
                              ),
                            )
                          : LinearProgressIndicator(
                              value: i < _currentIndex ? 1.0 : 0.0,
                              backgroundColor: Colors.white38,
                              valueColor: const AlwaysStoppedAnimation(Colors.white),
                              minHeight: 2.5,
                            ),
                    ),
                  );
                }),
              ),
            ),

            // Business info header + Close button
            Positioned(
              top: MediaQuery.of(context).padding.top + 20,
              left: 16,
              right: 16,
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 18,
                    backgroundColor: Colors.white24,
                    backgroundImage: (current['businessLogo'] as String?)?.isNotEmpty == true
                        ? CachedNetworkImageProvider(current['businessLogo'])
                        : null,
                    child: (current['businessLogo'] as String?)?.isNotEmpty != true
                        ? Text(
                            ((current['businessName'] as String?)?.isNotEmpty == true)
                                ? current['businessName'][0].toUpperCase()
                                : 'B',
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                          )
                        : null,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          current['businessName'] ?? '',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        if (current['createdAt'] is Timestamp)
                          Text(
                            _formatStatusTime((current['createdAt'] as Timestamp).toDate()),
                            style: const TextStyle(color: Colors.white70, fontSize: 11),
                          ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: Colors.white, size: 24),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
            ),

            // Caption at bottom
            if (caption.isNotEmpty)
              Positioned(
                bottom: MediaQuery.of(context).padding.bottom + 20,
                left: 20,
                right: 20,
                child: Text(
                  caption,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                    shadows: [Shadow(color: Colors.black, blurRadius: 4)],
                  ),
                  textAlign: TextAlign.center,
                ),
              ),
          ],
        ),
      ),
    );
  }

  static String _formatStatusTime(DateTime time) {
    final diff = DateTime.now().difference(time);
    if (diff.inMinutes < 60) {
      return '${diff.inMinutes}m ago';
    } else if (diff.inHours < 24) {
      return '${diff.inHours}h ago';
    } else {
      return 'Yesterday';
    }
  }

  @override
  void dispose() {
    _progressController.dispose();
    super.dispose();
  }
}
