import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/notifications/data/drift_notifications_cache.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';

final class NestNotificationsRepository implements NotificationsRepository {
  NestNotificationsRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftNotificationsCache _cache;
  @override
  Future<NotificationSnapshot> load({bool forceRefresh = false}) async {
    try {
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/notifications',
      );
      final value = NotificationSnapshot(
        items: ((response.data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(AppNotification.fromJson)
            .toList(),
        updatedAt: DateTime.now(),
      );
      await _cache.write(value);
      return value;
    } catch (_) {
      final cache = await _cache.read();
      if (cache != null) return cache;
      rethrow;
    }
  }

  @override
  Future<void> markRead(String id) async =>
      _api.dio.post('/customer/notifications/${Uri.encodeComponent(id)}/read');
  @override
  Future<void> markAllRead() async =>
      _api.dio.post('/customer/notifications/read-all');
  @override
  Future<void> clearAll() async => _api.dio.delete('/customer/notifications');
  @override
  Future<void> registerDevice(String token) async => _api.dio.post(
    '/customer/push-devices',
    data: {'token': token, 'platform': 'android'},
  );
}
