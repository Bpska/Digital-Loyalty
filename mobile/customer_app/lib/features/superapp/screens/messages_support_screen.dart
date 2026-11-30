import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/widgets/ask_ai_modal.dart';

class MessagesSupportScreen extends ConsumerWidget {
  const MessagesSupportScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notificationsAsync = ref.watch(notificationsControllerProvider);
    final historyAsync = ref.watch(historyControllerProvider);

    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.darkHeaderGreen),
          onPressed: () {
            ref.read(bottomNavIndexProvider.notifier).state = 0;
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else if (context.canPop()) {
              context.pop();
            }
          },
        ),
        title: Text('Messages & Support', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
        actions: [
          IconButton(
            onPressed: () => AskAiModal.show(context),
            icon: const Icon(Icons.auto_awesome, color: SuperAppTheme.primaryEmerald),
            tooltip: 'HeyLane AI Concierge',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await Future.wait([
            ref.refresh(notificationsControllerProvider.future),
            ref.refresh(historyControllerProvider.future),
          ]);
        },
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
          physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
          children: [
            // AI Concierge Quick Card
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFE8F5E9), Color(0xFFE1F5FE)],
                ),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: SuperAppTheme.primaryEmerald.withOpacity(0.4)),
                boxShadow: SuperAppTheme.softShadow,
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: SuperAppTheme.primaryEmerald,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.auto_awesome, color: Colors.white, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'AI Concierge (Bhubaneswar)',
                          style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Instant help in English, ଓଡ଼ିଆ or Hindi for orders, bookings and dining',
                          style: SuperAppTheme.bodySmall.copyWith(fontSize: 11),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 6),
                  ElevatedButton(
                    onPressed: () => AskAiModal.show(context),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: SuperAppTheme.primaryEmerald,
                      foregroundColor: Colors.white,
                      shape: const StadiumBorder(),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 0),
                      minimumSize: const Size(0, 34),
                    ),
                    child: const Text('Chat', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),

            // Quick Support Access Bar
            Row(
              children: [
                Expanded(
                  child: InkWell(
                    onTap: () => context.push('/support'),
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: SuperAppTheme.dividerColor),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.help_center_outlined, color: SuperAppTheme.primaryEmerald, size: 20),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Help Center & FAQs',
                              style: SuperAppTheme.bodyMedium.copyWith(fontWeight: FontWeight.w600, fontSize: 13),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const Icon(Icons.chevron_right, size: 18, color: Colors.grey),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: InkWell(
                    onTap: () => context.push('/support/contact'),
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: SuperAppTheme.dividerColor),
                      ),
                      child: Row(
                        children: [
<<<<<<< HEAD
                          const Icon(Icons.support_agent_rounded, color: SuperAppTheme.primaryEmerald, size: 20),
=======
                          const Icon(Icons.support_agent_rounded, color: SuperAppTheme.accentGold, size: 20),
>>>>>>> ddc8198a566f69b1f44a9d0ed237bc3b7108ec19
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Create Ticket',
                              style: SuperAppTheme.bodyMedium.copyWith(fontWeight: FontWeight.w600, fontSize: 13),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const Icon(Icons.chevron_right, size: 18, color: Colors.grey),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),
            Text('Active Messages & Updates', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
            const SizedBox(height: 10),

            // Real dynamic notifications / conversations from backend
            notificationsAsync.when(
              data: (snapshot) {
                final notifications = snapshot.items;
<<<<<<< HEAD
                final visits = historyAsync.value?.visits ?? const [];
=======
                final visits = historyAsync.valueOrNull?.visits ?? const [];
>>>>>>> ddc8198a566f69b1f44a9d0ed237bc3b7108ec19

                if (notifications.isEmpty && visits.isEmpty) {
                  return Container(
                    margin: const EdgeInsets.only(top: 8),
                    padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 20),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: SuperAppTheme.dividerColor),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            color: SuperAppTheme.squircleMintTint,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.chat_bubble_outline_rounded,
                            color: SuperAppTheme.primaryEmerald,
                            size: 28,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          'No active conversations yet',
                          style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Updates from your orders, check-ins, and direct support tickets will appear here.',
                          textAlign: TextAlign.center,
                          style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.textMuted),
                        ),
                        const SizedBox(height: 18),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            OutlinedButton.icon(
                              onPressed: () => context.push('/support/contact'),
                              icon: const Icon(Icons.headset_mic_rounded, size: 16),
                              label: const Text('Contact Support'),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: SuperAppTheme.primaryEmerald,
                                side: const BorderSide(color: SuperAppTheme.primaryEmerald),
                                shape: const StadiumBorder(),
                              ),
                            ),
                            const SizedBox(width: 10),
                            ElevatedButton.icon(
                              onPressed: () => context.push('/lane-map'),
                              icon: const Icon(Icons.explore_outlined, size: 16),
                              label: const Text('Explore Lane'),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: SuperAppTheme.primaryEmerald,
                                foregroundColor: Colors.white,
                                shape: const StadiumBorder(),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                }

                return Column(
                  children: [
                    // Render real backend notifications
                    ...notifications.map((item) {
                      final hasUnread = !item.isRead;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: SuperAppTheme.surfaceWhite,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: hasUnread ? SuperAppTheme.primaryEmerald.withOpacity(0.5) : SuperAppTheme.dividerColor,
                            width: hasUnread ? 1.5 : 1,
                          ),
                          boxShadow: SuperAppTheme.softShadow,
                        ),
                        child: ListTile(
                          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                          leading: CircleAvatar(
                            radius: 22,
                            backgroundColor: SuperAppTheme.squircleMintTint,
                            child: Icon(
                              _getNotificationIcon(item.type.name),
                              color: SuperAppTheme.primaryEmerald,
                              size: 20,
                            ),
                          ),
                          title: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  item.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: SuperAppTheme.titleMedium.copyWith(
                                    fontSize: 13.5,
                                    fontWeight: hasUnread ? FontWeight.w800 : FontWeight.w600,
                                  ),
                                ),
                              ),
                              Text(
                                _formatTime(item.createdAt),
                                style: TextStyle(
                                  fontSize: 11,
                                  color: hasUnread ? SuperAppTheme.primaryEmerald : SuperAppTheme.textLight,
                                  fontWeight: hasUnread ? FontWeight.w700 : FontWeight.w400,
                                ),
                              ),
                            ],
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              item.body,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                color: hasUnread ? SuperAppTheme.textDark : SuperAppTheme.textMuted,
                                fontWeight: hasUnread ? FontWeight.w600 : FontWeight.w400,
                              ),
                            ),
                          ),
                          onTap: () {
                            ref.read(notificationsControllerProvider.notifier).read(item.id);
                            if (item.deepLink != null && item.deepLink!.isNotEmpty) {
                              context.push(item.deepLink!);
                            } else {
                              context.push('/support');
                            }
                          },
                        ),
                      );
                    }),

                    // Render recent verified branch visits as direct communication channels
                    ...visits.take(3).map((v) {
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: SuperAppTheme.surfaceWhite,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: SuperAppTheme.dividerColor),
                          boxShadow: SuperAppTheme.softShadow,
                        ),
                        child: ListTile(
                          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                          leading: CircleAvatar(
                            radius: 22,
                            backgroundColor: const Color(0xFFE8F5E9),
                            child: const Icon(
                              Icons.storefront_rounded,
                              color: SuperAppTheme.primaryEmerald,
                              size: 20,
                            ),
                          ),
                          title: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  v.businessName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: SuperAppTheme.titleMedium.copyWith(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Text(
                                _formatTime(v.occurredAt),
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: SuperAppTheme.textLight,
                                  fontWeight: FontWeight.w400,
                                ),
                              ),
                            ],
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              v.summary.isNotEmpty ? v.summary : '${v.branchName} • Visited',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: SuperAppTheme.textMuted,
                              ),
                            ),
                          ),
                          trailing: const Icon(Icons.chat_bubble_outline_rounded, size: 18, color: SuperAppTheme.primaryEmerald),
                          onTap: () {
                            context.push('/support/contact');
                          },
                        ),
                      );
                    }),
                  ],
                );
              },
              loading: () => const Center(
                child: Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: CircularProgressIndicator(),
                ),
              ),
              error: (err, stack) => Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.red.shade100),
                ),
                child: Column(
                  children: [
                    Text(
                      'Failed to load active messages',
                      style: SuperAppTheme.titleMedium.copyWith(color: Colors.red.shade800),
                    ),
                    const SizedBox(height: 8),
                    TextButton.icon(
                      onPressed: () => ref.refresh(notificationsControllerProvider.future),
                      icon: const Icon(Icons.refresh),
                      label: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  static IconData _getNotificationIcon(String type) {
    switch (type.toLowerCase()) {
      case 'reward':
        return Icons.stars_rounded;
      case 'visit':
        return Icons.place_rounded;
      case 'offer':
        return Icons.local_offer_rounded;
      case 'system':
      default:
        return Icons.notifications_rounded;
    }
  }

  static String _formatTime(DateTime date) {
    final diff = DateTime.now().difference(date);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return '${date.day}/${date.month}';
  }
}
