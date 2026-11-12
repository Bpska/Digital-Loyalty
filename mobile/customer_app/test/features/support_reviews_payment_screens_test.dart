import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/support/presentation/help_support_screen.dart';
import 'package:scanloyal_customer/features/support/presentation/contact_support_screen.dart';
import 'package:scanloyal_customer/features/reviews/presentation/rate_your_visit_screen.dart';
import 'package:scanloyal_customer/features/reviews/presentation/rate_your_stay_screen.dart';
import 'package:scanloyal_customer/features/general/presentation/payment_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/privacy_security_screen.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/history/data/fake_history_repository.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';
import 'package:scanloyal_customer/features/support/data/fake_support_repository.dart';

Widget _wrap(Widget child) {
  return ProviderScope(
    overrides: [
      supportRepositoryProvider.overrideWithValue(FakeSupportRepository()),
      profileRepositoryProvider.overrideWithValue(FakeProfileRepository()),
      historyRepositoryProvider.overrideWithValue(FakeHistoryRepository()),
    ],
    child: MaterialApp(
      home: child,
    ),
  );
}

void main() {
  setUp(() {
    TestWidgetsFlutterBinding.ensureInitialized();
  });

  group('Batch 13 — Support Screens Tests', () {
    testWidgets('HelpSupportScreen renders header, search, categories, and FAQs', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const HelpSupportScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Help & Support'), findsOneWidget);
      expect(find.text('HELP DESK'), findsOneWidget);
      expect(find.textContaining('How can we help you today'), findsOneWidget);
      expect(find.text('QUICK RESOLUTION'), findsOneWidget);
      expect(find.text('Brew House Café'), findsOneWidget);
      expect(find.text('Orders & Bills'), findsOneWidget);
      expect(find.text('Coins & Rewards'), findsOneWidget);
      expect(find.text('Hotel Stays'), findsOneWidget);
      expect(find.text('Account & Security'), findsOneWidget);

      // Expand FAQ
      final firstFaq = find.text('How do I redeem my HeyLane points at checkout?');
      expect(firstFaq, findsOneWidget);
      await tester.tap(firstFaq);
      await tester.pumpAndSettle();

      expect(find.textContaining('You can apply HeyLane Points directly'), findsOneWidget);
      expect(find.text('Was this helpful?'), findsOneWidget);

      // Provide feedback
      await tester.tap(find.text('Yes'));
      await tester.pumpAndSettle();
      expect(find.text('Thanks for letting us know!'), findsOneWidget);
    });

    testWidgets('ContactSupportScreen renders topic dropdown, linked activity, and submit', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const ContactSupportScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Contact Support'), findsOneWidget);
      expect(find.text('Priority Helpdesk'), findsOneWidget);
      expect(find.text('Submit a Support Request'), findsOneWidget);
      expect(find.text('What can we help you with? *'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('Describe your issue *'), findsOneWidget);
      expect(find.text('Receipt_A112.jpg'), findsOneWidget);
      expect(find.text('Preferred Response Channel'), findsOneWidget);
      expect(find.text('WhatsApp'), findsOneWidget);

      // Enter issue description
      final textField = find.byType(TextField);
      expect(textField, findsOneWidget);
      await tester.enterText(textField, 'Payment was debited twice for order A112');
      await tester.pump();

      // Tap submit
      final submitBtn = find.text('Submit Support Request');
      expect(submitBtn, findsOneWidget);
      await tester.tap(submitBtn);
      await tester.pump(const Duration(milliseconds: 200));
      expect(find.text('Submitting...'), findsOneWidget);

      await tester.pump(const Duration(milliseconds: 800));
      await tester.pumpAndSettle();
      expect(find.text('Message sent successfully!'), findsOneWidget);
    });
  });

  group('Batch 13 — Reviews Screens Tests', () {
    testWidgets('RateYourVisitScreen renders merchant card, stars, presets, and Google action', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const RateYourVisitScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Rate Your Visit'), findsOneWidget);
      expect(find.text('Masala Brew Café'), findsOneWidget);
      expect(find.text('Rating Incentive Active'), findsOneWidget);
      expect(find.text('+15 BP Coins'), findsOneWidget);
      expect(find.text('YOUR FEEDBACK MATTERS'), findsOneWidget);
      expect(find.text('Excellent! (5/5)'), findsOneWidget);

      // Select another preset
      expect(find.text('Staff & Ambiance'), findsOneWidget);
      await tester.tap(find.text('Staff & Ambiance'));
      await tester.pumpAndSettle();

      // Trigger Google review copy
      final copyBtn = find.text('Copy & Go');
      expect(copyBtn, findsOneWidget);
      await tester.tap(copyBtn);
      await tester.pump();
      expect(find.text('Review copied! Redirecting to Google...'), findsOneWidget);
      await tester.pump(const Duration(seconds: 4));
      await tester.pumpAndSettle();
    });

    testWidgets('RateYourStayScreen renders hotel details, amenity ratings, and coin reward', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const RateYourStayScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Rate Your Stay'), findsOneWidget);
      expect(find.text('Hotel Kalinga Residency'), findsOneWidget);
      expect(find.text('Earn +50 BharatPerks Coins'), findsOneWidget);
      expect(find.text('Superb stay (5.0 / 5.0)'), findsOneWidget);
      expect(find.text('Cleanliness'), findsOneWidget);
      expect(find.text('Staff & Service'), findsOneWidget);
      expect(find.text('Location'), findsOneWidget);
      expect(find.text('Value for Money'), findsOneWidget);
      expect(find.text('+ Balcony View'), findsOneWidget);
      expect(find.text('Posting publicly as Rajesh M.'), findsOneWidget);

      // Tap submit
      final submitBtn = find.text('Submit Review');
      expect(submitBtn, findsOneWidget);
      await tester.tap(submitBtn);
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pump(const Duration(milliseconds: 800));
      await tester.pumpAndSettle();
    });
  });

  group('Batch 13 — Payment & Security Screens Tests', () {
    testWidgets('PaymentScreen renders price lock, coin toggle, UPI, card form, and pay button', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const PaymentScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Complete Payment'), findsOneWidget);
      expect(find.text('Price locked for 13:45'), findsOneWidget);
      expect(find.text('₹16494'), findsAtLeastNWidgets(1));
      expect(find.text('UPI Options'), findsOneWidget);
      expect(find.text('Google Pay'), findsOneWidget);
      expect(find.text('PhonePe'), findsOneWidget);
      expect(find.text('Credit / Debit Cards'), findsOneWidget);
      expect(find.text('Net Banking'), findsOneWidget);

      // Toggle BP Coins
      final coinSwitch = find.byType(Switch).first;
      await tester.tap(coinSwitch);
      await tester.pumpAndSettle();

      expect(find.text('Coins applied! Instant ₹120 cashback discount added.'), findsOneWidget);
      expect(find.text('₹16374'), findsAtLeastNWidgets(1));

      // Tap UPI app to trigger dialog
      await tester.tap(find.text('Google Pay'));
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pump(const Duration(milliseconds: 1000));
      await tester.pumpAndSettle();

      expect(find.text('Payment Successful!'), findsOneWidget);
    });

    testWidgets('PrivacySecurityScreen renders active devices, session revoke, and DPDP export', (tester) async {
      tester.view.physicalSize = const Size(800, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_wrap(const PrivacySecurityScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Privacy & Security'), findsOneWidget);
      expect(find.text('Account Protected'), findsOneWidget);
      expect(find.text('Optimal'), findsOneWidget);
      expect(find.text('Active Devices & Sessions'), findsOneWidget);
      expect(find.text('This Phone (Pixel 8 Pro)'), findsOneWidget);
      expect(find.text('Chrome on Windows'), findsOneWidget);
      expect(find.text('Change Password'), findsOneWidget);
      expect(find.text('Two-Factor Auth (2FA)'), findsOneWidget);
      expect(find.text('Biometric App Lock'), findsOneWidget);
      expect(find.text('Download My Data'), findsOneWidget);
      expect(find.text('Delete Account'), findsOneWidget);

      // Revoke second device
      final logoutBtns = find.text('Log out');
      expect(logoutBtns, findsNWidgets(2));
      await tester.tap(logoutBtns.last);
      await tester.pumpAndSettle();

      expect(find.text('Device session revoked successfully.'), findsOneWidget);

      // Request data export
      final exportBtn = find.text('Request Export');
      expect(exportBtn, findsOneWidget);
      await tester.tap(exportBtn);
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pump(const Duration(milliseconds: 800));
      await tester.pumpAndSettle();

      expect(find.text('Data Export Requested'), findsOneWidget);
    });
  });
}
