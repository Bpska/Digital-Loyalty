import 'dart:convert';

import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';

final class DriftDashboardCache {
  DriftDashboardCache(this._database);

  final AppDatabase _database;

  static String cacheKey(String accountId) => 'account:$accountId:dashboard.v1';

  Future<ResourceState<CustomerDashboard>?> read(String accountId) async {
    final key = cacheKey(accountId);
    final entry = await _database.readCacheEntry(key);
    if (entry == null) return null;

    try {
      final json = jsonDecode(entry.payload) as Map<String, dynamic>;
      final dashboard = CustomerDashboard.fromJson(json);
      final isFresh = CacheFreshnessPolicy.homeSummary.isFresh(entry.updatedAt);
      final isExpired = CacheFreshnessPolicy.homeSummary.isExpired(entry.updatedAt);

      return ResourceState<CustomerDashboard>(
        data: dashboard,
        status: isExpired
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

  Future<void> write(String accountId, CustomerDashboard dashboard) async {
    final key = cacheKey(accountId);
    await _database.writeCache(
      key,
      jsonEncode(dashboard.toJson()),
      isPrivate: true,
      scope: accountId,
    );
  }

  Future<void> clear(String accountId) async {
    await _database.deleteCache(cacheKey(accountId));
  }
}
