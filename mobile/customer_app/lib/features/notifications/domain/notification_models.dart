import 'package:freezed_annotation/freezed_annotation.dart';
part 'notification_models.freezed.dart';
part 'notification_models.g.dart';

enum NotificationType { reward, visit, offer, system, chat, booking }

@freezed
abstract class AppNotification with _$AppNotification {
  const factory AppNotification({
    required String id,
    required String title,
    required String body,
    @JsonKey(unknownEnumValue: NotificationType.system) required NotificationType type,
    required DateTime createdAt,
    @Default(false) bool isRead,
    String? deepLink,
    String? imageUrl,
    String? threadId,
    String? businessId,
  }) = _AppNotification;
  factory AppNotification.fromJson(Map<String, dynamic> json) =>
      _$AppNotificationFromJson(json);
}

@freezed
abstract class NotificationSnapshot with _$NotificationSnapshot {
  const factory NotificationSnapshot({
    required List<AppNotification> items,
    required DateTime updatedAt,
    @Default(false) bool fromCache,
  }) = _NotificationSnapshot;
  factory NotificationSnapshot.fromJson(Map<String, dynamic> json) =>
      _$NotificationSnapshotFromJson(json);
}
