import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/services/push_notification_service.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';
part 'notifications_controller.g.dart';

final notificationPushEventsProvider =
    StreamProvider.autoDispose<Map<String, dynamic>>(
      (ref) => PushNotificationService.updates.stream,
    );

@riverpod
class NotificationsController extends _$NotificationsController {
  bool _disposed = false;
  bool _refreshing = false;

  @override
  Future<NotificationSnapshot> build() {
    _disposed = false;
    ref.watch(
      sessionControllerProvider.select((session) => session.value?.user.id),
    );
    final timer = Timer.periodic(const Duration(seconds: 15), (_) => refresh());
    ref.listen(notificationPushEventsProvider, (_, next) {
      if (next.hasValue) {
        refresh();
        ref.invalidate(chatFeedStreamProvider);
      }
    });
    ref.onDispose(() {
      _disposed = true;
      timer.cancel();
    });
    return ref.read(notificationsRepositoryProvider).load();
  }

  Future<void> refresh() async {
    if (_refreshing || !ref.mounted) return;
    _refreshing = true;
    final next = await AsyncValue.guard(
      () => ref.read(notificationsRepositoryProvider).load(forceRefresh: true),
    );
    _refreshing = false;
    if (!_disposed && ref.mounted) {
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
