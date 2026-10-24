import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/history/data/drift_history_cache.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';

final class NestHistoryRepository implements HistoryRepository {
  NestHistoryRepository(
    this._api,
    this._cache, {
    ScopedContextTracker? scopeTracker,
  }) : _scopeTracker = scopeTracker ?? ScopedContextTracker();

  final ApiClient _api;
  final DriftHistoryCache _cache;
  final ScopedContextTracker _scopeTracker;

  @override
  Future<HistorySnapshot> load({
    String? business,
    bool forceRefresh = false,
  }) async {
    final accountId = _scopeTracker.currentAccountId ?? 'me';
    if (!forceRefresh) {
      final cached = await _cache.read(accountId, business: business);
      if (cached != null && cached.status == ResourceStatus.fresh && cached.data != null) {
        return cached.data!;
      }
    }

    try {
      final query = <String, dynamic>{
        'limit': 25,
        if (business != null) 'business': business,
      };
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/history/summary',
        queryParameters: query,
      );
      final result = HistorySnapshot(
        visits: ((response.data?['visits'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(VisitHistoryEntry.fromJson)
            .toList(),
        loyalty: ((response.data?['loyalty'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(LoyaltyHistoryEntry.fromJson)
            .toList(),
        visitsCursor: response.data?['visitsCursor'] as String?,
        loyaltyCursor: response.data?['loyaltyCursor'] as String?,
        updatedAt: DateTime.now(),
      );
      if (_scopeTracker.isScopeValid(expectedAccount: accountId == 'me' ? null : accountId)) {
        await _cache.write(accountId, result, business: business);
      }
      return result;
    } catch (_) {
      final cached = await _cache.read(accountId, business: business);
      if (cached != null && cached.data != null) return cached.data!;
      rethrow;
    }
  }

  @override
  Future<HistorySnapshot> loadMoreVisits(
    HistorySnapshot current, {
    String? business,
  }) async {
    if (current.visitsCursor == null) return current;
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/customer/checkins/history',
      queryParameters: {
        'limit': 25,
        'cursor': current.visitsCursor,
        if (business != null) 'business': business,
      },
    );
    final existingVisitIds = current.visits.map((v) => v.id).toSet();
    final newVisits = ((response.data?['items'] as List?) ?? [])
        .cast<Map<String, dynamic>>()
        .map(VisitHistoryEntry.fromJson)
        .where((v) => existingVisitIds.add(v.id))
        .toList();

    final result = current.copyWith(
      visits: [
        ...current.visits,
        ...newVisits,
      ],
      visitsCursor: response.data?['nextCursor'] as String?,
      updatedAt: DateTime.now(),
      fromCache: false,
    );
    final accountId = _scopeTracker.currentAccountId ?? 'me';
    await _cache.write(accountId, result, business: business);
    return result;
  }

  @override
  Future<HistorySnapshot> loadMoreLoyalty(
    HistorySnapshot current, {
    String? business,
  }) async {
    if (current.loyaltyCursor == null) return current;
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/customer/loyalty-history',
      queryParameters: {
        'limit': 25,
        'cursor': current.loyaltyCursor,
        if (business != null) 'business': business,
      },
    );
    final existingLoyaltyIds = current.loyalty.map((l) => l.id).toSet();
    final newLoyalty = ((response.data?['items'] as List?) ?? [])
        .cast<Map<String, dynamic>>()
        .map(LoyaltyHistoryEntry.fromJson)
        .where((l) => existingLoyaltyIds.add(l.id))
        .toList();

    final result = current.copyWith(
      loyalty: [
        ...current.loyalty,
        ...newLoyalty,
      ],
      loyaltyCursor: response.data?['nextCursor'] as String?,
      updatedAt: DateTime.now(),
      fromCache: false,
    );
    final accountId = _scopeTracker.currentAccountId ?? 'me';
    await _cache.write(accountId, result, business: business);
    return result;
  }
}
