import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupons_repository.dart';

final class FakeCouponsRepository implements CouponsRepository {
  FakeCouponsRepository() {
    final now = DateTime.now();
    _coupons = [
      Coupon(
        id: 'coupon-available',
        businessName: 'Glamour Studio',
        title: '20% off your next visit',
        description: 'Valid on services above ₹500',
        status: CouponStatus.available,
        discountType: CouponDiscountType.percentage,
        discountValue: 20,
        validTo: now.add(const Duration(days: 10)),
      ),
      Coupon(
        id: 'coupon-claimed',
        businessName: 'Brew House Café',
        title: 'Weekend coffee offer',
        description: 'Show this code at the counter',
        status: CouponStatus.claimed,
        discountType: CouponDiscountType.fixed,
        discountValue: 100,
        redemptionCode: 'CAFE-100',
        eventStartsAt: now.subtract(const Duration(hours: 2)),
        eventEndsAt: now.add(const Duration(days: 2)),
      ),
    ];
  }
  late List<Coupon> _coupons;

  @override
  Future<CouponSnapshot> load({bool forceRefresh = false}) async =>
      CouponSnapshot(
        coupons: List.unmodifiable(_coupons),
        updatedAt: DateTime.now(),
      );
  @override
  Future<Coupon?> cachedCoupon(String id) async =>
      _coupons.where((item) => item.id == id).firstOrNull;
  @override
  Future<Coupon> claim(String id) async {
    final index = _coupons.indexWhere((item) => item.id == id);
    if (index < 0) throw StateError('Coupon not found');
    final claimed = _coupons[index].copyWith(
      status: CouponStatus.claimed,
      redemptionCode: 'DEMO-${id.toUpperCase()}',
    );
    _coupons[index] = claimed;
    return claimed;
  }
}
