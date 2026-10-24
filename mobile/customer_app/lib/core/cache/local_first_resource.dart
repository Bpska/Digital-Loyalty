import 'dart:async';

/// Freshness and expiry configuration for a data type.
class CacheFreshnessPolicy {
  const CacheFreshnessPolicy({
    required this.freshnessDuration,
    required this.maxStaleDuration,
  });

  /// Duration after which cached data is considered stale and should be
  /// refreshed in the background.
  final Duration freshnessDuration;

  /// Duration after which cached data is considered expired and should not
  /// be trusted as active (though it can still be shown with an offline warning).
  final Duration maxStaleDuration;

  /// Is the cached timestamp still fresh (no background refresh required unless forced)?
  bool isFresh(DateTime updatedAt, [DateTime? now]) {
    final current = now ?? DateTime.now();
    return current.difference(updatedAt) < freshnessDuration;
  }

  /// Has the cached timestamp exceeded the max stale duration?
  bool isExpired(DateTime updatedAt, [DateTime? now]) {
    final current = now ?? DateTime.now();
    return current.difference(updatedAt) >= maxStaleDuration;
  }

  // Predefined domain policies:
  /// Home summaries: fresh for 5 mins, expired after 24 hours.
  static const homeSummary = CacheFreshnessPolicy(
    freshnessDuration: Duration(minutes: 5),
    maxStaleDuration: Duration(hours: 24),
  );

  /// Membership cards & active wallet: fresh for 2 mins, expired after 7 days.
  static const membershipCards = CacheFreshnessPolicy(
    freshnessDuration: Duration(minutes: 2),
    maxStaleDuration: Duration(days: 7),
  );

  /// Wallet history & points ledger: fresh for 5 mins, expired after 30 days.
  static const walletHistory = CacheFreshnessPolicy(
    freshnessDuration: Duration(minutes: 5),
    maxStaleDuration: Duration(days: 30),
  );

  /// Restaurant menus: fresh for 30 mins, expired after 7 days.
  static const restaurantMenu = CacheFreshnessPolicy(
    freshnessDuration: Duration(minutes: 30),
    maxStaleDuration: Duration(days: 7),
  );

  /// Hotel & merchant info: fresh for 1 hour, expired after 14 days.
  static const merchantOrHotel = CacheFreshnessPolicy(
    freshnessDuration: Duration(hours: 1),
    maxStaleDuration: Duration(days: 14),
  );

  /// Coupons & rewards feed: fresh for 10 mins, expired after 3 days.
  static const couponsAndRewards = CacheFreshnessPolicy(
    freshnessDuration: Duration(minutes: 10),
    maxStaleDuration: Duration(days: 3),
  );
}

/// Distinct states for local-first data lifecycle.
enum ResourceStatus {
  /// First load, cold cache, no data available yet.
  loading,

  /// Displaying cached data while a background refresh is actively running.
  refreshing,

  /// Up-to-date data (within freshness threshold).
  fresh,

  /// Cached data is displayed, but its freshness threshold has passed.
  stale,

  /// Network is unreachable or timed out; cached content is preserved.
  offline,

  /// Cache and network confirmed empty list/dataset.
  empty,

  /// Network fetch failed and no cached data exists.
  error,
}

/// Generic container representing the state of local-first data.
class ResourceState<T> {
  const ResourceState({
    this.data,
    required this.status,
    this.lastUpdated,
    this.errorMessage,
    this.isFromCache = false,
  });

  final T? data;
  final ResourceStatus status;
  final DateTime? lastUpdated;
  final String? errorMessage;
  final bool isFromCache;

  bool get hasData => data != null;
  bool get isLoading => status == ResourceStatus.loading;
  bool get isRefreshing => status == ResourceStatus.refreshing;
  bool get isOffline => status == ResourceStatus.offline;
  bool get isStale => status == ResourceStatus.stale;
  bool get isFresh => status == ResourceStatus.fresh;
  bool get isEmpty => status == ResourceStatus.empty;
  bool get hasError => status == ResourceStatus.error;

  ResourceState<T> copyWith({
    T? data,
    ResourceStatus? status,
    DateTime? lastUpdated,
    String? errorMessage,
    bool? isFromCache,
  }) {
    return ResourceState<T>(
      data: data ?? this.data,
      status: status ?? this.status,
      lastUpdated: lastUpdated ?? this.lastUpdated,
      errorMessage: errorMessage ?? this.errorMessage,
      isFromCache: isFromCache ?? this.isFromCache,
    );
  }

  /// Formatted last updated text for UI indicators (e.g. "Updated 2m ago")
  String? formatLastUpdated() {
    if (lastUpdated == null) return null;
    final diff = DateTime.now().difference(lastUpdated!);
    if (diff.inSeconds < 60) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }

  @override
  String toString() =>
      'ResourceState(status: $status, hasData: $hasData, lastUpdated: $lastUpdated, fromCache: $isFromCache)';
}

/// Thread-safe in-flight deduplicator for concurrent refresh requests.
class ConcurrentRequestDeduplicator {
  final Map<String, Future<dynamic>> _inFlight = {};

  /// Executes [task] if no request for [key] is in flight, or joins the existing in-flight future.
  Future<T> run<T>(String key, Future<T> Function() task) async {
    if (_inFlight.containsKey(key)) {
      final existing = _inFlight[key]!;
      return (await existing) as T;
    }

    final completer = Completer<T>();
    _inFlight[key] = completer.future;
    completer.future.ignore();

    try {
      final result = await task();
      completer.complete(result);
      return result;
    } catch (e, st) {
      completer.completeError(e, st);
      rethrow;
    } finally {
      _inFlight.remove(key);
    }
  }

  /// Check whether a key is currently executing.
  bool isInFlight(String key) => _inFlight.containsKey(key);

  /// Clear all tracking.
  void clear() => _inFlight.clear();
}

/// Scoped context tracking to prevent race conditions when account, tenant,
/// or branch changes while network requests are in flight.
class ScopedContextTracker {
  String? _currentAccountId;
  String? _currentTenantId;
  String? _currentBranchId;

  String? get currentAccountId => _currentAccountId;
  String? get currentTenantId => _currentTenantId;
  String? get currentBranchId => _currentBranchId;

  void setAccount(String? accountId) {
    _currentAccountId = accountId;
  }

  void setTenant(String? tenantId) {
    _currentTenantId = tenantId;
  }

  void setBranch(String? branchId) {
    _currentBranchId = branchId;
  }

  void clearSession() {
    _currentAccountId = null;
    _currentTenantId = null;
    _currentBranchId = null;
  }

  /// Validates whether a captured request scope is still valid.
  bool isScopeValid({
    String? expectedAccount,
    String? expectedTenant,
    String? expectedBranch,
  }) {
    if (expectedAccount != null && expectedAccount != _currentAccountId) {
      return false;
    }
    if (expectedTenant != null && expectedTenant != _currentTenantId) {
      return false;
    }
    if (expectedBranch != null && expectedBranch != _currentBranchId) {
      return false;
    }
    return true;
  }
}
