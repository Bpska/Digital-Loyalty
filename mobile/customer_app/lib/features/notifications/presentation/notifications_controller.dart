import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';
part 'notifications_controller.g.dart';

@riverpod
class NotificationsController extends _$NotificationsController {
  bool _disposed = false;

  @override
  Future<NotificationSnapshot> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(notificationsRepositoryProvider).load();
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref.read(notificationsRepositoryProvider).load(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
    }
  }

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
