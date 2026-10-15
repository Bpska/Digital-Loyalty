import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';

abstract interface class NotificationsRepository {
  Future<NotificationSnapshot> load({bool forceRefresh = false});
  Future<void> markRead(String id);
  Future<void> markAllRead();
  Future<void> clearAll();
  Future<void> registerDevice(String token);
}
