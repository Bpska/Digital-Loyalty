import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/app/app.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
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
import 'package:scanloyal_customer/features/hotel/data/fake_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/ordering/data/fake_ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/data/nest_ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:scanloyal_customer/features/support/data/fake_support_repository.dart';
import 'package:scanloyal_customer/features/support/data/nest_support_repository.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';
import 'package:uuid/uuid.dart';

Future<void> bootstrap(AppEnvironment environment) async {
  WidgetsFlutterBinding.ensureInitialized();
  const storage = FlutterSecureStorage();
  final sessionStore = SecureSessionStore(storage);
  final api = ApiClient(
    environment: environment,
    sessionStore: sessionStore,
    onSessionExpired: () async {},
  );
  final AuthRepository repository = environment.allowFakeRepositories
      ? FakeAuthRepository()
      : NestAuthRepository(api, sessionStore);
  final DashboardRepository dashboardRepository =
      environment.allowFakeRepositories
      ? FakeDashboardRepository()
      : NestDashboardRepository(api);
  final CheckInRepository checkInRepository = environment.allowFakeRepositories
      ? FakeCheckInRepository()
      : NestCheckInRepository(api);
  const databaseKeyName = 'encrypted_database_key';
  var databaseKey = await storage.read(key: databaseKeyName);
  if (databaseKey == null) {
    databaseKey = const Uuid().v4() + const Uuid().v4();
    await storage.write(key: databaseKeyName, value: databaseKey);
  }
  final database = await AppDatabase.open(encryptionKey: databaseKey);
  final rewardsCache = DriftRewardsCache(database);
  final couponsCache = DriftCouponsCache(database);
  final historyCache = DriftHistoryCache(database);
  final nearbyCache = DriftNearbyCache(database);
  final notificationCache = DriftNotificationsCache(database);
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
      : NestHistoryRepository(api, historyCache);
  final CouponsRepository couponsRepository = environment.allowFakeRepositories
      ? FakeCouponsRepository()
      : NestCouponsRepository(api, couponsCache);
  final RewardsRepository rewardsRepository = environment.allowFakeRepositories
      ? FakeRewardsRepository()
      : NestRewardsRepository(api, rewardsCache);
  final HotelRepository hotelRepository = environment.allowFakeRepositories
      ? FakeHotelRepository()
      : NestHotelRepository(api);
  final SupportRepository supportRepository = environment.allowFakeRepositories
      ? FakeSupportRepository()
      : NestSupportRepository(api);
  final OrderingRepository orderingRepository = environment.allowFakeRepositories
      ? FakeOrderingRepository()
      : NestOrderingRepository(api);
  runApp(
    ProviderScope(
      overrides: [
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
      child: const ScanLoyalApp(),
    ),
  );
}
