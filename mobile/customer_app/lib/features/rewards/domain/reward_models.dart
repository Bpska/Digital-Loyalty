import 'package:freezed_annotation/freezed_annotation.dart';

part 'reward_models.freezed.dart';
part 'reward_models.g.dart';

enum RewardStatus { locked, unlocked, redeemed, expired }

@freezed
abstract class Reward with _$Reward {
  const factory Reward({
    required String id,
    required String businessName,
    required String title,
    required RewardStatus status,
    String? code,
    DateTime? expiresAt,
    required DateTime updatedAt,
  }) = _Reward;
  factory Reward.fromJson(Map<String, dynamic> json) => _$RewardFromJson(json);
}

@freezed
abstract class PointsEntry with _$PointsEntry {
  const factory PointsEntry({
    required String id,
    required String businessName,
    required int delta,
    required String reason,
    required DateTime occurredAt,
  }) = _PointsEntry;
  factory PointsEntry.fromJson(Map<String, dynamic> json) =>
      _$PointsEntryFromJson(json);
}

@freezed
abstract class RewardsSnapshot with _$RewardsSnapshot {
  const factory RewardsSnapshot({
    required List<Reward> rewards,
    required List<PointsEntry> points,
    required DateTime updatedAt,
    @Default(false) bool fromCache,
  }) = _RewardsSnapshot;
  factory RewardsSnapshot.fromJson(Map<String, dynamic> json) =>
      _$RewardsSnapshotFromJson(json);
}
