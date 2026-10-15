import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/coupons/data/fake_coupons_repository.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';

void main() {
  test('loads available and claimed coupons', () async {
    final snapshot = await FakeCouponsRepository().load();
    expect(
      snapshot.coupons.any((item) => item.status == CouponStatus.available),
      isTrue,
    );
    expect(
      snapshot.coupons.any((item) => item.status == CouponStatus.claimed),
      isTrue,
    );
  });

  test('claim returns and retains an offline redemption code', () async {
    final repository = FakeCouponsRepository();
    final claimed = await repository.claim('coupon-available');
    final cached = await repository.cachedCoupon('coupon-available');

    expect(claimed.status, CouponStatus.claimed);
    expect(claimed.redemptionCode, isNotEmpty);
    expect(cached?.redemptionCode, claimed.redemptionCode);
  });
}
