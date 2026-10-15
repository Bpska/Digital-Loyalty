import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';
part 'notifications_controller.g.dart';

@riverpod
class NotificationsController extends _$NotificationsController {
  @override
  Future<NotificationSnapshot> build() =>
      ref.read(notificationsRepositoryProvider).load();
  Future<void> refresh() async => state = await AsyncValue.guard(
    () => ref.read(notificationsRepositoryProvider).load(forceRefresh: true),
  );
  Future<void> read(String id) async {
    await ref.read(notificationsRepositoryProvider).markRead(id);
    await refresh();
  }

  Future<void> readAll() async {
    await ref.read(notificationsRepositoryProvider).markAllRead();
    await refresh();
  }

  Future<void> clear() async {
    await ref.read(notificationsRepositoryProvider).clearAll();
    await refresh();
  }
}

@Riverpod(keepAlive: true)
NotificationsRepository notificationsRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
