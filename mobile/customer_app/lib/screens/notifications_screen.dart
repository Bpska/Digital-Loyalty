import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/notification_navigation.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/widgets/chat_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});
  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  bool _unreadOnly = false;
  bool _busy = false;
  final _dateFormat = DateFormat('d MMM, h:mm a');

  Future<void> _perform(Future<void> Function() action) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await action();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              context.tr('Could not update notifications. Please try again.'),
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final snapshot = ref.watch(notificationsControllerProvider);
    final all = snapshot.value?.items ?? <AppNotification>[];
    final items = _unreadOnly ? all.where((n) => !n.isRead).toList() : all;
    final unread = all.where((n) => !n.isRead).length;
    return Scaffold(
      backgroundColor: context.heyLane.adaptive(const Color(0xFFF1F6F3), HeyLaneAppearance.darkBackground),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 16, 18),
              child: Row(
                children: [
                  ChatGlassButton(
                    icon: Icons.arrow_back_rounded,
                    label: context.tr('Back'),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.tr('Notifications'),
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 25,
                            fontWeight: FontWeight.w700,
                            color: context.chatText,
                          ),
                        ),
                        Text(
                          unread > 0
                              ? '$unread ${context.tr('unread updates')}'
                              : context.tr("You're all caught up"),
                          style: TextStyle(
                            color: context.heyLane.adaptive(const Color(0xFF6C8177), HeyLaneAppearance.darkMuted),
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuButton<String>(
                    tooltip: context.tr('Notification options'),
                    enabled: !_busy,
                    onSelected: (action) {
                      final controller = ref.read(
                        notificationsControllerProvider.notifier,
                      );
                      _perform(
                        action == 'read'
                            ? controller.readAll
                            : controller.clear,
                      );
                    },
                    itemBuilder: (_) => [
                      PopupMenuItem(
                        value: 'read',
                        child: Text(context.tr('Mark all as read')),
                      ),
                      PopupMenuItem(
                        value: 'clear',
                        child: Text(context.tr('Clear notifications')),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                children: [
                  ChoiceChip(
                    label: Text(context.tr('All')),
                    selected: !_unreadOnly,
                    onSelected: (_) => setState(() => _unreadOnly = false),
                  ),
                  const SizedBox(width: 8),
                  ChoiceChip(
                    label: Text(
                      '${context.tr('Unread')}${unread > 0 ? ' $unread' : ''}',
                    ),
                    selected: _unreadOnly,
                    onSelected: (_) => setState(() => _unreadOnly = true),
                  ),
                ],
              ),
            ),
            if (_busy)
              LinearProgressIndicator(minHeight: 2, color: context.chatAccent),
            if (snapshot.value?.fromCache == true)
              Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  context.tr(
                    'Showing saved notifications. Pull down to reconnect.',
                  ),
                ),
              ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: () => ref
                    .read(notificationsControllerProvider.notifier)
                    .refresh(),
                color: context.chatAccent,
                child: snapshot.isLoading && all.isEmpty
                    ? Center(
                        child: CircularProgressIndicator(color: context.chatAccent),
                      )
                    : ListView.builder(
                        physics: const AlwaysScrollableScrollPhysics(),
                        addAutomaticKeepAlives: false,
                        padding: const EdgeInsets.fromLTRB(20, 18, 20, 30),
                        itemCount: items.isEmpty ? 1 : items.length,
                        itemBuilder: (context, index) {
                          if (items.isEmpty) {
                            return Padding(
                              padding: const EdgeInsets.only(top: 100),
                              child: Column(
                                children: [
                                  Icon(
                                    snapshot.hasError
                                        ? Icons.cloud_off_rounded
                                        : Icons.notifications_none_rounded,
                                    size: 52,
                                    color: context.chatAccent,
                                  ),
                                  const SizedBox(height: 16),
                                  Text(
                                    context.tr(
                                      snapshot.hasError
                                          ? 'Could not load notifications'
                                          : 'No notifications yet',
                                    ),
                                    style: TextStyle(
                                      fontSize: 19,
                                      fontWeight: FontWeight.w600,
                                      color: context.chatText,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    context.tr(
                                      'Messages, offers and updates will appear here.',
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                  if (snapshot.hasError)
                                    TextButton(
                                      onPressed: () => ref
                                          .read(
                                            notificationsControllerProvider
                                                .notifier,
                                          )
                                          .refresh(),
                                      child: Text(context.tr('Retry')),
                                    ),
                                ],
                              ),
                            );
                          }
                          final item = items[index];
                          return Padding(
                            key: ValueKey(item.id),
                            padding: const EdgeInsets.only(bottom: 12),
                            child: ChatGlass(
                              blurBackdrop: false,
                              child: Material(
                                color: Colors.transparent,
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(24),
                                  onTap: () async {
                                    if (!item.isRead) {
                                      await _perform(
                                        () => ref
                                            .read(
                                              notificationsControllerProvider
                                                  .notifier,
                                            )
                                            .read(item.id),
                                      );
                                    }
                                    if (context.mounted) {
                                      openNotification(context, item.toJson());
                                    }
                                  },
                                  child: Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            CircleAvatar(
                                              backgroundColor: context.heyLane.adaptive(const Color(0xFFE0EFE7), const Color(0xFF243B31)),
                                              foregroundColor: context.chatAccent,
                                              child: Icon(
                                                item.type ==
                                                        NotificationType.chat
                                                    ? Icons
                                                          .chat_bubble_outline_rounded
                                                    : item.type ==
                                                          NotificationType
                                                              .reward
                                                    ? Icons
                                                          .card_giftcard_rounded
                                                    : Icons
                                                          .notifications_none_rounded,
                                                size: 21,
                                              ),
                                            ),
                                            const SizedBox(width: 12),
                                            Expanded(
                                              child: Column(
                                                crossAxisAlignment:
                                                    CrossAxisAlignment.start,
                                                children: [
                                                  Text(
                                                    item.title,
                                                    style: TextStyle(
                                                      fontSize: 15,
                                                      fontWeight: item.isRead
                                                          ? FontWeight.w500
                                                          : FontWeight.w700,
                                                      color: context.chatText,
                                                    ),
                                                  ),
                                                  const SizedBox(height: 4),
                                                  Text(
                                                    _dateFormat.format(
                                                      item.createdAt.toLocal(),
                                                    ),
                                                    style: TextStyle(
                                                      fontSize: 11,
                                                      color: context.heyLane.adaptive(const Color(0xFF728277), HeyLaneAppearance.darkMuted),
                                                    ),
                                                  ),
                                                ],
                                              ),
                                            ),
                                            if (!item.isRead)
                                              Padding(
                                                padding: EdgeInsets.only(
                                                  top: 6,
                                                ),
                                                child: Icon(
                                                  Icons.circle,
                                                  size: 8,
                                                  color: context.chatAccent,
                                                ),
                                              ),
                                          ],
                                        ),
                                        const SizedBox(height: 12),
                                        Text(
                                          item.body,
                                          style: TextStyle(
                                            fontSize: 14,
                                            height: 1.45,
                                            color: context.heyLane.adaptive(const Color(0xFF455C52), HeyLaneAppearance.darkMuted),
                                          ),
                                        ),
                                        if (item.imageUrl?.isNotEmpty == true)
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              top: 12,
                                            ),
                                            child: HeyLaneNetworkImage(
                                              url: item.imageUrl,
                                              height: 180,
                                              width: double.infinity,
                                              borderRadius:
                                                  BorderRadius.circular(16),
                                            ),
                                          ),
                                        if (item.type == NotificationType.chat)
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              top: 12,
                                            ),
                                            child: Row(
                                              children: [
                                                Text(
                                                  context.tr(
                                                    'Open conversation',
                                                  ),
                                                  style: TextStyle(
                                                    color: context.chatAccent,
                                                    fontWeight: FontWeight.w600,
                                                    fontSize: 13,
                                                  ),
                                                ),
                                                const SizedBox(width: 5),
                                                Icon(
                                                  Icons.arrow_forward_rounded,
                                                  size: 16,
                                                  color: context.chatAccent,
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
                          );
                        },
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
