import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/rewards/data/fake_rewards_repository.dart';
import 'package:scanloyal_customer/features/rewards/presentation/bharatperks_loyalty_rewards_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/reward_redeemed_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_screen.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_controller.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/rewards', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/coupons', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/order/menu/T4', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/rewards/redeemed/:id',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/coupons/:id/counter',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(path: '/wallet/cards/:id', builder: (_, __) => const SizedBox()),
    ],
  );

  return ProviderScope(
    overrides: [
      rewardsRepositoryProvider.overrideWithValue(FakeRewardsRepository()),
    ],
    child: MaterialApp.router(theme: AppTheme.lightTheme, routerConfig: router),
  );
}

void main() {
  group('Batch 8 — Rewards & Milestones Screens', () {
    testWidgets(
      'RewardsScreen renders live repository rewards and points activity',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const RewardsScreen()));
        await tester.pumpAndSettle();

        expect(find.text('Rewards'), findsOneWidget);
        expect(find.text('Available rewards'), findsOneWidget);
        expect(find.text('Free signature coffee'), findsOneWidget);
        expect(find.text('Points activity'), findsOneWidget);
        expect(find.textContaining('Visit reward - '), findsOneWidget);
      },
    );

    testWidgets(
      'BharatPerksLoyaltyRewardsScreen renders brand emblem, tagline, and regional Indian loyalty footer',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const BharatPerksLoyaltyRewardsScreen()));
        // Note: Screen uses an infinite repeating pulse animation; pump with explicit duration
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));

        // 1. Brand name & punchline
        expect(find.text('BharatPerks'), findsOneWidget);
        expect(find.text('Earn rewards everywhere you go'), findsOneWidget);

        // 2. Network badge
        expect(find.text('Connecting nearby stores'), findsOneWidget);

        // 3. Action button
        expect(find.text('Explore Rewards Catalogue'), findsOneWidget);

        // 4. Regional footer
        expect(find.text('Made with '), findsOneWidget);
        expect(find.text(' for local Indian businesses'), findsOneWidget);
      },
    );

    testWidgets(
      'RewardRedeemedScreen renders stamp cycle, redemption ledger, and interactive star rating',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const RewardRedeemedScreen(
              rewardId: 'BP-RED-4491',
              merchantName: 'Masala Brew Café',
              location: 'Saheed Nagar',
              rewardTitle: 'Free Cold Coffee',
            ),
          ),
        );
        await tester.pumpAndSettle();

        // 1. Redemption title & merchant info
        expect(find.text('Reward Redeemed'), findsOneWidget);
        expect(find.text('Enjoy your Free Cold Coffee!'), findsOneWidget);
        expect(find.text('Masala Brew Café · Saheed Nagar'), findsOneWidget);
        expect(find.textContaining('₹120 saved'), findsOneWidget);

        // 2. Fresh Stamp Cycle (10-stamp grid)
        expect(find.text('FRESH CYCLE INITIATED'), findsOneWidget);
        expect(
          find.text('Your new card has started — 0/10 stamps'),
          findsOneWidget,
        );
        expect(find.text('0/10 completed'), findsOneWidget);
        expect(find.text('10 visits to next reward'), findsOneWidget);

        // 3. Redemption Summary
        expect(find.text('Redemption Summary'), findsOneWidget);
        expect(find.text('#BP-RED-4491'), findsOneWidget);
        expect(find.text('Free Cold Coffee (Regular)'), findsOneWidget);
        expect(find.text('−₹120.00'), findsOneWidget);
        expect(find.text('Wallet Balance'), findsOneWidget);
        expect(find.text('340 pts remaining'), findsOneWidget);

        // 4. Rating Card & star interactions
        expect(find.text('How was your experience today?'), findsOneWidget);
        expect(find.byIcon(Icons.star_rounded), findsNWidgets(5));

        // Tap 5th star
        await tester.tap(find.byIcon(Icons.star_rounded).last);
        await tester.pumpAndSettle();
        expect(find.text('Thanks for your review!'), findsWidgets);

        // 5. Actions
        expect(find.text('Back to wallet'), findsOneWidget);
        expect(find.text('View Masala Brew Café menu'), findsOneWidget);
      },
    );
  });
}
