import 'dart:convert';

import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';

final class DriftWalletCache {
  DriftWalletCache(this._database);

  final AppDatabase _database;

  static String cacheKey(String accountId) => 'account:$accountId:wallet_cards.v1';

  Future<ResourceState<List<LoyaltyWallet>>?> read(String accountId) async {
    final key = cacheKey(accountId);
    final entry = await _database.readCacheEntry(key);
    if (entry == null) return null;

    try {
      final list = (jsonDecode(entry.payload) as List<dynamic>)
          .cast<Map<String, dynamic>>()
          .map(LoyaltyWallet.fromJson)
          .toList();

      final isFresh = CacheFreshnessPolicy.membershipCards.isFresh(entry.updatedAt);
      final isExpired = CacheFreshnessPolicy.membershipCards.isExpired(entry.updatedAt);

      return ResourceState<List<LoyaltyWallet>>(
        data: list,
        status: list.isEmpty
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

  Future<void> write(String accountId, List<LoyaltyWallet> wallets) async {
    final key = cacheKey(accountId);
    await _database.writeCache(
      key,
      jsonEncode(wallets.map((w) => w.toJson()).toList()),
      isPrivate: true,
      scope: accountId,
    );
  }

  Future<void> clear(String accountId) async {
    await _database.deleteCache(cacheKey(accountId));
  }
}
