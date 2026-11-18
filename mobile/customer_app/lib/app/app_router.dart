import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/screens/debug_design_system_screen.dart';
import 'package:scanloyal_customer/screens/debug_components_gallery_screen.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/screens/onboarding/welcome_screen.dart';
import 'package:scanloyal_customer/screens/onboarding/onboarding_screen.dart';
import 'package:scanloyal_customer/screens/auth/phone_login_screen.dart';
import 'package:scanloyal_customer/screens/auth/verify_code_screen.dart';
import 'package:scanloyal_customer/screens/auth/location_permission_screen.dart' as heylane_loc;
import 'package:scanloyal_customer/screens/auth/profile_setup_screen.dart' as heylane_prof;
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/features/superapp/superapp_root_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/complete_profile_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/intro_carousel_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/language_selection_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/location_permission_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/forgot_password_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/login_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/otp_verification_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/planned_auth_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/register_screen.dart';
import 'package:scanloyal_customer/features/auth/presentation/splash_screen.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupon_code_screen.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_screen.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_new_user_screen.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/home_skeleton_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_screen.dart';
import 'package:scanloyal_customer/features/reviews/presentation/reviews_screen.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_screen.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_screen.dart';
import 'package:scanloyal_customer/features/history/presentation/history_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/bharatperks_loyalty_rewards_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/reward_code_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/reward_redeemed_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_screen.dart';
import 'package:scanloyal_customer/features/dev/presentation/screen_catalog_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/business_loyalty_card_detail_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/offline_wallet_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/points_history_screen.dart';
import 'package:scanloyal_customer/features/wallet/presentation/wallet_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/claimed_offer_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/offer_detail_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/offers_feed_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/show_at_counter_screen.dart';
import 'package:scanloyal_customer/features/explore/presentation/location_off_explore_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_not_allowed_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_pending_approval_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_success_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/order_receipt_detail_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/booking_confirmed_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/cancel_booking_sheet.dart';
import 'package:scanloyal_customer/features/hotel/presentation/date_guest_picker_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_detail_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/review_book_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/select_room_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stay_filters_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stays_results_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/stays_search_screen.dart';
import 'package:scanloyal_customer/features/hotel/presentation/book_hotels_screen.dart';
import 'package:scanloyal_customer/features/trips/presentation/my_trips_screen.dart';
import 'package:scanloyal_customer/features/trips/presentation/trip_details_screen.dart';
import 'package:scanloyal_customer/features/trips/presentation/activity_feed_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/activity_orders_screen.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_hub_screen.dart';
import 'package:scanloyal_customer/features/profile/presentation/edit_profile_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/settings_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/lane_map_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/lane_vibe_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/loyal_customer_chart_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/delete_account_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/privacy_security_screen.dart';
import 'package:scanloyal_customer/features/support/presentation/help_support_screen.dart';
import 'package:scanloyal_customer/features/support/presentation/contact_support_screen.dart';
import 'package:scanloyal_customer/features/reviews/presentation/rate_your_visit_screen.dart';
import 'package:scanloyal_customer/features/reviews/presentation/rate_your_stay_screen.dart';
import 'package:scanloyal_customer/features/general/presentation/payment_screen.dart';
import 'package:scanloyal_customer/features/salon/presentation/salons_directory_screen.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_directory_screen.dart';

GoRouter createRouter({String initialLocation = '/', bool superapp = true}) => GoRouter(
  initialLocation: initialLocation,
  routes: [
    GoRoute(path: '/', builder: (_, __) => const SuperAppRootScreen()),
    GoRoute(path: '/home', redirect: (_, __) => '/'),
    GoRoute(path: '/dine-in/order', builder: (_, state) => DiningMenuScreen(
      businessId: state.uri.queryParameters['businessId'] ?? '', branchId: state.uri.queryParameters['branchId'] ?? '',
      tableId: state.uri.queryParameters['tableId'], tableCode: state.uri.queryParameters['table'])),
    GoRoute(path: '/order', redirect: (_, state) => '/dine-in/order?${state.uri.query}'),
    GoRoute(path: '/lane-map', builder: (_, __) => const LaneMapScreen()),
    GoRoute(path: '/lane-view', builder: (_, __) => const LaneMapScreen()),
    GoRoute(path: '/lane-vibe', builder: (_, state) => LaneVibeScreen(
      initialBusinessId: state.uri.queryParameters['businessId'],
      initialBusinessName: state.uri.queryParameters['name'],
    )),
    GoRoute(path: '/explore/vibe', builder: (_, state) => LaneVibeScreen(
      initialBusinessId: state.uri.queryParameters['businessId'],
      initialBusinessName: state.uri.queryParameters['name'],
    )),
    GoRoute(path: '/loyalty-chart', builder: (_, state) => LoyalCustomerChartScreen(
      businessId: state.uri.queryParameters['businessId'],
      businessName: state.uri.queryParameters['name'],
    )),
    GoRoute(path: '/business/loyalty-chart', builder: (_, state) => LoyalCustomerChartScreen(
      businessId: state.uri.queryParameters['businessId'],
      businessName: state.uri.queryParameters['name'],
    )),
    GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
    GoRoute(
      path: '/onboarding',
      builder: (_, __) => const IntroCarouselScreen(),
    ),
    GoRoute(
      path: '/onboarding/language',
      builder: (_, __) => const LanguageSelectionScreen(),
    ),
    GoRoute(
      path: '/onboarding/permissions',
      builder: (_, __) => const LocationPermissionScreen(),
    ),
    GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
    GoRoute(path: '/auth/login', builder: (_, __) => const LoginScreen()),
    GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
    GoRoute(path: '/auth/register', builder: (_, __) => const RegisterScreen()),
    GoRoute(
      path: '/auth/otp',
      builder: (_, state) => OtpVerificationScreen(
        phoneNumber: state.uri.queryParameters['phone'] ?? '+91 98765 43210',
      ),
    ),
    GoRoute(
      path: '/auth/complete-profile',
      builder: (_, __) => const CompleteProfileScreen(),
    ),
    GoRoute(path: '/home/new', builder: (_, __) => const HomeNewUserScreen()),
    GoRoute(
      path: '/states/home-skeleton',
      builder: (_, __) => const HomeSkeletonScreen(),
    ),
    GoRoute(
      path: '/dev/design-system',
      builder: (_, __) => const DebugDesignSystemScreen(),
    ),
    GoRoute(
      path: '/dev/heylane-tokens',
      builder: (_, __) => const DebugDesignSystemScreen(),
    ),
    GoRoute(
      path: '/dev/heylane-components',
      builder: (_, __) => const DebugComponentsGalleryScreen(),
    ),
    GoRoute(
      path: '/opening',
      builder: (_, __) => const OpeningAnimationScreen(),
    ),
    GoRoute(
      path: '/welcome',
      builder: (_, __) => const WelcomeScreen(),
    ),
    GoRoute(
      path: '/flow/onboarding',
      builder: (_, __) => const OnboardingScreen(),
    ),
    GoRoute(
      path: '/flow/login',
      builder: (_, __) => const PhoneLoginScreen(),
    ),
    GoRoute(
      path: '/flow/verify',
      builder: (_, state) => VerifyCodeScreen(
        phoneNumber: state.uri.queryParameters['phone'] ?? '98765 43210',
      ),
    ),
    GoRoute(
      path: '/flow/location',
      builder: (_, __) => const heylane_loc.LocationPermissionScreen(),
    ),
    GoRoute(
      path: '/flow/profile-setup',
      builder: (_, __) => const heylane_prof.ProfileSetupScreen(),
    ),
    GoRoute(
      path: '/shell',
      builder: (_, __) => const HeyLaneAppShell(),
    ),
    GoRoute(
      path: '/shell/maps',
      builder: (_, __) => const HeyLaneAppShell(initialTab: HeyLaneTab.laneMaps),
    ),
    GoRoute(
      path: '/shell/chat',
      builder: (_, __) => const HeyLaneAppShell(initialTab: HeyLaneTab.chat),
    ),
    GoRoute(
      path: '/shell/passes',
      builder: (_, __) => const HeyLaneAppShell(initialTab: HeyLaneTab.passes),
    ),
    GoRoute(
      path: '/dev/catalog',
      builder: (_, __) => const ScreenCatalogScreen(),
    ),
    GoRoute(
      path: '/dev/screens',
      builder: (_, __) => const ScreenCatalogScreen(),
    ),
    GoRoute(path: '/catalog', builder: (_, __) => const ScreenCatalogScreen()),
    GoRoute(
      path: '/auth/login-email',
      builder: (_, __) =>
          const PlannedAuthScreen(title: 'Email Login & Forgot Password'),
    ),
    GoRoute(
      path: '/states/force-update',
      builder: (_, __) =>
          const PlannedAuthScreen(title: 'App Force Update Available'),
    ),
    GoRoute(
      path: '/states/network-error',
      builder: (_, __) =>
          const PlannedAuthScreen(title: 'No Internet Connection'),
    ),
    GoRoute(
      path: '/notifications/empty',
      builder: (_, __) => const NotificationsScreen(),
    ),
    GoRoute(
      path: '/forgot-password',
      builder: (_, __) => const ForgotPasswordScreen(),
    ),
    GoRoute(
      path: '/verify-email',
      builder: (_, __) => const PlannedAuthScreen(title: 'Verify email'),
    ),
    GoRoute(
      path: '/rewards',
      builder: (_, __) => const RewardsScreen(),
    ),
    GoRoute(
      path: '/coupons',
      builder: (_, __) => const CouponsScreen(),
    ),
    GoRoute(
      path: '/profile',
      builder: (_, __) => const ProfileHubScreen(),
    ),
    GoRoute(
      path: '/review',
      builder: (_, state) => ReviewsScreen(
        businessId: state.uri.queryParameters['businessId'] ?? '',
      ),
    ),
    GoRoute(
      path: '/notifications',
      builder: (_, __) => const NotificationsScreen(),
    ),
    GoRoute(path: '/nearby', builder: (_, __) => const NearbyScreen()),
    GoRoute(path: '/history', builder: (_, __) => const HistoryScreen()),
    GoRoute(
      path: '/loyalty-history',
      builder: (_, __) => const HistoryScreen(),
    ),
    GoRoute(
      path: '/coupons/:id',
      builder: (_, state) =>
          CouponCodeScreen(couponId: state.pathParameters['id']!),
    ),
    GoRoute(
      path: '/rewards/loyalty',
      builder: (_, __) => const BharatPerksLoyaltyRewardsScreen(),
    ),
    GoRoute(
      path: '/rewards/reward_redeemed',
      builder: (_, __) => const RewardRedeemedScreen(),
    ),
    GoRoute(
      path: '/rewards/redeemed/:id',
      builder: (_, state) => RewardRedeemedScreen(
        rewardId: state.pathParameters['id'] ?? 'BP-RED-4491',
      ),
    ),
    GoRoute(
      path: '/rewards/:id',
      builder: (_, state) =>
          RewardCodeScreen(rewardId: state.pathParameters['id']!),
    ),
    GoRoute(
      path: '/checkin',
      builder: (_, state) =>
          CheckInScreen(initialPayload: state.uri.queryParameters['payload']),
    ),
    GoRoute(path: '/wallet', builder: (_, __) => const WalletScreen()),
    GoRoute(
      path: '/wallet/cards/:id',
      builder: (_, state) => BusinessLoyaltyCardDetailScreen(
        businessId: state.pathParameters['id'] ?? 'masala-brew',
      ),
    ),
    GoRoute(
      path: '/wallet/history',
      builder: (_, __) => const PointsHistoryScreen(),
    ),
    GoRoute(
      path: '/wallet/offline',
      builder: (_, __) => const OfflineWalletScreen(),
    ),
    GoRoute(path: '/offers', builder: (_, __) => const OffersFeedScreen()),
    GoRoute(
      path: '/offers/:id',
      builder: (_, state) => OfferDetailScreen(
        offerId: state.pathParameters['id'] ?? 'mbrew-20off',
      ),
    ),
    GoRoute(
      path: '/offers/claimed/:id',
      builder: (_, state) => ClaimedOfferScreen(
        offerId: state.pathParameters['id'] ?? 'mbrew-20off',
      ),
    ),
    GoRoute(
      path: '/coupons/:id/counter',
      builder: (_, state) => ShowAtCounterScreen(
        voucherId: state.pathParameters['id'] ?? 'REWARD-MBC-9842',
      ),
    ),
    GoRoute(
      path: '/general/show_at_counter',
      builder: (_, __) => const ShowAtCounterScreen(),
    ),
    GoRoute(path: '/explore', builder: (_, __) => const DiningDirectoryScreen()),
    GoRoute(
      path: '/explore/list',
      builder: (_, __) => const DiningDirectoryScreen(),
    ),
    GoRoute(path: '/explore/map', builder: (_, __) => const LaneMapScreen()),
    GoRoute(
      path: '/explore/business/:id',
      builder: (_, state) => DiningMenuScreen(businessId: state.pathParameters['id'] ?? '', branchId: state.uri.queryParameters['branchId'] ?? ''),
    ),
    GoRoute(
      path: '/states/location-off',
      builder: (_, __) => const LocationOffExploreScreen(),
    ),
    GoRoute(
      path: '/explore/location-off',
      builder: (_, __) => const LocationOffExploreScreen(),
    ),
    GoRoute(path: '/scan', builder: (_, __) => const DiningScannerScreen()),
    GoRoute(
      path: '/scan/loyalty_qr_scanner',
      builder: (_, __) => const DiningScannerScreen(),
    ),
    GoRoute(
      path: '/scan/success',
      builder: (_, state) {
        final extra = state.extra;
        if (extra is Map<String, dynamic>) {
          return CheckInSuccessScreen(
            merchantName: extra['businessName'] as String? ?? 'Masala Brew Café',
            location: extra['branchName'] as String? ?? 'Saheed Nagar, Bhubaneswar',
            tableNumber: extra['tableNumber'] as String? ?? 'Table 4',
            pointsEarned: extra['pointsEarned'] as int? ?? 25,
            totalPoints: extra['totalPoints'] as int? ?? 365,
          );
        }
        return const CheckInSuccessScreen();
      },
    ),
    GoRoute(
      path: '/scan/check_in_pending_approval',
      builder: (_, __) => const CheckInPendingApprovalScreen(),
    ),
    GoRoute(
      path: '/scan/pending',
      builder: (_, __) => const CheckInPendingApprovalScreen(),
    ),
    GoRoute(
      path: '/scan/check_in_not_allowed',
      builder: (_, __) => const CheckInNotAllowedScreen(),
    ),
    GoRoute(
      path: '/scan/limit-reached',
      builder: (_, __) => const CheckInNotAllowedScreen(),
    ),
    GoRoute(
      path: '/order/menu/:tableId',
      builder: (_, state) =>
          DiningMenuScreen(businessId: state.uri.queryParameters['businessId'] ?? '', branchId: state.uri.queryParameters['branchId'] ?? '', tableId: state.pathParameters['tableId']),
    ),
    GoRoute(path: '/order/menu', builder: (_, __) => const DiningDirectoryScreen()),
    GoRoute(path: '/order/cart', builder: (_, __) => const DiningDirectoryScreen()),
    GoRoute(
      path: '/order/tracking/:orderId',
      builder: (_, state) => DiningTrackingScreen(
        orderId: state.pathParameters['orderId'] ?? 'MB-4092',
      ),
    ),
    GoRoute(
      path: '/order/tracking',
      builder: (_, __) => const DiningDirectoryScreen(),
    ),
    GoRoute(
      path: '/ordering/order_receipt_detail',
      builder: (_, __) => const OrderReceiptDetailScreen(),
    ),
    GoRoute(
      path: '/order/receipt/:orderId',
      builder: (_, state) => OrderReceiptDetailScreen(
        orderId: state.pathParameters['orderId'] ?? 'A112',
      ),
    ),
    GoRoute(
      path: '/salons',
      builder: (_, __) => const SalonsDirectoryScreen(),
    ),
    GoRoute(
      path: '/kirana',
      builder: (_, __) => const KiranaDirectoryScreen(),
    ),
    GoRoute(
      path: '/hotel/search',
      builder: (_, __) => const BookHotelsScreen(),
    ),
    GoRoute(
      path: '/hotel/book-hotels',
      builder: (_, __) => const BookHotelsScreen(),
    ),
    GoRoute(
      path: '/stays',
      builder: (_, __) => const BookHotelsScreen(),
    ),
    GoRoute(
      path: '/hotel/stays-search',
      builder: (_, __) => const StaysSearchScreen(),
    ),
    GoRoute(
      path: '/hotel/date_guest_picker',
      builder: (_, __) => const DateGuestPickerScreen(),
    ),
    GoRoute(
      path: '/hotel/date-picker',
      builder: (_, __) => const DateGuestPickerScreen(),
    ),
    GoRoute(
      path: '/hotel/filters',
      builder: (_, __) => const StayFiltersScreen(),
    ),
    GoRoute(
      path: '/general/stay_filters',
      builder: (_, __) => const StayFiltersScreen(),
    ),
    GoRoute(
      path: '/hotel/results',
      builder: (_, state) => StaysResultsScreen(
        destination: state.uri.queryParameters['dest'] ?? 'Puri',
      ),
    ),
    GoRoute(
      path: '/hotel/detail/:hotelId',
      builder: (_, state) => HotelDetailScreen(
        hotelId: state.pathParameters['hotelId'] ?? 'hotel_kalinga_residency',
      ),
    ),
    GoRoute(
      path: '/hotel/hotel_detail_hotel_kalinga_residency',
      builder: (_, __) => const HotelDetailScreen(),
    ),
    GoRoute(
      path: '/hotel/room-select/:hotelId',
      builder: (_, state) => SelectRoomScreen(
        hotelId: state.pathParameters['hotelId'] ?? 'kalinga',
      ),
    ),
    GoRoute(
      path: '/hotel/book/:roomId',
      builder: (_, state) => ReviewBookScreen(
        roomId: state.pathParameters['roomId'] ?? 'kalinga-deluxe-breakfast',
      ),
    ),
    GoRoute(
      path: '/hotel/confirmed/:bookingId',
      builder: (_, state) => BookingConfirmedScreen(
        bookingId: state.pathParameters['bookingId'] ?? 'KR-24-10582',
      ),
    ),
    GoRoute(
      path: '/general/booking_confirmed',
      builder: (_, __) => const BookingConfirmedScreen(),
    ),
    GoRoute(
      path: '/hotel/trips/:tripId/cancel',
      builder: (_, state) => CancelBookingSheet(
        bookingId: state.pathParameters['tripId'] ?? 'KR-24-10582',
      ),
    ),
    // ── Batch 11: Trips & Activity ──────────────────────────────────────────
    GoRoute(path: '/trips', builder: (_, __) => const MyTripsScreen()),
    GoRoute(path: '/my-trips', builder: (_, __) => const MyTripsScreen()),
    GoRoute(
      path: '/trips/:tripId',
      builder: (_, state) => TripDetailsScreen(
        tripId: state.pathParameters['tripId'] ?? 'KR-24-10582',
      ),
    ),
    GoRoute(
      path: '/general/trip_details',
      builder: (_, __) => const TripDetailsScreen(),
    ),
    GoRoute(path: '/activity', builder: (_, __) => const ActivityFeedScreen()),
    GoRoute(path: '/activity/orders', builder: (_, __) => const ActivityOrdersScreen()),
    GoRoute(
      path: '/activity/history',
      builder: (_, __) => const ActivityFeedScreen(),
    ),
    // ── Batch 12: Profile & Account Settings ────────────────────────────────
    GoRoute(path: '/profile/hub', builder: (_, __) => const ProfileHubScreen()),
    GoRoute(
      path: '/profile/edit',
      builder: (_, __) => const EditProfileScreen(),
    ),
    GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
    GoRoute(
      path: '/settings/delete-account',
      builder: (_, __) => const DeleteAccountScreen(),
    ),
    // ── Batch 13: Support, Reviews, Feedback & Payment Screens ───────────────
    GoRoute(path: '/support', builder: (_, __) => const HelpSupportScreen()),
    GoRoute(
      path: '/support/contact',
      builder: (_, __) => const ContactSupportScreen(),
    ),
    GoRoute(
      path: '/reviews/visit/:id',
      builder: (_, state) =>
          RateYourVisitScreen(visitId: state.pathParameters['id']),
    ),
    GoRoute(
      path: '/reviews/rate-visit',
      builder: (_, __) => const RateYourVisitScreen(),
    ),
    GoRoute(
      path: '/reviews/stay/:id',
      builder: (_, state) =>
          RateYourStayScreen(bookingId: state.pathParameters['id']),
    ),
    GoRoute(
      path: '/reviews/rate-stay',
      builder: (_, __) => const RateYourStayScreen(),
    ),
    GoRoute(
      path: '/general/payment',
      builder: (_, __) => const PaymentScreen(),
    ),
    GoRoute(path: '/payment', builder: (_, __) => const PaymentScreen()),
    GoRoute(
      path: '/settings/privacy',
      builder: (_, __) => const PrivacySecurityScreen(),
    ),
    GoRoute(
      path: '/settings/privacy-security',
      builder: (_, __) => const PrivacySecurityScreen(),
    ),
  ],
);
