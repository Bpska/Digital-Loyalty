import 'dart:convert';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';

final class DriftHistoryCache {
  DriftHistoryCache(this._database);
  final AppDatabase _database;
  static const _key = 'history.snapshot.v1';
  Future<HistorySnapshot?> read() async {
    final value = await _database.readCache(_key);
    if (value == null) return null;
    return HistorySnapshot.fromJson(
      jsonDecode(value) as Map<String, dynamic>,
    ).copyWith(fromCache: true);
  }

  Future<void> write(HistorySnapshot value) =>
      _database.writeCache(_key, jsonEncode(value.toJson()));
}
