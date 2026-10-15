import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';

final class FakeNotificationsRepository implements NotificationsRepository {
  late NotificationSnapshot _snapshot = NotificationSnapshot(
    updatedAt: DateTime.now(),
    items: [
      AppNotification(
        id: 'notification-1',
        title: 'Reward unlocked',
        body: 'Your coffee reward is ready to redeem.',
        type: NotificationType.reward,
        createdAt: DateTime.now().subtract(const Duration(hours: 2)),
        deepLink: '/rewards/ready-1',
      ),
      AppNotification(
        id: 'notification-2',
        title: 'Check-in approved',
        body: 'Your recent visit earned points.',
        type: NotificationType.visit,
        createdAt: DateTime.now().subtract(const Duration(days: 1)),
      ),
    ],
  );
  @override
  Future<NotificationSnapshot> load({bool forceRefresh = false}) async =>
      _snapshot;
  @override
  Future<void> markRead(String id) async => _snapshot = _snapshot.copyWith(
    items: _snapshot.items
        .map((n) => n.id == id ? n.copyWith(isRead: true) : n)
        .toList(),
  );
  @override
  Future<void> markAllRead() async => _snapshot = _snapshot.copyWith(
    items: _snapshot.items.map((n) => n.copyWith(isRead: true)).toList(),
  );
  @override
  Future<void> clearAll() async =>
      _snapshot = _snapshot.copyWith(items: const []);
  @override
  Future<void> registerDevice(String token) async {}
}
