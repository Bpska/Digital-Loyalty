import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';

abstract interface class CouponsRepository {
  Future<CouponSnapshot> load({bool forceRefresh = false});
  Future<Coupon> claim(String id);
  Future<Coupon?> cachedCoupon(String id);
}
