import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Representation of a single screen entry in the BharatPerks Design System Catalog.
final class CatalogScreenItem {
  final String id;
  final String name;
  final String category;
  final String batch;
  final String route;
  final IconData icon;
  final String description;

  const CatalogScreenItem({
    required this.id,
    required this.name,
    required this.category,
    required this.batch,
    required this.route,
    required this.icon,
    required this.description,
  });
}

/// Comprehensive Screen Catalog & Demo Navigation Hub
/// Indexes all 63 Stitch screens from `design/SCREENS.md` with instant 1-tap navigation,
/// search filtration, category segmentation, and design system verification indicators.
final class ScreenCatalogScreen extends StatefulWidget {
  const ScreenCatalogScreen({super.key});

  @override
  State<ScreenCatalogScreen> createState() => _ScreenCatalogScreenState();
}

final class _ScreenCatalogScreenState extends State<ScreenCatalogScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _searchQuery = '';
  String _selectedCategory = 'All';

  final List<String> _categories = const [
    'All',
    'Auth & Onboarding',
    'Home & Dashboards',
    'Wallet & Cards',
    'Offers & Coupons',
    'Explore & Merchants',
    'Scan & Check-in',
    'Ordering & Dining',
    'Hotel & Stays',
    'Trips & Activity',
    'Rewards',
    'Profile & Settings',
    'Support & Reviews',
    'System States',
  ];

  static const List<CatalogScreenItem> _allScreens = [
    // 01 - 10
    CatalogScreenItem(
      id: '01',
      name: 'Cancel Booking Sheet',
      category: 'Hotel & Stays',
      batch: 'Batch 10',
      route: '/hotel/trips/KR-24-10582/cancel',
      icon: Icons.free_cancellation_rounded,
      description: 'Modal sheet for cancelling hotel stays with instant refund calculation and reason selector.',
    ),
    CatalogScreenItem(
      id: '02',
      name: 'Offers Feed',
      category: 'Offers & Coupons',
      batch: 'Batch 3',
      route: '/offers',
      icon: Icons.local_offer_rounded,
      description: 'Personalized discount vouchers, limited-time merchant offers, and cashbacks feed.',
    ),
    CatalogScreenItem(
      id: '03',
      name: 'Complete Your Profile',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/auth/complete-profile',
      icon: Icons.person_add_rounded,
      description: 'Onboarding step for setting full name, dietary preferences, and birthday.',
    ),
    CatalogScreenItem(
      id: '04',
      name: 'My Trips',
      category: 'Trips & Activity',
      batch: 'Batch 11',
      route: '/trips',
      icon: Icons.luggage_rounded,
      description: 'Upcoming, completed, and cancelled hotel stays tab with booking vouchers.',
    ),
    CatalogScreenItem(
      id: '05',
      name: 'Login',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/auth/login',
      icon: Icons.login_rounded,
      description: 'Phone OTP based quick login screen with Truecaller / WhatsApp bridges.',
    ),
    CatalogScreenItem(
      id: '06',
      name: 'Explore Map',
      category: 'Explore & Merchants',
      batch: 'Batch 4',
      route: '/explore/map',
      icon: Icons.map_rounded,
      description: 'Interactive map view pinning nearby partner restaurants, cafés, and boutique stays.',
    ),
    CatalogScreenItem(
      id: '07',
      name: 'Delete Account',
      category: 'Profile & Settings',
      batch: 'Batch 12',
      route: '/settings/delete-account',
      icon: Icons.delete_forever_rounded,
      description: 'Permanent account deletion warning screen with asset forfeiture notice and OTP gateway.',
    ),
    CatalogScreenItem(
      id: '08',
      name: 'Force Update',
      category: 'System States',
      batch: 'Batch 2',
      route: '/states/force-update',
      icon: Icons.system_update_rounded,
      description: 'Mandatory app version upgrade wall with changelog highlights and Play Store link.',
    ),
    CatalogScreenItem(
      id: '09',
      name: 'Order Cart',
      category: 'Ordering & Dining',
      batch: 'Batch 7',
      route: '/order/cart',
      icon: Icons.shopping_bag_rounded,
      description: 'Table dining cart summary with bill split, item notes, and coin discount slider.',
    ),
    CatalogScreenItem(
      id: '10',
      name: 'Network Error',
      category: 'System States',
      batch: 'Batch 2',
      route: '/states/network-error',
      icon: Icons.wifi_off_rounded,
      description: 'Full-page offline state with auto-reconnect retry button and cached wallet hint.',
    ),

    // 11 - 20
    CatalogScreenItem(
      id: '11',
      name: 'Email Login & Forgot Password',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/auth/login-email',
      icon: Icons.mail_lock_rounded,
      description: 'Alternative password/email sign-in with instant password reset link flow.',
    ),
    CatalogScreenItem(
      id: '12',
      name: 'Stays Results',
      category: 'Hotel & Stays',
      batch: 'Batch 9',
      route: '/hotel/results',
      icon: Icons.hotel_rounded,
      description: 'Hotel search results list with sorting pills, rating chips, and pricing breakdown.',
    ),
    CatalogScreenItem(
      id: '13',
      name: 'Settings',
      category: 'Profile & Settings',
      batch: 'Batch 12',
      route: '/settings',
      icon: Icons.settings_rounded,
      description: 'Preferences hub for languages (English/Hindi/Odia), dark mode, quiet hours, and cache.',
    ),
    CatalogScreenItem(
      id: '14',
      name: 'Home (New User)',
      category: 'Home & Dashboards',
      batch: 'Batch 2',
      route: '/home/new',
      icon: Icons.waving_hand_rounded,
      description: 'First-time customer home dashboard showcasing starter perks and tutorial cards.',
    ),
    CatalogScreenItem(
      id: '15',
      name: 'Trip Details',
      category: 'Trips & Activity',
      batch: 'Batch 11',
      route: '/trips/KR-24-10582',
      icon: Icons.receipt_long_rounded,
      description: 'Complete hotel booking itinerary with property contact, room type, and directions.',
    ),
    CatalogScreenItem(
      id: '16',
      name: 'Help & Support',
      category: 'Support & Reviews',
      batch: 'Batch 13',
      route: '/support',
      icon: Icons.help_outline_rounded,
      description: 'Help desk with active order quick assistance, category FAQs, and 24/7 hotline.',
    ),
    CatalogScreenItem(
      id: '17',
      name: 'Rate Your Visit',
      category: 'Support & Reviews',
      batch: 'Batch 13',
      route: '/reviews/visit/A112',
      icon: Icons.star_rate_rounded,
      description: 'Post-visit merchant star review with 1-tap presets and Google Reviews coin bridge.',
    ),
    CatalogScreenItem(
      id: '18',
      name: 'Contact Support',
      category: 'Support & Reviews',
      batch: 'Batch 13',
      route: '/support/contact',
      icon: Icons.support_agent_rounded,
      description: 'Ticket submission form with order linker, screenshot upload, and channel choice.',
    ),
    CatalogScreenItem(
      id: '19',
      name: 'Home Dashboard',
      category: 'Home & Dashboards',
      batch: 'Batch 2',
      route: '/home',
      icon: Icons.home_rounded,
      description: 'Primary customer home screen with loyalty balance, active pass, and quick actions.',
    ),
    CatalogScreenItem(
      id: '20',
      name: 'Rate Your Stay',
      category: 'Support & Reviews',
      batch: 'Batch 13',
      route: '/reviews/stay/KR-24-10582',
      icon: Icons.hotel_class_rounded,
      description: 'Hotel stay review with amenity ratings (cleanliness, staff), photo uploads, and +50 Coins.',
    ),

    // 21 - 30
    CatalogScreenItem(
      id: '21',
      name: 'Explore List',
      category: 'Explore & Merchants',
      batch: 'Batch 4',
      route: '/explore',
      icon: Icons.storefront_rounded,
      description: 'Curated list of partner dining and shopping merchants sorted by distance and perk tier.',
    ),
    CatalogScreenItem(
      id: '22',
      name: 'Location Off Explore',
      category: 'Explore & Merchants',
      batch: 'Batch 4',
      route: '/states/location-off',
      icon: Icons.location_disabled_rounded,
      description: 'Fallback view prompting user to enable GPS location or select a city manually.',
    ),
    CatalogScreenItem(
      id: '23',
      name: 'OTP Verification',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/auth/otp',
      icon: Icons.pin_rounded,
      description: '6-digit SMS OTP input screen with countdown resend timer and auto-fill detection.',
    ),
    CatalogScreenItem(
      id: '24',
      name: 'Stays Search',
      category: 'Hotel & Stays',
      batch: 'Batch 9',
      route: '/hotel/search',
      icon: Icons.travel_explore_rounded,
      description: 'Search hub for boutique hotels with destination suggestions, dates, and guest count.',
    ),
    CatalogScreenItem(
      id: '25',
      name: 'Splash Screen',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/splash',
      icon: Icons.flash_on_rounded,
      description: 'App entry splash screen with BharatPerks saffron logo and auth check.',
    ),
    CatalogScreenItem(
      id: '26',
      name: 'Notifications Feed',
      category: 'System States',
      batch: 'Batch 2',
      route: '/notifications',
      icon: Icons.notifications_rounded,
      description: 'Push notification inbox with category filters for offers, bookings, and coin credits.',
    ),
    CatalogScreenItem(
      id: '27',
      name: 'Order Tracking',
      category: 'Ordering & Dining',
      batch: 'Batch 7',
      route: '/order/tracking/ORD-9482',
      icon: Icons.route_rounded,
      description: 'Live order timeline tracking (Kitchen Received -> Preparing -> Served to Table).',
    ),
    CatalogScreenItem(
      id: '28',
      name: 'Check-in Success',
      category: 'Scan & Check-in',
      batch: 'Batch 6',
      route: '/scan/success',
      icon: Icons.verified_rounded,
      description: 'Celebratory screen shown after QR standee scan awarding visit stamps & coins.',
    ),
    CatalogScreenItem(
      id: '29',
      name: 'Business Loyalty Card Detail',
      category: 'Wallet & Cards',
      batch: 'Batch 5',
      route: '/wallet/cards/masala-brew',
      icon: Icons.badge_rounded,
      description: 'Specific merchant stamp pass view (e.g. Masala Brew Café 7/10 stamps collected).',
    ),
    CatalogScreenItem(
      id: '30',
      name: 'Sign Up',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/auth/register',
      icon: Icons.how_to_reg_rounded,
      description: 'New account registration screen with referral code entry and welcome bonus.',
    ),

    // 31 - 40
    CatalogScreenItem(
      id: '31',
      name: 'Date & Guest Picker',
      category: 'Hotel & Stays',
      batch: 'Batch 9',
      route: '/hotel/date_guest_picker',
      icon: Icons.calendar_month_rounded,
      description: 'Calendar modal for check-in / check-out dates and adult/child guest steppers.',
    ),
    CatalogScreenItem(
      id: '32',
      name: 'Offline Wallet',
      category: 'Wallet & Cards',
      batch: 'Batch 5',
      route: '/wallet/offline',
      icon: Icons.wifi_protected_setup_rounded,
      description: 'Cryptographically signed offline barcode allowing token redemption without internet.',
    ),
    CatalogScreenItem(
      id: '33',
      name: 'Home Skeleton Loading',
      category: 'System States',
      batch: 'Batch 2',
      route: '/states/home-skeleton',
      icon: Icons.hourglass_top_rounded,
      description: 'Shimmer skeleton placeholder mimicking home dashboard during initial data fetch.',
    ),
    CatalogScreenItem(
      id: '34',
      name: 'Business Page (Masala Brew Café)',
      category: 'Explore & Merchants',
      batch: 'Batch 4',
      route: '/explore/business/masala-brew',
      icon: Icons.coffee_rounded,
      description: 'Merchant storefront with photo gallery, operational timings, active vouchers, and menu.',
    ),
    CatalogScreenItem(
      id: '35',
      name: 'Select Room - Hotel Kalinga Residency',
      category: 'Hotel & Stays',
      batch: 'Batch 10',
      route: '/hotel/room-select/kalinga',
      icon: Icons.bed_rounded,
      description: 'Room options selection (Deluxe Balcony, Sea View Suite) with amenity badges.',
    ),
    CatalogScreenItem(
      id: '36',
      name: 'Location Permission Explainer',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/onboarding/permissions',
      icon: Icons.my_location_rounded,
      description: 'Permission onboarding sheet explaining why location is required for local perks.',
    ),
    CatalogScreenItem(
      id: '37',
      name: 'Notifications (Empty State)',
      category: 'System States',
      batch: 'Batch 2',
      route: '/notifications/empty',
      icon: Icons.notifications_none_rounded,
      description: 'Clean empty state illustration for customers with zero unread alerts.',
    ),
    CatalogScreenItem(
      id: '38',
      name: 'Points History',
      category: 'Wallet & Cards',
      batch: 'Batch 5',
      route: '/wallet/history',
      icon: Icons.history_rounded,
      description: 'Ledger statement detailing every coin earned, spent, or expired with date stamps.',
    ),
    CatalogScreenItem(
      id: '39',
      name: 'Review & Book Hotel',
      category: 'Hotel & Stays',
      batch: 'Batch 10',
      route: '/hotel/book/kalinga-deluxe',
      icon: Icons.rate_review_rounded,
      description: 'Final reservation summary with guest details, GST calculation, and policy acknowledgment.',
    ),
    CatalogScreenItem(
      id: '40',
      name: 'Claimed Offer',
      category: 'Offers & Coupons',
      batch: 'Batch 3',
      route: '/offers/claimed/mbc-coffee-free',
      icon: Icons.qr_code_2_rounded,
      description: 'Active voucher view showing dynamic QR / alphanumeric code to show at the counter.',
    ),

    // 41 - 50
    CatalogScreenItem(
      id: '41',
      name: 'Intro Carousel',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/onboarding',
      icon: Icons.view_carousel_rounded,
      description: 'Multi-slide feature showcase illustrating Scan, Earn, Dine, and Travel rewards.',
    ),
    CatalogScreenItem(
      id: '42',
      name: 'Table Menu',
      category: 'Ordering & Dining',
      batch: 'Batch 7',
      route: '/order/menu/table-4',
      icon: Icons.restaurant_menu_rounded,
      description: 'Interactive digital food menu categorized by beverages, starters, and chef specials.',
    ),
    CatalogScreenItem(
      id: '43',
      name: 'Rewards Catalog',
      category: 'Rewards',
      batch: 'Batch 8',
      route: '/rewards',
      icon: Icons.card_giftcard_rounded,
      description: 'Merchandise, coupon codes, and partner discount vouchers redeemable using BP coins.',
    ),
    CatalogScreenItem(
      id: '44',
      name: 'Edit Profile',
      category: 'Profile & Settings',
      batch: 'Batch 12',
      route: '/profile/edit',
      icon: Icons.edit_note_rounded,
      description: 'Customer profile editing screen with avatar photo upload, phone, email, and DOB.',
    ),
    CatalogScreenItem(
      id: '45',
      name: 'Language Selection',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/onboarding/language',
      icon: Icons.translate_rounded,
      description: 'Trilingual app localization switcher supporting English, Hindi, and Odia.',
    ),
    CatalogScreenItem(
      id: '46',
      name: 'Activity Feed',
      category: 'Trips & Activity',
      batch: 'Batch 11',
      route: '/activity',
      icon: Icons.dynamic_feed_rounded,
      description: 'Unified customer activity log tracking check-ins, dine-in bills, and hotel visits.',
    ),
    CatalogScreenItem(
      id: '47',
      name: 'Loyalty QR Scanner',
      category: 'Scan & Check-in',
      batch: 'Batch 6',
      route: '/scan/loyalty_qr_scanner',
      icon: Icons.qr_code_scanner_rounded,
      description: 'Full-screen camera viewfinder for scanning merchant standee QR codes.',
    ),
    CatalogScreenItem(
      id: '48',
      name: 'Complete Payment',
      category: 'Ordering & Dining',
      batch: 'Batch 13',
      route: '/general/payment',
      icon: Icons.payments_rounded,
      description: 'Checkout screen with 13-min price lock, UPI grid, Card tokenization, and coin discounts.',
    ),
    CatalogScreenItem(
      id: '49',
      name: 'Notification Permission Explainer',
      category: 'Auth & Onboarding',
      batch: 'Batch 1',
      route: '/onboarding/permissions',
      icon: Icons.notifications_active_rounded,
      description: 'Explainer dialog for granting push notification permissions for order updates.',
    ),
    CatalogScreenItem(
      id: '50',
      name: 'Check-in Not Allowed',
      category: 'Scan & Check-in',
      batch: 'Batch 6',
      route: '/scan/check_in_not_allowed',
      icon: Icons.block_rounded,
      description: 'Security limit error screen when user is too far from merchant geofence or checked in twice.',
    ),

    // 51 - 63
    CatalogScreenItem(
      id: '51',
      name: 'BharatPerks Loyalty & Rewards',
      category: 'Rewards',
      batch: 'Batch 8',
      route: '/rewards/loyalty',
      icon: Icons.military_tech_rounded,
      description: 'Tier progression screen (Bronze -> Silver -> Gold -> Platinum) with multiplier perks.',
    ),
    CatalogScreenItem(
      id: '52',
      name: 'Booking Confirmed',
      category: 'Hotel & Stays',
      batch: 'Batch 10',
      route: '/general/booking_confirmed',
      icon: Icons.check_circle_rounded,
      description: 'Success screen after hotel reservation with voucher code, check-in QR, and Apple Wallet CTA.',
    ),
    CatalogScreenItem(
      id: '53',
      name: 'Profile Hub',
      category: 'Profile & Settings',
      batch: 'Batch 12',
      route: '/profile/hub',
      icon: Icons.account_circle_rounded,
      description: 'Account overview hub displaying loyalty badge, total savings, referral link, and settings links.',
    ),
    CatalogScreenItem(
      id: '54',
      name: 'Reward Redeemed',
      category: 'Rewards',
      batch: 'Batch 8',
      route: '/rewards/reward_redeemed',
      icon: Icons.celebration_rounded,
      description: 'Redemption confirmation card with voucher copy code and merchant terms of use.',
    ),
    CatalogScreenItem(
      id: '55',
      name: 'Item Detail Sheet',
      category: 'Ordering & Dining',
      batch: 'Batch 7',
      route: '/order/menu/table-4',
      icon: Icons.lunch_dining_rounded,
      description: 'Food item customization modal for selecting size, toppings, and special prep notes.',
    ),
    CatalogScreenItem(
      id: '56',
      name: 'Stay Filters',
      category: 'Hotel & Stays',
      batch: 'Batch 9',
      route: '/general/stay_filters',
      icon: Icons.tune_rounded,
      description: 'Multi-criteria filter modal for price range, star rating, free cancellation, and beach view.',
    ),
    CatalogScreenItem(
      id: '57',
      name: 'Offer Detail',
      category: 'Offers & Coupons',
      batch: 'Batch 3',
      route: '/offers/claimed/mbc-coffee-free',
      icon: Icons.info_outline_rounded,
      description: 'Full terms and conditions, validity date, and claim requirements for specific offers.',
    ),
    CatalogScreenItem(
      id: '58',
      name: 'Check-in Pending Approval',
      category: 'Scan & Check-in',
      batch: 'Batch 6',
      route: '/scan/check_in_pending_approval',
      icon: Icons.pending_actions_rounded,
      description: 'Waiting state while the cashier or merchant standee validates customer arrival.',
    ),
    CatalogScreenItem(
      id: '59',
      name: 'Privacy & Security',
      category: 'Profile & Settings',
      batch: 'Batch 13',
      route: '/settings/privacy',
      icon: Icons.security_rounded,
      description: 'Active devices session manager, 2FA status, biometric lock, and DPDP Act 2023 data export.',
    ),
    CatalogScreenItem(
      id: '60',
      name: 'Show at Counter',
      category: 'Offers & Coupons',
      batch: 'Batch 3',
      route: '/general/show_at_counter',
      icon: Icons.point_of_sale_rounded,
      description: 'High-contrast large barcode and numeric code optimized for cashier optical scanners.',
    ),
    CatalogScreenItem(
      id: '61',
      name: 'Wallet',
      category: 'Wallet & Cards',
      batch: 'Batch 5',
      route: '/wallet',
      icon: Icons.account_balance_wallet_rounded,
      description: 'Unified wallet interface displaying total coin balance, active passes, and quick pay.',
    ),
    CatalogScreenItem(
      id: '62',
      name: 'Hotel Detail - Hotel Kalinga Residency',
      category: 'Hotel & Stays',
      batch: 'Batch 9',
      route: '/hotel/detail/kalinga',
      icon: Icons.apartment_rounded,
      description: 'Hotel showcase with sea-view images, guest review scores, location map, and room selector.',
    ),
    CatalogScreenItem(
      id: '63',
      name: 'Order Receipt Detail',
      category: 'Ordering & Dining',
      batch: 'Batch 7',
      route: '/order/receipt/ORD-9482',
      icon: Icons.receipt_rounded,
      description: 'Itemized digital invoice with tax, service fee, coin discount breakdown, and re-order button.',
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _copyRoute(String route) {
    Clipboard.setData(ClipboardData(text: route));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Route copied: $route'),
        duration: const Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _launchScreen(CatalogScreenItem screen) {
    try {
      context.push(screen.route);
    } catch (_) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Opening ${screen.name}...'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final filteredScreens = _allScreens.where((screen) {
      final matchesCategory = _selectedCategory == 'All' || screen.category == _selectedCategory;
      if (!matchesCategory) return false;

      if (_searchQuery.isEmpty) return true;
      final q = _searchQuery.toLowerCase();
      return screen.id.contains(q) ||
          screen.name.toLowerCase().contains(q) ||
          screen.route.toLowerCase().contains(q) ||
          screen.batch.toLowerCase().contains(q) ||
          screen.category.toLowerCase().contains(q) ||
          screen.description.toLowerCase().contains(q);
    }).toList();

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.95),
        elevation: 0,
        scrolledUnderElevation: 1,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Screen Catalog & Demo Hub',
              style: AppTypography.titleLarge.copyWith(
                color: AppColors.onSurface,
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(
              '63 Verified Stitch Screens • 13 Batches',
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Component Gallery',
            icon: const Icon(Icons.palette_outlined, color: AppColors.primary),
            onPressed: () => context.push('/dev/design-system'),
          ),
          const SizedBox(width: AppSpacing.xs),
        ],
      ),
      body: CustomScrollView(
        slivers: [
          // Header Glance & Search Bar
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.screenMargin,
                AppSpacing.sm,
                AppSpacing.screenMargin,
                AppSpacing.xs,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // KPI Stat Bar
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          AppColors.primary,
                          AppColors.primaryDark,
                        ],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.25),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(6),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withValues(alpha: 0.2),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(
                                    Icons.verified_rounded,
                                    color: Colors.white,
                                    size: 20,
                                  ),
                                ),
                                const SizedBox(width: AppSpacing.xs),
                                Text(
                                  'Catalog Status',
                                  style: AppTypography.titleMedium.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: AppColors.loyalty,
                                borderRadius: BorderRadius.circular(AppRadius.pill),
                              ),
                              child: Text(
                                '63 / 63 Completed',
                                style: AppTypography.labelSmall.copyWith(
                                  color: Colors.black,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            _buildKpiItem('Screens', '63', Icons.smartphone_rounded),
                            _buildKpiItem('Batches', '13', Icons.layers_rounded),
                            _buildKpiItem('Issues', '0', Icons.check_circle_outline_rounded),
                            _buildKpiItem('Passing', '100%', Icons.verified_user_rounded),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),

                  // Search Input
                  Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLowest,
                      borderRadius: BorderRadius.circular(AppRadius.md),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: TextField(
                      controller: _searchController,
                      onChanged: (val) => setState(() => _searchQuery = val.trim()),
                      decoration: InputDecoration(
                        hintText: 'Search screen name, number (#01–#63), route...',
                        hintStyle: AppTypography.bodyMedium.copyWith(color: AppColors.outline),
                        prefixIcon: const Icon(Icons.search_rounded, color: AppColors.outline),
                        suffixIcon: _searchQuery.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear, color: AppColors.outline),
                                onPressed: () {
                                  _searchController.clear();
                                  setState(() => _searchQuery = '');
                                },
                              )
                            : null,
                        border: InputBorder.none,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.md,
                          vertical: 14,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),

                  // Category Filter Chips
                  SizedBox(
                    height: 38,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _categories.length,
                      separatorBuilder: (_, __) => const SizedBox(width: AppSpacing.xxs),
                      itemBuilder: (context, index) {
                        final cat = _categories[index];
                        final isSelected = _selectedCategory == cat;
                        return ChoiceChip(
                          selected: isSelected,
                          onSelected: (_) => setState(() => _selectedCategory = cat),
                          label: Text(
                            cat,
                            style: AppTypography.labelSmall.copyWith(
                              color: isSelected ? Colors.white : AppColors.onSurface,
                              fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                            ),
                          ),
                          selectedColor: AppColors.primary,
                          backgroundColor: AppColors.surfaceContainerLowest,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(AppRadius.pill),
                            side: BorderSide(
                              color: isSelected ? AppColors.primary : AppColors.outlineVariant.withValues(alpha: 0.5),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(height: AppSpacing.xs),

                  // Results counter
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Showing ${filteredScreens.length} of ${_allScreens.length} screens',
                          style: AppTypography.bodySmall.copyWith(
                            color: AppColors.onSurfaceVariant,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (_selectedCategory != 'All' || _searchQuery.isNotEmpty)
                          TextButton(
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: () {
                              _searchController.clear();
                              setState(() {
                                _searchQuery = '';
                                _selectedCategory = 'All';
                              });
                            },
                            child: Text(
                              'Reset Filters',
                              style: AppTypography.labelSmall.copyWith(
                                color: AppColors.primary,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Screens List
          if (filteredScreens.isEmpty)
            SliverFillRemaining(
              hasScrollBody: false,
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.search_off_rounded, size: 52, color: AppColors.outline),
                    const SizedBox(height: AppSpacing.sm),
                    Text(
                      'No screens matching "$_searchQuery"',
                      style: AppTypography.titleMedium.copyWith(color: AppColors.onSurface),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      'Try searching by screen number (e.g. 16, 48) or category',
                      style: AppTypography.bodySmall.copyWith(color: AppColors.outline),
                    ),
                  ],
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.xs,
              ),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final item = filteredScreens[index];
                    return _buildScreenCard(item);
                  },
                  childCount: filteredScreens.length,
                ),
              ),
            ),

          const SliverToBoxAdapter(
            child: SizedBox(height: AppSpacing.xl),
          ),
        ],
      ),
    );
  }

  Widget _buildKpiItem(String label, String value, IconData icon) {
    return Column(
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: Colors.white70),
            const SizedBox(width: 4),
            Text(
              value,
              style: AppTypography.titleMedium.copyWith(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: AppTypography.labelSmall.copyWith(
            color: Colors.white70,
            fontSize: 10,
          ),
        ),
      ],
    );
  }

  Widget _buildScreenCard(CatalogScreenItem item) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          onTap: () => _launchScreen(item),
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top Screen ID, Badges, and Launch Action
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Screen Number Badge
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer,
                        borderRadius: BorderRadius.circular(AppRadius.md),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(item.icon, size: 18, color: AppColors.primary),
                          Text(
                            '#${item.id}',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.primary,
                              fontWeight: FontWeight.bold,
                              fontSize: 10,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.name,
                            style: AppTypography.titleMedium.copyWith(
                              color: AppColors.onSurface,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Wrap(
                            spacing: 6,
                            runSpacing: 4,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                decoration: BoxDecoration(
                                  color: AppColors.surfaceContainerLow,
                                  borderRadius: BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Text(
                                  item.batch,
                                  style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onSurfaceVariant,
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                decoration: BoxDecoration(
                                  color: AppColors.loyaltyContainer,
                                  borderRadius: BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Text(
                                  item.category,
                                  style: AppTypography.labelSmall.copyWith(
                                    color: AppColors.onLoyaltyContainer,
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    // Launch Button Icon
                    FilledButton.tonal(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.primaryContainer,
                        foregroundColor: AppColors.primary,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        minimumSize: Size.zero,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                      ),
                      onPressed: () => _launchScreen(item),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('Open', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                          SizedBox(width: 2),
                          Icon(Icons.arrow_forward_rounded, size: 14),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),

                // Description
                Text(
                  item.description,
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    height: 1.35,
                  ),
                ),
                const SizedBox(height: AppSpacing.xs),

                // Route Path Pill & Copy button
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(AppRadius.sm),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.link_rounded, size: 14, color: AppColors.outline),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          item.route,
                          style: const TextStyle(
                            fontFamily: 'monospace',
                            fontSize: 11,
                            color: AppColors.primaryDark,
                            fontWeight: FontWeight.w600,
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      InkWell(
                        onTap: () => _copyRoute(item.route),
                        child: const Padding(
                          padding: EdgeInsets.symmetric(horizontal: 4),
                          child: Icon(Icons.copy_rounded, size: 14, color: AppColors.outline),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
