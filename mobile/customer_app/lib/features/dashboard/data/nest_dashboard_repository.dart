import 'dart:async';

import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/dashboard/data/drift_dashboard_cache.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';

final class NestDashboardRepository implements DashboardRepository {
  NestDashboardRepository(
    this._api,
    this._cache, {
    ConcurrentRequestDeduplicator? deduplicator,
    ScopedContextTracker? scopeTracker,
  })  : _deduplicator = deduplicator ?? ConcurrentRequestDeduplicator(),
        _scopeTracker = scopeTracker ?? ScopedContextTracker();

  final ApiClient _api;
  final DriftDashboardCache _cache;
  final ConcurrentRequestDeduplicator _deduplicator;
  final ScopedContextTracker _scopeTracker;

  static CustomerDashboard _parseDashboard(Map<String, dynamic> raw) {
    final normalizedVisits = (raw['recentVisits'] as List<dynamic>? ?? const [])
        .whereType<Map>()
        .map((v) {
          final map = Map<String, dynamic>.from(v);
          final businessName = (map['businessName'] ?? 'Partner Store').toString();
          return <String, dynamic>{
            'id': (map['id'] ?? '').toString(),
            'businessId': map['businessId']?.toString(),
            'amount': double.tryParse(map['amount']?.toString() ?? ''),
            'businessName': businessName,
            'branchName': (map['branchName'] ?? businessName).toString(),
            'occurredAt': (map['occurredAt'] ?? DateTime.now().toIso8601String()).toString(),
            'summary': (map['summary'] ?? map['note'] ?? 'Store Visit').toString(),
          };
        })
        .toList();

    final normalized = <String, dynamic>{
      ...raw,
      'customerName': (raw['customerName'] ?? '').toString(),
      'wallets': raw['wallets'] is List ? raw['wallets'] : const <dynamic>[],
      'rewards': raw['rewards'] is List ? raw['rewards'] : const <dynamic>[],
      'coupons': raw['coupons'] is List ? raw['coupons'] : const <dynamic>[],
      'recentVisits': normalizedVisits,
      'bannerUrls': raw['bannerUrls'] is List ? raw['bannerUrls'] : const <dynamic>[],
    };
    return CustomerDashboard.fromJson(normalized);
  }

  static bool _isNetworkOfflineError(Object error) {
    if (error is DioException) {
      return error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.sendTimeout ||
          error.type == DioExceptionType.receiveTimeout;
    }
    return false;
  }

  @override
  Future<CustomerDashboard> loadDashboard({bool forceRefresh = false}) async {
    final accountId = _scopeTracker.currentAccountId ?? 'me';

    if (!forceRefresh) {
      final cached = await _cache.read(accountId);
      if (cached != null && cached.status == ResourceStatus.fresh && cached.data != null) {
        return cached.data!;
      }
    }

    try {
      final fresh = await _deduplicator.run(
        'account:$accountId:dashboard',
        () async {
          final response = await _api.dio.get<Map<String, dynamic>>(
            '/customer/dashboard',
          );
          final dashboard = _parseDashboard(response.data ?? const <String, dynamic>{});
          if (_scopeTracker.isScopeValid(expectedAccount: accountId == 'me' ? null : accountId)) {
            await _cache.write(accountId, dashboard);
          }
          return dashboard;
        },
      );
      return fresh;
    } catch (_) {
      final cached = await _cache.read(accountId);
      if (cached != null && cached.data != null) {
        return cached.data!;
      }
      return CustomerDashboard(
        customerName: '',
        wallets: const [],
        rewards: const [],
        coupons: const [],
        recentVisits: const [],
        bannerUrls: const [],
        updatedAt: DateTime.now(),
      );
    }
  }

  @override
  Stream<ResourceState<CustomerDashboard>> watchDashboard({
    bool forceRefresh = false,
  }) async* {
    final accountId = _scopeTracker.currentAccountId ?? 'me';
    final cached = await _cache.read(accountId);

    if (cached != null && cached.hasData) {
      yield cached;
      // If fresh and not forcing refresh, we don't need background refresh
      if (!forceRefresh && cached.status == ResourceStatus.fresh) {
        return;
      }
      // Notify UI that a background refresh is starting while preserving cached data
      yield cached.copyWith(status: ResourceStatus.refreshing);
    } else {
      yield const ResourceState(status: ResourceStatus.loading);
    }

    try {
      final fresh = await _deduplicator.run(
        'account:$accountId:dashboard',
        () async {
          final response = await _api.dio.get<Map<String, dynamic>>(
            '/customer/dashboard',
          );
          final dashboard = _parseDashboard(response.data ?? const <String, dynamic>{});
          if (_scopeTracker.isScopeValid(expectedAccount: accountId == 'me' ? null : accountId)) {
            await _cache.write(accountId, dashboard);
          }
          return dashboard;
        },
      );

      // Verify that account context has not switched while request was in-flight
      if (!_scopeTracker.isScopeValid(expectedAccount: accountId == 'me' ? null : accountId)) {
        return;
      }

      yield ResourceState(
        data: fresh,
        status: ResourceStatus.fresh,
        lastUpdated: DateTime.now(),
        isFromCache: false,
      );
    } catch (e) {
      final isOffline = _isNetworkOfflineError(e);
      // Preserve current content when a refresh fails
      if (cached != null && cached.hasData) {
        yield cached.copyWith(
          status: isOffline ? ResourceStatus.offline : ResourceStatus.stale,
          errorMessage: e.toString(),
        );
      } else {
        // Clean default state without dummy data
        final fallback = CustomerDashboard(
          customerName: '',
          wallets: const [],
          rewards: const [],
          coupons: const [],
          recentVisits: const [],
          bannerUrls: const [],
          updatedAt: DateTime.now(),
        );
        yield ResourceState(
          data: fallback,
          status: isOffline ? ResourceStatus.offline : ResourceStatus.error,
          lastUpdated: DateTime.now(),
          isFromCache: false,
          errorMessage: e.toString(),
        );
      }
    }
  }
}
