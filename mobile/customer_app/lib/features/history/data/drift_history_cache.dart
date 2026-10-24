import 'dart:convert';

import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';

final class DriftHistoryCache {
  DriftHistoryCache(this._database);

  final AppDatabase _database;

  static String cacheKey(String accountId, [String? business]) =>
      'account:$accountId:history${business != null ? ":$business" : ""}.v1';

  Future<ResourceState<HistorySnapshot>?> read(
    String accountId, {
    String? business,
  }) async {
    final key = cacheKey(accountId, business);
    final entry = await _database.readCacheEntry(key);
    if (entry == null) return null;

    try {
      final value = HistorySnapshot.fromJson(
        jsonDecode(entry.payload) as Map<String, dynamic>,
      ).copyWith(fromCache: true);

      final isFresh = CacheFreshnessPolicy.walletHistory.isFresh(entry.updatedAt);
      final isExpired = CacheFreshnessPolicy.walletHistory.isExpired(entry.updatedAt);

      return ResourceState<HistorySnapshot>(
        data: value,
        status: (value.visits.isEmpty && value.loyalty.isEmpty)
            ? ResourceStatus.empty
            : isExpired
                ? ResourceStatus.stale
                : isFresh
                    ? ResourceStatus.fresh
                    : ResourceStatus.stale,
        lastUpdated: entry.updatedAt,
        isFromCache: true,
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> write(
    String accountId,
    HistorySnapshot value, {
    String? business,
  }) async {
    final key = cacheKey(accountId, business);
    await _database.writeCache(
      key,
      jsonEncode(value.toJson()),
      isPrivate: true,
      scope: accountId,
    );
  }

  Future<void> clear(String accountId) async {
    await _database.deleteCacheByPrefix('account:$accountId:history');
  }
}
