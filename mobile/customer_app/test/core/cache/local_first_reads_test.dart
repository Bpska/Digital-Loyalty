import 'package:dio/dio.dart';
import 'package:drift/native.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/dashboard/data/drift_dashboard_cache.dart';
import 'package:scanloyal_customer/features/dashboard/data/nest_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/ordering/data/drift_ordering_cache.dart';
import 'package:scanloyal_customer/features/ordering/data/nest_ordering_repository.dart';
import 'package:scanloyal_customer/features/wallet/data/drift_wallet_cache.dart';

void main() {
  late AppDatabase db;
  late DriftDashboardCache dashboardCache;
  late DriftOrderingCache orderingCache;
  late DriftWalletCache walletCache;
  late ScopedContextTracker scopeTracker;
  late ConcurrentRequestDeduplicator deduplicator;

  setUp(() {
    db = AppDatabase.forTesting(NativeDatabase.memory());
    dashboardCache = DriftDashboardCache(db);
    orderingCache = DriftOrderingCache(db);
    walletCache = DriftWalletCache(db);
    scopeTracker = ScopedContextTracker();
    deduplicator = ConcurrentRequestDeduplicator();
  });

  tearDown(() async {
    await db.close();
  });

  group('Local-First Reads - Cold Cache', () {
    test('cold cache emits loading then fresh data upon network success', () async {
      scopeTracker.setAccount('usr_101');
      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            return handler.resolve(
              Response(
                requestOptions: options,
                statusCode: 200,
                data: {
                  'customerName': 'Aarav Patel',
                  'wallets': [],
                  'rewards': [],
                  'coupons': [],
                  'recentVisits': [],
                },
              ),
            );
          },
        ),
      );

      final apiClient = ApiClient(
        customDio: dio,
        environment: AppEnvironment.staging(),
        sessionStore: SecureSessionStore(const _FakeSecureStorage()),
        onSessionExpired: () async {},
      );

      final repo = NestDashboardRepository(
        apiClient,
        dashboardCache,
        deduplicator: deduplicator,
        scopeTracker: scopeTracker,
      );

      final states = await repo.watchDashboard().toList();
      expect(states.length, 2);
      expect(states[0].status, ResourceStatus.loading);
      expect(states[0].hasData, isFalse);

      expect(states[1].status, ResourceStatus.fresh);
      expect(states[1].hasData, isTrue);
      expect(states[1].data!.customerName, 'Aarav Patel');
      expect(states[1].isFromCache, isFalse);

      // Verify data is now persisted in Drift
      final cachedInDrift = await dashboardCache.read('usr_101');
      expect(cachedInDrift, isNotNull);
      expect(cachedInDrift!.data!.customerName, 'Aarav Patel');
    });
  });

  group('Local-First Reads - Warm Cache', () {
    test('warm cache renders immediately with status fresh without waiting for network', () async {
      scopeTracker.setAccount('usr_101');

      // Pre-seed Drift database
      await dashboardCache.write(
        'usr_101',
        const CustomerDashboard(
          customerName: 'Cached Aarav',
          wallets: [],
          rewards: [],
          coupons: [],
          recentVisits: [],
        ),
      );

      final dio = Dio();
      var networkHit = false;
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            networkHit = true;
            return handler.resolve(Response(requestOptions: options, statusCode: 200, data: {}));
          },
        ),
      );

      final apiClient = ApiClient(
        customDio: dio,
        environment: AppEnvironment.staging(),
        sessionStore: SecureSessionStore(const _FakeSecureStorage()),
        onSessionExpired: () async {},
      );

      final repo = NestDashboardRepository(
        apiClient,
        dashboardCache,
        deduplicator: deduplicator,
        scopeTracker: scopeTracker,
      );

      final states = await repo.watchDashboard().toList();
      expect(states.length, 1);
      expect(states[0].status, ResourceStatus.fresh);
      expect(states[0].data!.customerName, 'Cached Aarav');
      expect(states[0].isFromCache, isTrue);
      expect(networkHit, isFalse, reason: 'Fresh cache should not trigger network request');
    });
  });

  group('Local-First Reads - Expired/Stale Cache with Background Refresh', () {
    test('stale cache shows existing data immediately while background refresh updates Drift', () async {
      scopeTracker.setAccount('usr_101');

      // Write an old cache entry to Drift (updated 2 hours ago)
      await db.writeCache(
        DriftDashboardCache.cacheKey('usr_101'),
        '{"customerName": "Stale Aarav", "wallets": [], "rewards": [], "coupons": [], "recentVisits": []}',
        isPrivate: true,
        scope: 'usr_101',
        updatedAt: DateTime.now().subtract(const Duration(hours: 2)),
      );

      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            return handler.resolve(
              Response(
                requestOptions: options,
                statusCode: 200,
                data: {
                  'customerName': 'Fresh Network Aarav',
                  'wallets': [],
                  'rewards': [],
                  'coupons': [],
                  'recentVisits': [],
                },
              ),
            );
          },
        ),
      );

      final apiClient = ApiClient(
        customDio: dio,
        environment: AppEnvironment.staging(),
        sessionStore: SecureSessionStore(const _FakeSecureStorage()),
        onSessionExpired: () async {},
      );

      final repo = NestDashboardRepository(
        apiClient,
        dashboardCache,
        deduplicator: deduplicator,
        scopeTracker: scopeTracker,
      );

      final states = await repo.watchDashboard().toList();
      // Flow: 1. stale cached data -> 2. refreshing indicator with cached data -> 3. fresh network data
      expect(states.length, 3);
      expect(states[0].status, ResourceStatus.stale);
      expect(states[0].data!.customerName, 'Stale Aarav');

      expect(states[1].status, ResourceStatus.refreshing);
      expect(states[1].data!.customerName, 'Stale Aarav');

      expect(states[2].status, ResourceStatus.fresh);
      expect(states[2].data!.customerName, 'Fresh Network Aarav');

      // Verify Drift was updated with fresh data
      final updated = await dashboardCache.read('usr_101');
      expect(updated!.data!.customerName, 'Fresh Network Aarav');
    });
  });

  group('Local-First Reads - Offline Reopening & Refresh Failure', () {
    test('preserves cached content when background refresh fails with network error', () async {
      scopeTracker.setAccount('usr_101');

      await dashboardCache.write(
        'usr_101',
        const CustomerDashboard(
          customerName: 'Preserved Offline User',
          wallets: [],
          rewards: [],
          coupons: [],
          recentVisits: [],
        ),
      );

      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            return handler.reject(
              DioException(
                requestOptions: options,
                type: DioExceptionType.connectionError,
                error: 'Network unreachable',
              ),
            );
          },
        ),
      );

      final apiClient = ApiClient(
        customDio: dio,
        environment: AppEnvironment.staging(),
        sessionStore: SecureSessionStore(const _FakeSecureStorage()),
        onSessionExpired: () async {},
      );

      final repo = NestDashboardRepository(
        apiClient,
        dashboardCache,
        deduplicator: deduplicator,
        scopeTracker: scopeTracker,
      );

      // Force refresh to trigger background sync that fails
      final states = await repo.watchDashboard(forceRefresh: true).toList();
      expect(states.length, 3);
      expect(states[0].data!.customerName, 'Preserved Offline User');
      expect(states[1].status, ResourceStatus.refreshing);
      // Content preserved with status offline
      expect(states[2].status, ResourceStatus.offline);
      expect(states[2].data!.customerName, 'Preserved Offline User');
      expect(states[2].hasData, isTrue);
    });
  });

  group('Local-First Reads - Branch Switching & Race Condition Protection', () {
    test('in-flight response from old branch is discarded when branch switches', () async {
      scopeTracker.setBranch('branch_indiranagar');

      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) async {
            // Simulate slow network response
            await Future<void>.delayed(const Duration(milliseconds: 50));
            return handler.resolve(
              Response(
                requestOptions: options,
                statusCode: 200,
                data: [
                  {'id': 'm1', 'name': 'Indiranagar Special Coffee', 'retailPrice': '120'},
                ],
              ),
            );
          },
        ),
      );

      final apiClient = ApiClient(
        customDio: dio,
        environment: AppEnvironment.staging(),
        sessionStore: SecureSessionStore(const _FakeSecureStorage()),
        onSessionExpired: () async {},
      );

      final repo = NestOrderingRepository(
        apiClient,
        orderingCache,
        deduplicator: deduplicator,
        scopeTracker: scopeTracker,
      );

      // Start fetching for Indiranagar
      final future1 = repo.getMenuItems(branchId: 'branch_indiranagar');

      // User switches branch to Koramangala while request 1 is in flight!
      scopeTracker.setBranch('branch_koramangala');

      final items = await future1;
      expect(items.isNotEmpty, isTrue);

      // Cache for Indiranagar should NOT be written because expectedBranch ('branch_indiranagar') != current ('branch_koramangala')
      final indiranagarCache = await orderingCache.read(branchId: 'branch_indiranagar');
      expect(indiranagarCache, isNull, reason: 'Old branch response should be discarded upon context switch');
    });
  });

  group('Local-First Reads - Logout & Session Isolation', () {
    test('clearPrivateCache wipes account data on logout, keeping public caches intact', () async {
      // User A caches dashboard and wallet
      await dashboardCache.write('usr_A', const CustomerDashboard(
        customerName: 'User A',
        wallets: [],
        rewards: [],
        coupons: [],
        recentVisits: [],
      ));
      await walletCache.write('usr_A', const []);

      // Public branch menu cached
      await orderingCache.write(
        branchId: 'branch_main',
        items: const [],
      );

      expect(await dashboardCache.read('usr_A'), isNotNull);
      expect(await walletCache.read('usr_A'), isNotNull);
      expect(await orderingCache.read(branchId: 'branch_main'), isNotNull);

      // User A logs out
      await db.clearPrivateCache(accountId: 'usr_A');
      scopeTracker.clearSession();

      // User A private cache is wiped
      expect(await dashboardCache.read('usr_A'), isNull);
      expect(await walletCache.read('usr_A'), isNull);

      // Public menu cache is preserved
      expect(await orderingCache.read(branchId: 'branch_main'), isNotNull);

      // User B logs in
      scopeTracker.setAccount('usr_B');
      expect(await dashboardCache.read('usr_B'), isNull, reason: 'New account has cold cache');
    });
  });

  group('Local-First Reads - Concurrent Request Deduplication', () {
    test('concurrent calls for the same key join a single in-flight network request', () async {
      var callCount = 0;
      final future1 = deduplicator.run('menu:br1', () async {
        callCount++;
        await Future<void>.delayed(const Duration(milliseconds: 30));
        return 'MenuData';
      });

      final future2 = deduplicator.run('menu:br1', () async {
        callCount++;
        return 'MenuData2';
      });

      final results = await Future.wait([future1, future2]);
      expect(results[0], 'MenuData');
      expect(results[1], 'MenuData');
      expect(callCount, 1, reason: 'Second caller joined first in-flight task');
    });
  });
}

class _FakeSecureStorage implements FlutterSecureStorage {
  const _FakeSecureStorage();

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
