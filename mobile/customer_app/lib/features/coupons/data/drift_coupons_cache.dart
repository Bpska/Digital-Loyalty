import 'dart:convert';

import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';

final class DriftCouponsCache {
  DriftCouponsCache(this._database);
  static const _snapshotKey = 'coupons.snapshot.v1';
  final AppDatabase _database;

  Future<CouponSnapshot?> read() async {
    final payload = await _database.readCache(_snapshotKey);
    if (payload == null) return null;
    return CouponSnapshot.fromJson(
      jsonDecode(payload) as Map<String, dynamic>,
    ).copyWith(fromCache: true);
  }

  Future<void> write(CouponSnapshot value) =>
      _database.writeCache(_snapshotKey, jsonEncode(value.toJson()));

  Future<Coupon?> coupon(String id) async =>
      (await read())?.coupons.where((coupon) => coupon.id == id).firstOrNull;

  Future<void> upsert(Coupon coupon) async {
    final current = await read();
    final items = [...?current?.coupons]
      ..removeWhere((item) => item.id == coupon.id)
      ..add(coupon);
    await write(CouponSnapshot(coupons: items, updatedAt: DateTime.now()));
  }
}
