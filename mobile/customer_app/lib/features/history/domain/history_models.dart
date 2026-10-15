import 'package:freezed_annotation/freezed_annotation.dart';

part 'history_models.freezed.dart';
part 'history_models.g.dart';

enum LoyaltyHistoryStatus { pending, approved, rejected }

@freezed
abstract class VisitHistoryEntry with _$VisitHistoryEntry {
  const factory VisitHistoryEntry({
    required String id,
    required String businessName,
    required String branchName,
    required DateTime occurredAt,
    required String summary,
    @Default('completed') String status,
  }) = _VisitHistoryEntry;
  factory VisitHistoryEntry.fromJson(Map<String, dynamic> json) =>
      _$VisitHistoryEntryFromJson(json);
}

@freezed
abstract class LoyaltyHistoryEntry with _$LoyaltyHistoryEntry {
  const factory LoyaltyHistoryEntry({
    required String id,
    required String businessName,
    required DateTime occurredAt,
    required LoyaltyHistoryStatus status,
    @Default(0) int requestedPoints,
    @Default(0) int approvedPoints,
    @Default(0) int stamps,
  }) = _LoyaltyHistoryEntry;
  factory LoyaltyHistoryEntry.fromJson(Map<String, dynamic> json) =>
      _$LoyaltyHistoryEntryFromJson(json);
}

@freezed
abstract class HistorySnapshot with _$HistorySnapshot {
  const factory HistorySnapshot({
    required List<VisitHistoryEntry> visits,
    required List<LoyaltyHistoryEntry> loyalty,
    String? visitsCursor,
    String? loyaltyCursor,
    required DateTime updatedAt,
    @Default(false) bool fromCache,
  }) = _HistorySnapshot;
  factory HistorySnapshot.fromJson(Map<String, dynamic> json) =>
      _$HistorySnapshotFromJson(json);
}
