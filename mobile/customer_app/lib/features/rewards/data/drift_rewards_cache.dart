import 'dart:convert';

import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';

final class DriftRewardsCache {
  DriftRewardsCache(this._database);
  static const _snapshotKey = 'rewards.snapshot.v1';
  final AppDatabase _database;

  Future<RewardsSnapshot?> read() async {
    final payload = await _database.readCache(_snapshotKey);
    if (payload == null) return null;
    return RewardsSnapshot.fromJson(
      jsonDecode(payload) as Map<String, dynamic>,
    ).copyWith(fromCache: true);
  }

  Future<void> write(RewardsSnapshot snapshot) =>
      _database.writeCache(_snapshotKey, jsonEncode(snapshot.toJson()));

  Future<Reward?> reward(String id) async {
    final snapshot = await read();
    return snapshot?.rewards.where((reward) => reward.id == id).firstOrNull;
  }
}
