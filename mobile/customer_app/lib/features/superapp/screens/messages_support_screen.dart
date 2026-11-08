import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/widgets/ask_ai_modal.dart';

class MessagesSupportScreen extends ConsumerWidget {
  const MessagesSupportScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final List<Map<String, dynamic>> conversations = [
      {
        'title': 'Rajesh Sahu (EV Auto Driver)',
        'subtitle': 'I have arrived at KIIT Square Gate #03 pillar 14.',
        'time': 'Just now',
        'unread': 1,
        'emoji': '🚖',
        'isLive': true,
        'role': 'Driver',
      },
      {
        'title': 'Bocca Café (Master Canteen)',
        'subtitle': 'Table #04 order update: Cold Brew and Chenna Poda served!',
        'time': '4m ago',
        'unread': 1,
        'emoji': '☕',
        'isLive': true,
        'role': 'Restaurant',
      },
      {
        'title': 'Apollo Clinic (Jaydev Vihar)',
        'subtitle': 'Token #14 reminder: Please proceed to OPD Room 204.',
        'time': '18m ago',
        'unread': 0,
        'emoji': '🩺',
        'isLive': false,
        'role': 'Clinic',
      },
      {
        'title': 'Mayfair Lagoon Concierge',
        'subtitle': 'Your reservation for 2 Nights is confirmed. Enjoy your stay!',
        'time': '2h ago',
        'unread': 0,
        'emoji': '🏨',
        'isLive': false,
        'role': 'Hotel',
      },
      {
        'title': 'SuperApp Customer Care (Odisha)',
        'subtitle': 'How was your recent experience with Universal Coins?',
        'time': 'Yesterday',
        'unread': 0,
        'emoji': '🛡️',
        'isLive': false,
        'role': 'Support',
      },
    ];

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
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
        physics: const BouncingScrollPhysics(),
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
                        'Instant help in English, ଓଡ଼ିଆ or Hindi for orders, rides and OPD queues',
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
          Text('Active Conversations', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
          const SizedBox(height: 10),

          ...conversations.map((c) {
            final hasUnread = (c['unread'] as int) > 0;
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
                leading: Stack(
                  children: [
                    CircleAvatar(
                      radius: 22,
                      backgroundColor: SuperAppTheme.squircleMintTint,
                      child: Text(c['emoji'] as String, style: const TextStyle(fontSize: 20)),
                    ),
                    if (c['isLive'] == true)
                      Positioned(
                        bottom: 0,
                        right: 0,
                        child: Container(
                          width: 10,
                          height: 10,
                          decoration: BoxDecoration(
                            color: SuperAppTheme.primaryEmerald,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 1.5),
                          ),
                        ),
                      ),
                  ],
                ),
                title: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        c['title'] as String,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SuperAppTheme.titleMedium.copyWith(
                          fontSize: 13.5,
                          fontWeight: hasUnread ? FontWeight.w800 : FontWeight.w600,
                        ),
                      ),
                    ),
                    Text(
                      c['time'] as String,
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
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          c['subtitle'] as String,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            color: hasUnread ? SuperAppTheme.textDark : SuperAppTheme.textMuted,
                            fontWeight: hasUnread ? FontWeight.w600 : FontWeight.w400,
                          ),
                        ),
                      ),
                      if (hasUnread)
                        Container(
                          margin: const EdgeInsets.only(left: 6),
                          padding: const EdgeInsets.all(5),
                          decoration: const BoxDecoration(
                            color: SuperAppTheme.primaryEmerald,
                            shape: BoxShape.circle,
                          ),
                          child: Text(
                            '${c['unread']}',
                            style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
                          ),
                        ),
                    ],
                  ),
                ),
                onTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Opening chat with ${c['title']}')),
                  );
                },
              ),
            );
          }),
        ],
      ),
    );
  }
}
