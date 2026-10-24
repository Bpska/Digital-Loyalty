import 'dart:async';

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
          final dashboard = CustomerDashboard.fromJson(response.data!);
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
          final dashboard = CustomerDashboard.fromJson(response.data!);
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
      // Preserve current content when a refresh fails
      if (cached != null && cached.hasData) {
        yield cached.copyWith(
          status: ResourceStatus.offline,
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
          status: ResourceStatus.offline,
          lastUpdated: DateTime.now(),
          isFromCache: true,
          errorMessage: 'Offline mode. Log in to sync your account.',
        );
      }
    }
  }
}
