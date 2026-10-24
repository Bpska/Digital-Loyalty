import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupons_repository.dart';

part 'coupons_controller.g.dart';

@riverpod
class CouponsController extends _$CouponsController {
  bool _disposed = false;

  @override
  Future<CouponSnapshot> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(couponsRepositoryProvider).load();
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref.read(couponsRepositoryProvider).load(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
    }
  }

  Future<Coupon?> claim(String id) async {
    final claimed = await ref.read(couponsRepositoryProvider).claim(id);
    await refresh();
    return claimed;
  }
}

@Riverpod(keepAlive: true)
CouponsRepository couponsRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');

@riverpod
Future<Coupon?> couponById(Ref ref, String id) async {
  final current = ref.watch(couponsControllerProvider).value;
  return current?.coupons.where((item) => item.id == id).firstOrNull ??
      ref.read(couponsRepositoryProvider).cachedCoupon(id);
}
