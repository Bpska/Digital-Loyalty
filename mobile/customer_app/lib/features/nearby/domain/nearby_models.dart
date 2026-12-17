import 'package:freezed_annotation/freezed_annotation.dart';
part 'nearby_models.freezed.dart';
part 'nearby_models.g.dart';

@freezed
abstract class NearbyBranch with _$NearbyBranch {
  const factory NearbyBranch({
    required String id,
    required String businessId,
    required String businessName,
    required String branchName,
    required String address,
    required double latitude,
    required double longitude,
    String? phone,
    String? logoUrl,
    String? coverUrl,
    @Default(<String>[]) List<String> coverPhotos,
    String? tagline,
    String? description,
    String? featuredQuote,
    String? offerText,
    String? offerPrice,
    String? openingHours,
    String? openingHoursTimeFormat,
    bool? isOpen,
    String? category,
    @Default(false) bool isEstimatedLocation,
    @Default(0) double vibeScore,
    @Default(0) int reviewCount,
    @Default(<String>[]) List<String> vibeTags,
    @Default(<String, String>{}) Map<String, String> icons,
    double? distanceKm,
  }) = _NearbyBranch;
  factory NearbyBranch.fromJson(Map<String, dynamic> json) =>
      _$NearbyBranchFromJson(json);
}

@freezed
abstract class NearbySnapshot with _$NearbySnapshot {
  const factory NearbySnapshot({
    required List<NearbyBranch> branches,
    required DateTime updatedAt,
    @Default(false) bool fromCache,
  }) = _NearbySnapshot;
  factory NearbySnapshot.fromJson(Map<String, dynamic> json) =>
      _$NearbySnapshotFromJson(json);
}
