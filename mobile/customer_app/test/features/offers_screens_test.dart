import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/offers/presentation/claimed_offer_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/offer_detail_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/offers_feed_screen.dart';
import 'package:scanloyal_customer/features/offers/presentation/show_at_counter_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/notifications', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/profile', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/wallet/cards/:id', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/offers/:id', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/offers/claimed/:id', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/coupons/:id/counter', builder: (_, __) => const SizedBox()),
    ],
  );

  return MaterialApp.router(
    theme: AppTheme.lightTheme,
    routerConfig: router,
  );
}

void main() {
  group('Batch 4 — Offers, Coupons & Deals Screens', () {
    testWidgets('OffersFeedScreen renders location, search, filters, and merchant deal groups', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const OffersFeedScreen()));
      await tester.pumpAndSettle();

      expect(find.text('BHUBANESWAR'), findsOneWidget);
      expect(find.text('Offers Feed'), findsOneWidget);
      expect(find.text('Near me'), findsOneWidget);
      expect(find.text('Ending soon'), findsOneWidget);
      expect(find.text('Cafés'), findsOneWidget);
      expect(find.text('Only places I visit'), findsOneWidget);

      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('20% OFF all coffees'), findsOneWidget);
      expect(find.text('Buy 1 Get 1 on sandwiches'), findsOneWidget);
      expect(find.text('Double stamps this weekend'), findsOneWidget);
      expect(find.text('Spice Route Kitchen'), findsOneWidget);
      expect(find.text('Fresh Basket Mart'), findsOneWidget);

      // Bookmark interaction
      await tester.tap(find.byIcon(Icons.bookmark_border_rounded).first);
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.bookmark_rounded), findsWidgets);

      // Search filter test
      await tester.enterText(
        find.byType(TextField),
        'sandwiches',
      );
      await tester.pumpAndSettle();
      expect(find.text('Buy 1 Get 1 on sandwiches'), findsOneWidget);
      expect(find.text('Spice Route Kitchen'), findsNothing);

      // Clear search
      await tester.enterText(find.byType(TextField), '');
      await tester.pumpAndSettle();
    });

    testWidgets('OfferDetailScreen renders hero, validity, redeem steps, and claim modal', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const OfferDetailScreen(offerId: 'mbrew-20off')));
      await tester.pumpAndSettle();

      expect(find.text('Offer Detail'), findsOneWidget);
      expect(find.text('BHARATPERKS VERIFIED'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('20% OFF on all coffees & brews'), findsOneWidget);
      expect(find.textContaining('35 Perk Coins'), findsOneWidget);
      expect(find.text('Offer Validity & Timings'), findsOneWidget);
      expect(find.text('14 Oct – 15 Oct 2023'), findsOneWidget);
      expect(find.text('How to redeem'), findsOneWidget);
      expect(find.text('Terms & Conditions'), findsOneWidget);
      expect(find.text('Claim offer'), findsOneWidget);

      // Open claim modal
      await tester.tap(find.text('Claim offer'));
      await tester.pumpAndSettle();
      expect(find.text('Voucher Ready!'), findsOneWidget);
      expect(find.text('MBREW-20OFF'), findsWidgets);
      expect(find.text('View Full Ticket & Counter Pass'), findsOneWidget);
    });

    testWidgets('ClaimedOfferScreen renders success state, ticket barcode, copy, and next steps', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const ClaimedOfferScreen(offerId: 'mbrew-20off')));
      await tester.pumpAndSettle();

      expect(find.text('Claimed Offer'), findsOneWidget);
      expect(find.text('Offer Claimed Successfully!'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsWidgets);
      expect(find.text('20% OFF on all coffees'), findsOneWidget);
      expect(find.text('Show this QR at the billing counter'), findsOneWidget);
      expect(find.text('MBC-20-7KQ4'), findsOneWidget);
      expect(find.text('Works without internet'), findsOneWidget);
      expect(find.text('What happens next?'), findsOneWidget);
      expect(find.text('Show at Counter (Staff Scan)'), findsOneWidget);

      // Copy interaction (ensure visible first)
      await tester.ensureVisible(find.text('Copy'));
      await tester.tap(find.text('Copy'));
      await tester.pump();
      expect(find.text('Copied!'), findsOneWidget);
      await tester.pump(const Duration(seconds: 3));
    });

    testWidgets('ShowAtCounterScreen renders brightness toggle, ticket QR, and completion flow', (
      tester,
    ) async {
      await tester.pumpWidget(_wrap(const ShowAtCounterScreen(voucherId: 'REWARD-MBC-9842')));
      await tester.pumpAndSettle();

      expect(find.text('Redeem Reward'), findsOneWidget);
      expect(find.text('Ask staff to scan this at billing'), findsOneWidget);
      expect(find.text('Counter Ready'), findsOneWidget);
      expect(find.text('Screen set to full brightness for scanning'), findsOneWidget);
      expect(find.text('Free Cold Coffee'), findsOneWidget);
      expect(find.text('REWARD-MBC-9842'), findsOneWidget);
      expect(find.text('Works Offline at Billing Counter'), findsOneWidget);

      // Toggle brightness
      await tester.tap(find.byIcon(Icons.toggle_on_rounded));
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.toggle_off_rounded), findsOneWidget);

      // Staff Scanned & Complete interaction
      await tester.tap(find.text('Staff Scanned & Complete'));
      await tester.pumpAndSettle();
      expect(find.text('Reward Redeemed!'), findsOneWidget);
      expect(find.text('Back to Wallet'), findsOneWidget);
    });
  });
}
