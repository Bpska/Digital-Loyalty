import 'dart:convert';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';

final class DriftNearbyCache {
  DriftNearbyCache(this._database);
  final AppDatabase _database;
  static const _key = 'nearby.snapshot.v1';
  Future<NearbySnapshot?> read() async {
    final value = await _database.readCache(_key);
    if (value == null) return null;
    return NearbySnapshot.fromJson(
      jsonDecode(value) as Map<String, dynamic>,
    ).copyWith(fromCache: true);
  }

  Future<void> write(NearbySnapshot value) =>
      _database.writeCache(_key, jsonEncode(value.toJson()));
}
