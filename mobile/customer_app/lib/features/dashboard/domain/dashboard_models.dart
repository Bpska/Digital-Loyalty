import 'package:freezed_annotation/freezed_annotation.dart';

part 'dashboard_models.freezed.dart';
part 'dashboard_models.g.dart';

@freezed
abstract class CustomerDashboard with _$CustomerDashboard {
  const factory CustomerDashboard({
    required String customerName,
    required List<LoyaltyWallet> wallets,
    required List<CustomerReward> rewards,
    required List<CustomerCoupon> coupons,
    required List<RecentVisit> recentVisits,
    @Default(<String>[]) List<String> bannerUrls,
    DateTime? updatedAt,
  }) = _CustomerDashboard;

  factory CustomerDashboard.fromJson(Map<String, dynamic> json) =>
      _$CustomerDashboardFromJson(json);
}

@freezed
abstract class LoyaltyWallet with _$LoyaltyWallet {
  const factory LoyaltyWallet({
    required String businessId,
    required String businessName,
    String? logoUrl,
    String? coverUrl,
    @Default(<String, String>{}) Map<String, String> icons,
    @Default(0) int points,
    @Default(0) int stamps,
    required int target,
    required String loyaltyType,
    required String rewardTitle,
  }) = _LoyaltyWallet;

  factory LoyaltyWallet.fromJson(Map<String, dynamic> json) =>
      _$LoyaltyWalletFromJson(json);
}

@freezed
abstract class CustomerReward with _$CustomerReward {
  const factory CustomerReward({
    required String id,
    required String businessName,
    required String title,
    required String status,
    String? code,
    DateTime? expiresAt,
  }) = _CustomerReward;

  factory CustomerReward.fromJson(Map<String, dynamic> json) =>
      _$CustomerRewardFromJson(json);
}

@freezed
abstract class CustomerCoupon with _$CustomerCoupon {
  const factory CustomerCoupon({
    required String id,
    required String businessName,
    required String title,
    required String description,
    required bool claimed,
    String? code,
    DateTime? expiresAt,
  }) = _CustomerCoupon;

  factory CustomerCoupon.fromJson(Map<String, dynamic> json) =>
      _$CustomerCouponFromJson(json);
}

@freezed
abstract class RecentVisit with _$RecentVisit {
  const factory RecentVisit({
    required String id,
    String? businessId,
    double? amount,
    required String businessName,
    required String branchName,
    required DateTime occurredAt,
    required String summary,
  }) = _RecentVisit;

  factory RecentVisit.fromJson(Map<String, dynamic> json) =>
      _$RecentVisitFromJson(json);
}
