import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/notifications/data/fake_notifications_repository.dart';

void main() {
  test('marks one notification read', () async {
    final repository = FakeNotificationsRepository();
    await repository.markRead('notification-1');
    final snapshot = await repository.load();
    expect(snapshot.items.first.isRead, isTrue);
  });

  test('read all and clear all update the local snapshot', () async {
    final repository = FakeNotificationsRepository();
    await repository.markAllRead();
    expect(
      (await repository.load()).items.every((item) => item.isRead),
      isTrue,
    );
    await repository.clearAll();
    expect((await repository.load()).items, isEmpty);
  });
}
