import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/coupons/data/drift_coupons_cache.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupons_repository.dart';

final class NestCouponsRepository implements CouponsRepository {
  NestCouponsRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftCouponsCache _cache;

  @override
  Future<CouponSnapshot> load({bool forceRefresh = false}) async {
    try {
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/coupons',
      );
      final snapshot = CouponSnapshot(
        coupons: ((response.data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(Coupon.fromJson)
            .toList(),
        updatedAt: DateTime.now(),
      );
      await _cache.write(snapshot);
      return snapshot;
    } catch (_) {
      final cached = await _cache.read();
      if (cached != null) return cached;
      return CouponSnapshot(
        coupons: const [],
        updatedAt: DateTime.now(),
      );
    }
  }

  @override
  Future<Coupon> claim(String id) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/coupons/$id/claim',
    );
    final claimed = Coupon.fromJson(response.data!);
    await _cache.upsert(claimed);
    return claimed;
  }

  @override
  Future<Coupon?> cachedCoupon(String id) => _cache.coupon(id);
}
