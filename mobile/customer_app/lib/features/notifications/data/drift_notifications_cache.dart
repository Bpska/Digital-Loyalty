import 'dart:convert';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';

final class DriftNotificationsCache {
  DriftNotificationsCache(this._db);
  final AppDatabase _db;
  static const _key = 'notifications.snapshot.v1';
  Future<NotificationSnapshot?> read() async {
    final value = await _db.readCache(_key);
    if (value == null) return null;
    return NotificationSnapshot.fromJson(
      jsonDecode(value) as Map<String, dynamic>,
    ).copyWith(fromCache: true);
  }

  Future<void> write(NotificationSnapshot value) =>
      _db.writeCache(_key, jsonEncode(value.toJson()));
}
