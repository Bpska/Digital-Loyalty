import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Available Role Modes in the Unified Super App
enum AppRole {
  customer('Customer Mode', '🛍️ Consumer Services'),
  merchantPos('Merchant POS Mode', '🧾 Fast POS & Live KOT'),
  driverPartner('Driver Partner Mode', '🟢 Duty & Active Trip');

  final String label;
  final String subtitle;
  const AppRole(this.label, this.subtitle);
}

/// Navigation bar modes based on active screen/role
enum NavMode {
  superHome,
  foodDineIn,
  hotelsClinics,
  merchantPos,
  driverPartner,
}

/// Fulfillment mode toggle for food/orders
enum FulfillmentMode {
  delivery('🛵 Delivery', 'Delivery to your doorstep'),
  scanTableQr('🍽️ Scan Table QR', 'Order from your table instantly'),
  dineOut('🏷️ Dine-Out', 'Up to 50% Off dine-in deals');

  final String label;
  final String tag;
  const FulfillmentMode(this.label, this.tag);
}

/// App Role State Notifier
class AppRoleNotifier extends Notifier<AppRole> {
  @override
  AppRole build() => AppRole.customer;

  @override
  set state(AppRole val) => super.state = val;
}

final appRoleProvider = NotifierProvider<AppRoleNotifier, AppRole>(AppRoleNotifier.new);

/// Active Nav Mode Notifier
class NavModeNotifier extends Notifier<NavMode> {
  @override
  NavMode build() {
    final role = ref.watch(appRoleProvider);
    switch (role) {
      case AppRole.merchantPos:
        return NavMode.merchantPos;
      case AppRole.driverPartner:
        return NavMode.driverPartner;
      case AppRole.customer:
        return NavMode.superHome;
    }
  }

  @override
  set state(NavMode val) => super.state = val;
}

final navModeProvider = NotifierProvider<NavModeNotifier, NavMode>(NavModeNotifier.new);

/// Bottom Nav Bar active index per mode
class BottomNavIndexNotifier extends Notifier<int> {
  @override
  int build() => 0;

  @override
  set state(int val) => super.state = val;
}

final bottomNavIndexProvider =
    NotifierProvider<BottomNavIndexNotifier, int>(BottomNavIndexNotifier.new);

/// Active Fulfillment Mode
class FulfillmentModeNotifier extends Notifier<FulfillmentMode> {
  @override
  FulfillmentMode build() => FulfillmentMode.delivery;

  @override
  set state(FulfillmentMode val) => super.state = val;
}

final fulfillmentModeProvider =
    NotifierProvider<FulfillmentModeNotifier, FulfillmentMode>(FulfillmentModeNotifier.new);

/// Active Location
class LocationNotifier extends Notifier<String> {
  @override
  String build() => 'Patia, Bhubaneswar';

  @override
  set state(String val) => super.state = val;
}

final locationProvider = NotifierProvider<LocationNotifier, String>(LocationNotifier.new);

/// Selected Language
class SelectedLanguageNotifier extends Notifier<String> {
  @override
  String build() => 'English';

  @override
  set state(String val) => super.state = val;
}

final selectedLanguageProvider =
    NotifierProvider<SelectedLanguageNotifier, String>(SelectedLanguageNotifier.new);

/// Live Balances State
class UserBalanceState {
  final double walletBalance;
  final String activeToken;
  final int loyaltyCoins;

  const UserBalanceState({
    required this.walletBalance,
    required this.activeToken,
    required this.loyaltyCoins,
  });

  UserBalanceState copyWith({
    double? walletBalance,
    String? activeToken,
    int? loyaltyCoins,
  }) {
    return UserBalanceState(
      walletBalance: walletBalance ?? this.walletBalance,
      activeToken: activeToken ?? this.activeToken,
      loyaltyCoins: loyaltyCoins ?? this.loyaltyCoins,
    );
  }
}

class UserBalanceNotifier extends Notifier<UserBalanceState> {
  @override
  UserBalanceState build() {
    return const UserBalanceState(
      walletBalance: 450.00,
      activeToken: 'Token #14 | Table #04',
      loyaltyCoins: 1250,
    );
  }

  @override
  set state(UserBalanceState val) => super.state = val;

  void updateBalance({double? walletBalance, String? activeToken, int? loyaltyCoins}) {
    state = state.copyWith(
      walletBalance: walletBalance,
      activeToken: activeToken,
      loyaltyCoins: loyaltyCoins,
    );
  }
}

final userBalanceProvider =
    NotifierProvider<UserBalanceNotifier, UserBalanceState>(UserBalanceNotifier.new);

/// Flash deal live countdown timer notifier (in seconds, starts at 14m 48s = 888s)
class FlashDealTimerNotifier extends Notifier<int> {
  Timer? _timer;

  @override
  int build() {
    ref.onDispose(() {
      _timer?.cancel();
    });
    _startTimer();
    return 888;
  }

  @override
  set state(int val) => super.state = val;

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (state > 0) {
        state = state - 1;
      } else {
        state = 900; // Reset to 15 mins for continuous demo
      }
    });
  }
}

final flashDealTimerProvider =
    NotifierProvider<FlashDealTimerNotifier, int>(FlashDealTimerNotifier.new);

/// Formatted mm : ss string from the live timer
final formattedFlashTimerProvider = Provider<String>((ref) {
  final totalSeconds = ref.watch(flashDealTimerProvider);
  final minutes = (totalSeconds ~/ 60).toString().padLeft(2, '0');
  final seconds = (totalSeconds % 60).toString().padLeft(2, '0');
  return '$minutes : $seconds';
});
