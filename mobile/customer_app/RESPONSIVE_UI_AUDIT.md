# HeyLane Android responsive UI audit

## Findings and implementation

| Area | Root cause | Change |
| --- | --- | --- |
| Application window and tabs | The floating bar was painted over nested routes, each of which estimated its own bottom clearance. The bar also used one height for all text sizes. | The shell reserves the actual bar height and safe inset. It keeps its nested navigators and scroll state, and gives the keyboard the space when it opens. Navigation labels can wrap, the bar has a tablet width limit, and the unread badge stays compact. |
| Android system bars | Some routes and sheets relied on assumptions about device insets or window height. | Android starts in edge-to-edge mode. The app handles horizontal cutouts at the root and leaves vertical insets to the screen, shell, or modal that owns them. System icons follow the active theme. |
| Home | Category tiles paired a fixed height with scaled text. Wide windows made feed content expand without a useful limit. | Categories size to their labels and use the columns that fit. Home caps the feed width, keeps Search and Scan pinned, and retains the activity, nearby, and Lane Rewards sections. |
| Authentication and onboarding | Fixed-height primary actions and non-scrolling columns could clip text or hide controls in short windows. The OTP fields required 288 dp before any margins. | Shared scrollable form layout, wrapping actions, and OTP fields that reflow into additional rows when necessary. Existing auth handlers and validation remain in use. |
| Business listings and products | Card artwork used screen width even inside narrower parents. Grocery grid cells used a fixed column count and an aspect ratio for text-heavy cards. | Business photos size from their card constraints. Product columns respond to the available width and reserve vertical space for scaled text. Images retain their existing fit and cache behavior. |
| Lane Maps | Overlay offsets used full screen height and could produce an invalid range in a short map viewport. | Positions use the actual map viewport. Short windows arrange controls horizontally. |
| Chat and Lane Vibes | The feed could grow very wide. Chat used the same tall header when the keyboard or landscape reduced the available height. | Both feeds have a width limit. Chat has a compact header that still exposes search, notifications, and profile. |
| Booking, ordering, profile, and other overlays | Full-height modal routes did not consistently protect the top and sides. Several pages duplicated the tab clearance. | Sheets use the platform safe area. Shared sheet and dialog widths are bounded. Shared form sheets account for the keyboard, and tab routes use the shell clearance. |

The audit followed the entry point, nested navigation routes, feature screens, and shared controls. The app-wide window and theme changes also apply to notifications, booking history, saved places, search, passes, offers and rewards, and QR entry points. Dedicated device verification for each route and every populated API state is still outstanding. No backend, database, payment, authentication, or permission changes were made for this work.

## Shared layout

`lib/core/layout/responsive_layout.dart` provides content width limits, parent-constraint grid counts, adaptive margins, keyboard and navigation insets, and reusable scrollable forms. `HeyLaneTheme` continues to pass through the Android text scaling curve. Shared buttons use minimum dimensions so labels can grow vertically.

## Modified files

Paths are relative to `mobile/customer_app`.

| Area | Files |
| --- | --- |
| Layout and app shell | `lib/core/layout/responsive_layout.dart`, `lib/main_heylane.dart`, `lib/shell/heylane_app_shell.dart`, `lib/theme/heylane_theme.dart`, `lib/widgets/heylane_floating_tab_bar.dart` |
| Shared controls | `lib/widgets/heylane_button.dart`, `lib/widgets/heylane_input.dart`, `lib/widgets/heylane_sheet.dart`, `lib/core/widgets/app_bottom_sheet.dart` |
| Home and location | `lib/screens/home_screen.dart`, `lib/core/location/user_location_provider.dart` |
| Auth and onboarding | `lib/screens/auth/auth_screen.dart`, `lib/screens/auth/contacts_permission_screen.dart`, `lib/screens/auth/verify_code_screen.dart`, `lib/screens/onboarding/onboarding_screen.dart`, `lib/screens/onboarding/welcome_screen.dart` |
| Business, hotel, and checkout | `lib/screens/category/directory_business_card.dart`, `lib/screens/place/grocery_products_screen.dart`, `lib/screens/place/cafe_place_front_view.dart`, `lib/screens/place/salon_services_screen.dart`, `lib/screens/place_page_screen.dart`, `lib/features/hotel/presentation/hotel_booking_suite.dart`, `lib/features/ordering/presentation/dining_addition_checkout.dart`, `lib/features/ordering/presentation/menu_motion_browser.dart`, `lib/features/ordering/presentation/table_menu_ordering_screen.dart` |
| Other screens | `lib/screens/lane_maps_screen.dart`, `lib/screens/chat_list_screen.dart`, `lib/screens/chat_thread_screen.dart`, `lib/screens/vibes_screen.dart`, `lib/screens/profile_screen.dart`, `lib/screens/passes_screen.dart`, `lib/screens/search/search_screen.dart`, `lib/screens/rides_screen.dart` |
| Tests | `test/widgets/responsive_layout_test.dart`, `test/floating_tab_bar_scroll_animation_test.dart`, `test/screens/home_restaurant_test.dart`, `test/core/location/user_location_provider_test.dart` |

## Verification

- Navigation viewport tests cover 320 × 568, 360 × 640, 360 × 800, 375 × 812, 390 × 844, 393 × 873, 412 × 915, 430 × 932, 600 × 960, 800 × 1280, 840 × 900, 960 × 600, and a 300 × 480 split-window size. These tests use 2× system text, 2× device pixel ratio, and simulated system insets.
- Home tests exercise 320 × 568, 800 × 1280, and 740 × 370 at 2× text. The keyboard test exercises a long action label in a 320 × 568 window with a simulated keyboard.
- The final targeted run passed all 33 tests, covering navigation, Home, keyboard layout, Chat, Vibes history, the city label, and the street-map fallback.
- Flutter analysis completed with zero errors and zero warnings. It reported 15 informational brace-style lints.
- The Android debug APK built successfully. It was installed in place on an Android 14 phone (model I2202) while retaining the app data.
- On the phone, Home rendered with all four navigation destinations, Chat opened and accepted focus with the Android keyboard visible, and Lane Maps displayed street tiles and nearby places. The Home location label displayed Bhubaneswar once.
- Home screenshots from the same phone show how the tab bar now sits below the scrollable content. [Before](.dart_tool/responsive-before.png) · [After](.dart_tool/responsive-after.png)
- The full widget suite completed with 281 passes and 21 failures. The remaining failures include banner autoplay, café listing fixtures, privacy consent, and the older map viewport and filter tests. Full-suite verification remains open.
- Physical tablet, foldable, three-button navigation, and low-end frame-rate benchmarking remain unverified. The app’s booking, payment, and notification workflows were not exercised end to end on the phone.

## Platform references

- [Flutter Android edge-to-edge behavior](https://docs.flutter.dev/release/breaking-changes/default-systemuimode-edge-to-edge)
- [Flutter SafeArea and MediaQuery](https://docs.flutter.dev/ui/adaptive-responsive/safearea-mediaquery)
- [Flutter modal sheet safe-area behavior](https://api.flutter.dev/flutter/material/showModalBottomSheet.html)
