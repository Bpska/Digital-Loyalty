import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_not_allowed_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_pending_approval_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/check_in_success_screen.dart';
import 'package:scanloyal_customer/features/checkin/presentation/loyalty_qr_scanner_screen.dart';

Widget _wrap(Widget child) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (_, __) => child),
      GoRoute(path: '/home', builder: (_, __) => const SizedBox()),
      GoRoute(path: '/scan/success', builder: (_, __) => const SizedBox()),
      GoRoute(
        path: '/scan/check_in_not_allowed',
        builder: (_, __) => const SizedBox(),
      ),
      GoRoute(
        path: '/scan/check_in_pending_approval',
        builder: (_, __) => const SizedBox(),
      ),
    ],
  );

  return MaterialApp.router(
    theme: AppTheme.lightTheme,
    routerConfig: router,
  );
}

void main() {
  group('Batch 6 — QR Scan & Check-in Flow Screens', () {
    testWidgets(
      'LoyaltyQrScannerScreen renders viewfinder, torch, table instruction pill, and manual code sheet',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(_wrap(const LoyaltyQrScannerScreen()));
        // Use pump with finite duration because laser line animation repeats indefinitely
        await tester.pump(const Duration(milliseconds: 300));

        expect(find.text('Loyalty Qr Scanner'), findsOneWidget);
        expect(find.text('CAMERA ACTIVE'), findsOneWidget);
        expect(find.text('Torch Off'), findsOneWidget);
        expect(
          find.text('Scan the QR code at the counter or on your table'),
          findsOneWidget,
        );
        expect(
          find.text('Instant BharatPerks loyalty check-in'),
          findsOneWidget,
        );
        expect(find.text('Upload from Gallery'), findsOneWidget);
        expect(find.text('Enter 6-digit code manually'), findsOneWidget);

        // Tap manual code button to open bottom sheet
        await tester.tap(find.text('Enter 6-digit code manually'));
        await tester.pump(const Duration(milliseconds: 300));

        expect(find.text('Enter Check-in Code'), findsOneWidget);
        expect(find.text('Verify & Claim Perks'), findsOneWidget);
      },
    );

    testWidgets(
      'CheckInSuccessScreen renders header, double stamp banner, 10-stamp card, and CTAs',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const CheckInSuccessScreen(
              merchantName: 'Masala Brew Café',
              location: 'Saheed Nagar, Bhubaneswar',
              tableNumber: 'Table 4',
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Check In Success'), findsOneWidget);
        expect(find.text('Just now'), findsOneWidget);
        expect(find.text('Checked in at Masala Brew Café'), findsOneWidget);
        expect(
          find.text('Saheed Nagar, Bhubaneswar • Table 4'),
          findsOneWidget,
        );
        expect(find.text('Double stamp applied!'), findsOneWidget);
        expect(
          find.text('Weekend neighborhood bonus active'),
          findsOneWidget,
        );
        expect(find.text('LOYALTY PASS'), findsOneWidget);
        expect(find.text('Tier 1 • Regulars'), findsOneWidget);
        expect(find.text('8/10 completed'), findsOneWidget);
        expect(find.text('2 more visits!'), findsOneWidget);
        expect(find.text('Done'), findsOneWidget);
        expect(find.text('Rate your visit'), findsOneWidget);
      },
    );

    testWidgets(
      'CheckInPendingApprovalScreen renders hourglass, copyable cashier token, and summary',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const CheckInPendingApprovalScreen(
              tokenCode: 'MBC-CHK-8921',
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Check In Pending Approval'), findsOneWidget);
        expect(find.text('APPROVAL PENDING'), findsOneWidget);
        expect(find.text('Visit recorded'), findsOneWidget);
        expect(
          find.text(
            'Staff will confirm your bill to credit your BharatPerks coins.',
          ),
          findsOneWidget,
        );
        expect(
          find.text('Show this screen to cashier or server at billing'),
          findsOneWidget,
        );
        expect(find.text('REF: MBC-CHK-8921'), findsOneWidget);
        expect(find.text('Copy'), findsOneWidget);
        expect(find.text('Chai Stamp Card'), findsOneWidget);
        expect(find.text('Return to Home'), findsOneWidget);
        expect(
          find.text('Need help? Speak with store manager'),
          findsOneWidget,
        );

        // Tap to copy token
        await tester.tap(find.text('Copy'));
        await tester.pump(const Duration(milliseconds: 300));
        expect(find.text('Copied'), findsOneWidget);
      },
    );

    testWidgets(
      'CheckInNotAllowedScreen renders limit reached header, next window, and stamp summary',
      (tester) async {
        tester.view.physicalSize = const Size(1080, 2400);
        tester.view.devicePixelRatio = 2.0;
        addTearDown(() {
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        await tester.pumpWidget(
          _wrap(
            const CheckInNotAllowedScreen(
              merchantName: 'Masala Brew Café',
              location: 'Saheed Nagar, Bhubaneswar',
              lastCheckinTime: '11:15 AM',
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Check In Not Allowed'), findsOneWidget);
        expect(find.text('DAILY MILESTONE REACHED'), findsOneWidget);
        expect(find.text('Check-in Limit Reached'), findsOneWidget);
        expect(
          find.text(
            "You've already checked in here today. Your loyalty footprint is logged!",
          ),
          findsOneWidget,
        );
        expect(find.text('NEXT CHECK-IN WINDOW'), findsOneWidget);
        expect(find.text('Tomorrow after 6:00 AM'), findsOneWidget);
        expect(find.text('Masala Brew Café'), findsOneWidget);
        expect(find.text('340 Pts'), findsOneWidget);
        expect(find.text('Back to Home'), findsOneWidget);
      },
    );
  });
}
