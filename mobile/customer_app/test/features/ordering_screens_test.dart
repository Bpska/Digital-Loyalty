import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/ordering/data/fake_ordering_repository.dart';
import 'package:scanloyal_customer/features/ordering/presentation/order_cart_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/order_receipt_detail_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/order_tracking_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/home', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/order/cart', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/order/menu/:tableId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/order/tracking/:orderId',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/ordering/order_receipt_detail',
        builder: (_, __) => const SizedBox(),
      ),
    ],
  );

  return ProviderScope(
    overrides: [
      orderingRepositoryProvider.overrideWithValue(FakeOrderingRepository()),
    ],
    child: MaterialApp.router(
      theme: AppTheme.lightTheme,
      routerConfig: router,
    ),
  );
}

void main() {
  group('Batch 7 — Table Ordering Screens', () {
    testWidgets(
      'TableMenuScreen renders table header, live table perk, category tabs, and menu items with cart bar',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const TableMenuScreen(
              tableId: 'T4',
              merchantName: 'Masala Brew Café',
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Table Menu'), findsOneWidget);
        expect(find.text('Table T4'), findsAtLeastNWidgets(1));
        expect(find.text('Masala Brew Café'), findsOneWidget);
        expect(find.text('Dine-in Perk Activated'), findsOneWidget);
        expect(find.text('Live Table'), findsOneWidget);
        expect(find.text('Hot drinks'), findsAtLeastNWidgets(1));
        expect(find.text('Snacks'), findsOneWidget);
        expect(find.text('Cold drinks'), findsOneWidget);
        expect(find.text('Meals'), findsOneWidget);
        expect(find.text('Masala Chai'), findsOneWidget);
        expect(find.text('Single Origin Cappuccino'), findsOneWidget);
        expect(find.text('Filter Coffee'), findsOneWidget);
        expect(find.text('View cart'), findsOneWidget);
      },
    );

    testWidgets(
      'OrderCartScreen renders dine-in banner, order items, steppers, cooking notes, coupons, and checkout bar',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const OrderCartScreen(tableId: 'T4'),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Order Cart'), findsOneWidget);
        expect(find.text('Dine-in at Table T4'), findsOneWidget);
        expect(find.text('Live Session'), findsOneWidget);
        expect(find.text('Your Items'), findsOneWidget);
        expect(find.text('Masala Chai'), findsOneWidget);
        expect(find.text('Veg Grilled Sandwich'), findsOneWidget);
        expect(find.text('Cold Coffee'), findsOneWidget);
        expect(find.text('Add more items'), findsOneWidget);
        expect(find.text('Cooking Instructions'), findsOneWidget);
        expect(find.text('Coupons & Perks'), findsOneWidget);
        expect(find.text('COFFEE20'), findsOneWidget);
        expect(find.text('+27 Coins'), findsOneWidget);
        expect(find.text('Bill Summary'), findsOneWidget);
        expect(find.text('To Pay'), findsOneWidget);
        expect(find.text('Payment on your terms'), findsOneWidget);
        expect(find.text('Total Amount'), findsOneWidget);
        expect(find.text('Place Order'), findsOneWidget);
      },
    );

    testWidgets(
      'OrderTrackingScreen renders order id, kitchen status, estimated wait, 5-step tracker, and assistance',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const OrderTrackingScreen(
              orderId: 'MB-4092',
              tableId: 'T4',
            ),
          ),
        );
        await tester.pump(const Duration(milliseconds: 250));
        await tester.pumpAndSettle();

        expect(find.text('Order Tracking'), findsOneWidget);
        expect(find.text('Order #ORD-72918'), findsOneWidget);
        expect(find.text('PREPARING'), findsOneWidget);
        expect(find.text('Order is Being Prepared'), findsOneWidget);
        expect(find.text('about 12 min'), findsOneWidget);
        expect(find.text('65% Ready'), findsOneWidget);
        expect(find.text('Kitchen Tracker'), findsOneWidget);
        expect(find.text('Placed'), findsOneWidget);
        expect(find.text('Accepted'), findsOneWidget);
        expect(find.text('Preparing'), findsOneWidget);
        expect(find.text('Ready'), findsOneWidget);
        expect(find.text('Served'), findsOneWidget);
        expect(find.text('3 items for Table T4'), findsOneWidget);
        expect(find.text('Pay at counter'), findsOneWidget);
        expect(find.text('✨ You’ll earn ~27 points'), findsOneWidget);
        expect(find.text('Call staff to Table T4'), findsOneWidget);
        expect(find.text('Order more items'), findsOneWidget);

        // Tap Call Staff
        await tester.tap(find.text('Call staff to Table T4'));
        await tester.pump(const Duration(milliseconds: 300));
        expect(find.text('Staff Summoned!'), findsOneWidget);
      },
    );

    testWidgets(
      'OrderReceiptDetailScreen renders tax invoice, order reference, loyalty coin banner, items, breakdown, and stamp progress',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const OrderReceiptDetailScreen(
              orderId: 'A112',
              tableId: 'T4',
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Order Receipt Detail'), findsOneWidget);
        expect(find.text('Tax Invoice'), findsOneWidget);
        expect(find.text('Completed • Paid'), findsOneWidget);
        expect(find.text('Masala Brew Café'), findsOneWidget);
        expect(find.text('Table T4'), findsOneWidget);
        expect(find.text('Order #A112'), findsOneWidget);
        expect(find.text('+27 Coins Earned!'), findsOneWidget);
        expect(find.text('Items Ordered'), findsOneWidget);
        expect(find.text('Cold Coffee'), findsOneWidget);
        expect(find.text('Veg Grilled Sandwich'), findsOneWidget);
        expect(find.text('Masala Chai'), findsOneWidget);
        expect(find.text('Restaurant GST (5%)'), findsOneWidget);
        expect(find.text('Grand Total'), findsOneWidget);
        expect(find.text('Cafe Stamp Card'), findsOneWidget);
        expect(find.text('Stamp 7 of 10 Collected'), findsOneWidget);
        expect(find.text('Payment & Transaction Details'), findsOneWidget);
        expect(find.text('UPI · PhonePe'), findsOneWidget);
        expect(find.text('TXN_BP_9928374102'), findsOneWidget);
        expect(find.text('PDF Receipt'), findsOneWidget);
        expect(find.text('Table Menu'), findsOneWidget);
        expect(find.text('Need help with this order?'), findsOneWidget);
        expect(find.text('FSSAI Lic No. 12022001000341'), findsOneWidget);
      },
    );
  });
}
