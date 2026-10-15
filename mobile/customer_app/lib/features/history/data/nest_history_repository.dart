import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/history/data/drift_history_cache.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';

final class NestHistoryRepository implements HistoryRepository {
  NestHistoryRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftHistoryCache _cache;
  @override
  Future<HistorySnapshot> load({
    String? business,
    bool forceRefresh = false,
  }) async {
    try {
      final query = <String, dynamic>{
        'limit': 25,
        if (business != null) 'business': business,
      };
      final responses = await Future.wait([
        _api.dio.get<Map<String, dynamic>>(
          '/customer/checkins/history',
          queryParameters: query,
        ),
        _api.dio.get<Map<String, dynamic>>(
          '/customer/loyalty-history',
          queryParameters: query,
        ),
      ]);
      final result = HistorySnapshot(
        visits: ((responses[0].data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(VisitHistoryEntry.fromJson)
            .toList(),
        loyalty: ((responses[1].data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(LoyaltyHistoryEntry.fromJson)
            .toList(),
        visitsCursor: responses[0].data?['nextCursor'] as String?,
        loyaltyCursor: responses[1].data?['nextCursor'] as String?,
        updatedAt: DateTime.now(),
      );
      await _cache.write(result);
      return result;
    } catch (_) {
      final cached = await _cache.read();
      if (cached != null) return cached;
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
    final result = current.copyWith(
      visits: [
        ...current.visits,
        ...((response.data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(VisitHistoryEntry.fromJson),
      ],
      visitsCursor: response.data?['nextCursor'] as String?,
      updatedAt: DateTime.now(),
      fromCache: false,
    );
    await _cache.write(result);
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
    final result = current.copyWith(
      loyalty: [
        ...current.loyalty,
        ...((response.data?['items'] as List?) ?? [])
            .cast<Map<String, dynamic>>()
            .map(LoyaltyHistoryEntry.fromJson),
      ],
      loyaltyCursor: response.data?['nextCursor'] as String?,
      updatedAt: DateTime.now(),
      fromCache: false,
    );
    await _cache.write(result);
    return result;
  }
}
