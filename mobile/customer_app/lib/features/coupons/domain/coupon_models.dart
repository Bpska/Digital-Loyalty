import 'package:freezed_annotation/freezed_annotation.dart';

part 'coupon_models.freezed.dart';
part 'coupon_models.g.dart';

enum CouponStatus { available, claimed, redeemed, expired }

enum CouponDiscountType { percentage, fixed }

@freezed
abstract class Coupon with _$Coupon {
  const factory Coupon({
    required String id,
    required String businessName,
    required String title,
    required String description,
    required CouponStatus status,
    required CouponDiscountType discountType,
    required num discountValue,
    String? redemptionCode,
    DateTime? validFrom,
    DateTime? validTo,
    DateTime? eventStartsAt,
    DateTime? eventEndsAt,
  }) = _Coupon;

  factory Coupon.fromJson(Map<String, dynamic> json) => _$CouponFromJson(json);
}

@freezed
abstract class CouponSnapshot with _$CouponSnapshot {
  const factory CouponSnapshot({
    required List<Coupon> coupons,
    required DateTime updatedAt,
    @Default(false) bool fromCache,
  }) = _CouponSnapshot;

  factory CouponSnapshot.fromJson(Map<String, dynamic> json) =>
      _$CouponSnapshotFromJson(json);
}
