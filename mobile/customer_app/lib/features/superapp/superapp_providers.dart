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

/// App Role State Provider
final appRoleProvider = StateProvider<AppRole>((ref) => AppRole.customer);

/// Active Nav Mode Provider
final navModeProvider = StateProvider<NavMode>((ref) {
  final role = ref.watch(appRoleProvider);
  switch (role) {
    case AppRole.merchantPos:
      return NavMode.merchantPos;
    case AppRole.driverPartner:
      return NavMode.driverPartner;
    case AppRole.customer:
      return NavMode.superHome;
  }
});

/// Bottom Nav Bar active index per mode
final bottomNavIndexProvider = StateProvider<int>((ref) => 0);

/// Active Fulfillment Mode
final fulfillmentModeProvider = StateProvider<FulfillmentMode>((ref) => FulfillmentMode.delivery);

/// Active Bhubaneswar Location
final locationProvider = StateProvider<String>((ref) => 'Patia, Bhubaneswar');

/// Selected Language
final selectedLanguageProvider = StateProvider<String>((ref) => 'English');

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

final userBalanceProvider = StateProvider<UserBalanceState>((ref) {
  return const UserBalanceState(
    walletBalance: 450.00,
    activeToken: 'Token #14 | Table #04',
    loyaltyCoins: 1250,
  );
});

/// Flash deal live countdown timer provider (in seconds, starts at 14m 48s = 888s)
class FlashDealTimerNotifier extends StateNotifier<int> {
  Timer? _timer;

  FlashDealTimerNotifier() : super(888) {
    _startTimer();
  }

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

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

final flashDealTimerProvider = StateNotifierProvider<FlashDealTimerNotifier, int>((ref) {
  return FlashDealTimerNotifier();
});

/// Formatted mm : ss string from the live timer
final formattedFlashTimerProvider = Provider<String>((ref) {
  final totalSeconds = ref.watch(flashDealTimerProvider);
  final minutes = (totalSeconds ~/ 60).toString().padLeft(2, '0');
  final seconds = (totalSeconds % 60).toString().padLeft(2, '0');
  return '$minutes : $seconds';
});
