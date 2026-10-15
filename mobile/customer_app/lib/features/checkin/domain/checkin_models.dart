import 'package:freezed_annotation/freezed_annotation.dart';

part 'checkin_models.freezed.dart';
part 'checkin_models.g.dart';

@freezed
abstract class CheckInPayload with _$CheckInPayload {
  const factory CheckInPayload({
    required String businessId,
    required String branchId,
    required String token,
    double? latitude,
    double? longitude,
  }) = _CheckInPayload;

  factory CheckInPayload.fromJson(Map<String, dynamic> json) =>
      _$CheckInPayloadFromJson(json);
}

@freezed
abstract class CheckInResult with _$CheckInResult {
  const factory CheckInResult({
    required String checkInId,
    required String businessId,
    required String businessName,
    required String branchName,
    required String message,
    @Default(0) int pointsEarned,
    @Default(0) int stampsEarned,
    String? rewardTitle,
    @Default(false) bool approvalPending,
    required DateTime occurredAt,
  }) = _CheckInResult;

  factory CheckInResult.fromJson(Map<String, dynamic> json) =>
      _$CheckInResultFromJson(json);
}

enum CheckInFailureKind {
  invalidQr,
  cameraDenied,
  locationDenied,
  locationUnavailable,
  cooldown,
  dailyLimit,
  outOfRange,
  offline,
  server,
}

final class CheckInException implements Exception {
  const CheckInException(this.kind, this.message);
  final CheckInFailureKind kind;
  final String message;
}
