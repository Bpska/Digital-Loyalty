import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';

final class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(notificationsControllerProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.notifications),
        actions: [
          IconButton(
            tooltip: l10n.markAllRead,
            onPressed: () =>
                ref.read(notificationsControllerProvider.notifier).readAll(),
            icon: const Icon(Icons.done_all),
          ),
          IconButton(
            tooltip: l10n.clearAll,
            onPressed: () =>
                ref.read(notificationsControllerProvider.notifier).clear(),
            icon: const Icon(Icons.delete_outline),
          ),
        ],
      ),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: FilledButton(
            onPressed: () =>
                ref.read(notificationsControllerProvider.notifier).refresh(),
            child: Text(l10n.retry),
          ),
        ),
        data: (data) => RefreshIndicator(
          onRefresh: () =>
              ref.read(notificationsControllerProvider.notifier).refresh(),
          child: data.items.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [
                    SizedBox(
                      height: 300,
                      child: Center(child: Text(l10n.noNotifications)),
                    ),
                  ],
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(12),
                  itemCount: data.items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 4),
                  itemBuilder: (context, index) =>
                      _NotificationTile(item: data.items[index]),
                ),
        ),
      ),
    );
  }
}

final class _NotificationTile extends ConsumerWidget {
  const _NotificationTile({required this.item});
  final AppNotification item;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final icon = switch (item.type) {
      NotificationType.reward => Icons.card_giftcard,
      NotificationType.visit => Icons.check_circle,
      NotificationType.offer => Icons.local_offer,
      NotificationType.system => Icons.info_outline,
    };
    return Card(
      color: item.isRead
          ? null
          : Theme.of(
              context,
            ).colorScheme.primaryContainer.withValues(alpha: .25),
      child: ListTile(
        leading: CircleAvatar(child: Icon(icon)),
        title: Text(
          item.title,
          style: TextStyle(
            fontWeight: item.isRead ? FontWeight.normal : FontWeight.bold,
          ),
        ),
        subtitle: Text(
          '${item.body}\n${DateFormat.yMMMd().add_jm().format(item.createdAt)}',
        ),
        isThreeLine: true,
        onTap: () async {
          await ref
              .read(notificationsControllerProvider.notifier)
              .read(item.id);
          if (context.mounted && item.deepLink != null) {
            context.push(item.deepLink!);
          }
        },
      ),
    );
  }
}
