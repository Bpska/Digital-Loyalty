import 'dart:convert';

import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';

final class DriftOrderingCache {
  DriftOrderingCache(this._database);

  final AppDatabase _database;

  static String cacheKey(String branchId, [String? category]) =>
      'branch:$branchId:menu${category != null ? ":$category" : ""}.v1';

  Future<ResourceState<List<RestaurantMenuItem>>?> read({
    required String branchId,
    String? category,
  }) async {
    final key = cacheKey(branchId, category);
    final entry = await _database.readCacheEntry(key);
    if (entry == null) return null;

    try {
      final list = (jsonDecode(entry.payload) as List<dynamic>)
          .cast<Map<String, dynamic>>()
          .map(RestaurantMenuItem.fromJson)
          .toList();

      final isFresh = CacheFreshnessPolicy.restaurantMenu.isFresh(entry.updatedAt);
      final isExpired = CacheFreshnessPolicy.restaurantMenu.isExpired(entry.updatedAt);

      return ResourceState<List<RestaurantMenuItem>>(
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

  Future<void> write({
    required String branchId,
    String? category,
    required List<RestaurantMenuItem> items,
  }) async {
    final key = cacheKey(branchId, category);
    final jsonList = items.map((item) => item.toJson()).toList();

    await _database.writeCache(
      key,
      jsonEncode(jsonList),
      isPrivate: false,
      scope: 'branch:$branchId',
    );
  }

  Future<void> clearBranch(String branchId) async {
    await _database.deleteCacheByPrefix('branch:$branchId:menu');
  }
}
