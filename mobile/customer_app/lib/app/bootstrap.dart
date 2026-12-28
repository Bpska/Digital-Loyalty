import 'dart:async';

import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/services/push_notification_service.dart';
import 'package:scanloyal_customer/screens/onboarding/welcome_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:drift/native.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/auth/data/fake_auth_repository.dart';
import 'package:scanloyal_customer/features/auth/data/nest_auth_repository.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/coupons/data/drift_coupons_cache.dart';
import 'package:scanloyal_customer/features/coupons/data/fake_coupons_repository.dart';
import 'package:scanloyal_customer/features/coupons/data/nest_coupons_repository.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupons_repository.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_controller.dart';
import 'package:scanloyal_customer/features/dashboard/data/drift_dashboard_cache.dart';
import 'package:scanloyal_customer/features/dashboard/data/fake_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/data/nest_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_repository.dart';
import 'package:scanloyal_customer/features/checkin/data/fake_checkin_repository.dart';
import 'package:scanloyal_customer/features/checkin/data/nest_checkin_repository.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_repository.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/data/nest_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/reviews/data/fake_reviews_repository.dart';
import 'package:scanloyal_customer/features/reviews/data/nest_reviews_repository.dart';
import 'package:scanloyal_customer/features/reviews/domain/reviews_repository.dart';
import 'package:scanloyal_customer/features/reviews/presentation/reviews_controller.dart';
import 'package:scanloyal_customer/features/notifications/data/drift_notifications_cache.dart';
import 'package:scanloyal_customer/features/notifications/data/fake_notifications_repository.dart';
import 'package:scanloyal_customer/features/notifications/data/nest_notifications_repository.dart';
import 'package:scanloyal_customer/features/notifications/domain/notifications_repository.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/features/nearby/data/drift_nearby_cache.dart';
import 'package:scanloyal_customer/features/nearby/data/fake_nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/data/nest_nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/history/data/drift_history_cache.dart';
import 'package:scanloyal_customer/features/history/data/fake_history_repository.dart';
import 'package:scanloyal_customer/features/history/data/nest_history_repository.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/rewards/data/drift_rewards_cache.dart';
import 'package:scanloyal_customer/features/rewards/data/fake_rewards_repository.dart';
import 'package:scanloyal_customer/features/rewards/data/nest_rewards_repository.dart';
import 'package:scanloyal_customer/features/rewards/domain/rewards_repository.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_controller.dart';
import 'package:scanloyal_customer/features/hotel/data/drift_hotel_cache.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/ordering/data/drift_ordering_cache.dart';
import 'package:scanloyal_customer/features/ordering/data/fake_ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/data/nest_ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:scanloyal_customer/features/support/data/fake_support_repository.dart';
import 'package:scanloyal_customer/features/support/data/nest_support_repository.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';
import 'package:scanloyal_customer/core/image/app_image_cache_config.dart';
import 'package:scanloyal_customer/core/performance/performance_tracker.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

Future<void> bootstrap(AppEnvironment environment, {Widget? rootWidget}) async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();

  PerformanceTracker.instance.startFrameTracking();
  AppImageCacheConfig.configureBoundedImageCache();

  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    debugPrint('Flutter Error: ${details.exceptionAsString()}');
  };

  ErrorWidget.builder = (FlutterErrorDetails details) {
    return Material(
      color: const Color(0xFFFBF9F5),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.error_outline_rounded,
                color: Color(0xFFE05A47),
                size: 48,
              ),
              const SizedBox(height: 16),
              const Text(
                'Something went wrong',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF1E242B),
                ),
              ),
              const SizedBox(height: 8),
              Text(
                details.exceptionAsString(),
                textAlign: TextAlign.center,
                maxLines: 4,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  color: Color(0xFF6B7280),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  };

  const storage = FlutterSecureStorage(
    aOptions: AndroidOptions(resetOnError: true),
  );
  final sessionStore = SecureSessionStore(storage);
  late final ApiClient api;
  api = ApiClient(
    environment: environment,
    sessionStore: sessionStore,
    onSessionExpired: () async {
      // Only redirect to WelcomeScreen if the user was actually in an active
      // authenticated shell; never replay OpeningAnimationScreen during login
      // or startup session restoration.
      if (api.accessToken == null || api.accessToken!.isEmpty) return;
      api.accessToken = null;
      final nav = AppShellController.shellNavigatorKey.currentState;
      if (nav != null) {
        nav.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const WelcomeScreen()),
          (_) => false,
        );
      }
    },
  );
  PushNotificationService.instance.setApiClient(api);
  LaneChatApiClient.configure(api);

  final AuthRepository repository = environment.allowFakeRepositories
      ? FakeAuthRepository()
      : NestAuthRepository(api, sessionStore);

  const databaseKeyName = 'encrypted_database_key';
  var databaseKey = 'default_secure_vault_key_fallback';
  try {
    final existing = await storage.read(key: databaseKeyName);
    if (existing != null && existing.isNotEmpty) {
      databaseKey = existing;
    } else {
      databaseKey = const Uuid().v4() + const Uuid().v4();
      await storage.write(key: databaseKeyName, value: databaseKey);
    }
  } catch (e) {
    debugPrint('SecureStorage read/write warning (using fallback key): $e');
  }

  AppDatabase database;
  try {
    database = await AppDatabase.open(encryptionKey: databaseKey);
  } catch (e) {
    debugPrint('AppDatabase open failed ($e), falling back to memory database');
    database = AppDatabase.forTesting(NativeDatabase.memory());
  }

  // Scoped context tracker and request deduplicator
  final scopeTracker = ScopedContextTracker();
  final deduplicator = ConcurrentRequestDeduplicator();

  // Local-first Drift caches
  final dashboardCache = DriftDashboardCache(database);
  final orderingCache = DriftOrderingCache(database);
  final hotelCache = DriftHotelCache(database);
  final rewardsCache = DriftRewardsCache(database);
  final couponsCache = DriftCouponsCache(database);
  final historyCache = DriftHistoryCache(database);
  final nearbyCache = DriftNearbyCache(database);
  final notificationCache = DriftNotificationsCache(database);

  final DashboardRepository dashboardRepository =
      environment.allowFakeRepositories
      ? FakeDashboardRepository()
      : NestDashboardRepository(
          api,
          dashboardCache,
          deduplicator: deduplicator,
          scopeTracker: scopeTracker,
        );
  final CheckInRepository checkInRepository = environment.allowFakeRepositories
      ? FakeCheckInRepository()
      : NestCheckInRepository(api);
  final ReviewsRepository reviewsRepository = environment.allowFakeRepositories
      ? FakeReviewsRepository()
      : NestReviewsRepository(api);
  final ProfileRepository profileRepository = environment.allowFakeRepositories
      ? FakeProfileRepository()
      : NestProfileRepository(api);
  final NotificationsRepository notificationsRepository =
      environment.allowFakeRepositories
      ? FakeNotificationsRepository()
      : NestNotificationsRepository(api, notificationCache);
  final NearbyRepository nearbyRepository = environment.allowFakeRepositories
      ? FakeNearbyRepository()
      : NestNearbyRepository(api, nearbyCache);
  final HistoryRepository historyRepository = environment.allowFakeRepositories
      ? FakeHistoryRepository()
      : NestHistoryRepository(
          api,
          historyCache,
          scopeTracker: scopeTracker,
        );
  final CouponsRepository couponsRepository = environment.allowFakeRepositories
      ? FakeCouponsRepository()
      : NestCouponsRepository(api, couponsCache);
  final RewardsRepository rewardsRepository = environment.allowFakeRepositories
      ? FakeRewardsRepository()
      : NestRewardsRepository(api, rewardsCache);
  // Hotel records, inventory and prices must always come from the backend.
  final HotelRepository hotelRepository = NestHotelRepository(api, hotelCache);
  final SupportRepository supportRepository = environment.allowFakeRepositories
      ? FakeSupportRepository()
      : NestSupportRepository(api);
  final OrderingRepository orderingRepository = environment.allowFakeRepositories
      ? FakeOrderingRepository()
      : NestOrderingRepository(
          api,
          orderingCache,
          deduplicator: deduplicator,
          scopeTracker: scopeTracker,
        );

  final activityTracker = CustomerActivityTracker(api: api, db: database)
    ..attachLifecycleObserver();

  runApp(
    ProviderScope(
      overrides: [
        diningApiProvider.overrideWithValue(api),
        appDatabaseProvider.overrideWithValue(database),
        customerActivityTrackerProvider.overrideWithValue(activityTracker),
        scopedContextTrackerProvider.overrideWithValue(scopeTracker),
        authRepositoryProvider.overrideWithValue(repository),
        dashboardRepositoryProvider.overrideWithValue(dashboardRepository),
        checkInRepositoryProvider.overrideWithValue(checkInRepository),
        rewardsRepositoryProvider.overrideWithValue(rewardsRepository),
        couponsRepositoryProvider.overrideWithValue(couponsRepository),
        historyRepositoryProvider.overrideWithValue(historyRepository),
        nearbyRepositoryProvider.overrideWithValue(nearbyRepository),
        notificationsRepositoryProvider.overrideWithValue(
          notificationsRepository,
        ),
        reviewsRepositoryProvider.overrideWithValue(reviewsRepository),
        profileRepositoryProvider.overrideWithValue(profileRepository),
        hotelRepositoryProvider.overrideWithValue(hotelRepository),
        supportRepositoryProvider.overrideWithValue(supportRepository),
        orderingRepositoryProvider.overrideWithValue(orderingRepository),
      ],
      child: rootWidget!,
    ),
  );
  WidgetsBinding.instance.addPostFrameCallback((_) {
    unawaited(
      PushNotificationService.instance.initialize().catchError(
        (Object error) => debugPrint('Push initialization failed: $error'),
      ),
    );
  });
}
