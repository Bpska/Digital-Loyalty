import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_scan_prompt_card.dart';

void main() {
  testWidgets(
    'scan and manual actions work on narrow screens with larger text',
    (tester) async {
      tester.view.physicalSize = const Size(320, 1000);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      var scans = 0, entries = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MediaQuery(
              data: const MediaQueryData(
                size: Size(320, 1000),
                textScaler: TextScaler.linear(1.4),
                disableAnimations: true,
              ),
              child: SingleChildScrollView(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: TableScanPromptCard(
                    onScan: () => scans++,
                    onManualEntry: () => entries++,
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Scan Table QR Code'));
      await tester.tap(find.text('Scan Table QR Code'));
      await tester.ensureVisible(find.text('Enter Table Number'));
      await tester.tap(find.text('Enter Table Number'));
      expect(scans, 1);
      expect(entries, 1);
      expect(tester.takeException(), isNull);
    },
  );
}
