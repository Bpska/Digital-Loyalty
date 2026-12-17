import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/core/widgets/app_bottom_nav.dart';
import 'package:scanloyal_customer/core/widgets/business_card.dart';
import 'package:scanloyal_customer/core/widgets/empty_state.dart';
import 'package:scanloyal_customer/core/widgets/error_state.dart';
import 'package:scanloyal_customer/core/widgets/money_text.dart';
import 'package:scanloyal_customer/core/widgets/price_breakdown.dart';
import 'package:scanloyal_customer/core/widgets/reward_card.dart';
import 'package:scanloyal_customer/core/widgets/stamp_grid.dart';

void main() {
  group('Shared Widgets Tests (Light & Dark Themes)', () {
    testWidgets('MoneyText renders Indian formatting properly', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: const Scaffold(
            body: MoneyText(amount: 14850.50),
          ),
        ),
      );

      expect(find.text('₹14,850.50'), findsOneWidget);
    });

    testWidgets('StampGrid renders correct stamps count', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: const Scaffold(
            body: StampGrid(
              totalStamps: 8,
              earnedStamps: 5,
            ),
          ),
        ),
      );

      expect(find.text('Stamp Card (5 / 8)'), findsOneWidget);
      expect(find.text('3 to unlock'), findsOneWidget);
    });

    testWidgets('BusinessCard renders title, rating, and offer', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: Scaffold(
            body: BusinessCard(
              name: 'Masala Brew Café',
              category: 'Artisanal Coffee',
              distance: '0.4 km away',
              rating: 4.8,
              activeOffer: 'FLAT 20% OFF',
              onTap: () {},
            ),
          ),
        ),
      );

      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('FLAT 20% OFF'), findsOneWidget);
      expect(find.text('4.8'), findsOneWidget);
    });

    testWidgets('RewardCard shows unlock progress', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: Scaffold(
            body: RewardCard(
              merchantName: 'Blue Tokai',
              title: 'Free Artisan Croissant Box',
              pointsRequired: 500,
              userPoints: 550,
              onUnlock: () {},
            ),
          ),
        ),
      );

      expect(find.text('Free Artisan Croissant Box'), findsOneWidget);
      expect(find.text('Ready to unlock!'), findsOneWidget);
      expect(find.text('Unlock Reward'), findsOneWidget);
    });

    testWidgets('PriceBreakdown computes and displays grand total', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: const Scaffold(
            body: PriceBreakdown(
              baseAmount: 3499,
              taxesAmount: 420,
              discountAmount: 500,
              loyaltyPointsDeduction: 250,
              grandTotal: 3169,
            ),
          ),
        ),
      );

      expect(find.text('Bill Summary'), findsOneWidget);
      expect(find.text('Grand Total'), findsOneWidget);
      expect(find.text('₹3,169'), findsOneWidget);
    });

    testWidgets('AppBottomNav renders 5 tabs and scan FAB', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: Scaffold(
            bottomNavigationBar: AppBottomNav(
              currentIndex: 0,
              onTap: (_) {},
            ),
            body: const SizedBox(),
          ),
        ),
      );

      expect(find.text('Home'), findsOneWidget);
      expect(find.text('Explore'), findsOneWidget);
      expect(find.text('Wallet'), findsOneWidget);
      expect(find.text('Profile'), findsOneWidget);
      expect(find.byIcon(Icons.qr_code_scanner_rounded), findsOneWidget);
    });

    testWidgets('EmptyState and ErrorState render cleanly', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.darkTheme,
          home: Scaffold(
            body: Column(
              children: [
                const EmptyState(
                  title: 'No Vouchers',
                  description: 'Visit a store to earn vouchers',
                ),
                ErrorState(onRetry: () {}),
              ],
            ),
          ),
        ),
      );

      expect(find.text('No Vouchers'), findsOneWidget);
      expect(find.text('Something went wrong'), findsOneWidget);
    });
  });
}
