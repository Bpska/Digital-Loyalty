import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:mobile_scanner/src/mobile_scanner_view_attributes.dart';
import 'package:mobile_scanner/src/objects/start_options.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_qr_scanner_dialog.dart';

class _Camera extends MobileScannerPlatform {
  int torchToggles = 0;
  double zoom = 0;
  @override
  Stream<BarcodeCapture?> get barcodesStream => const Stream.empty();
  @override
  Stream<TorchState> get torchStateStream => const Stream.empty();
  @override
  Stream<double> get zoomScaleStateStream => const Stream.empty();
  @override
  Future<MobileScannerViewAttributes> start(StartOptions options) async =>
      const MobileScannerViewAttributes(
        currentTorchMode: TorchState.off,
        size: Size(400, 700),
        numberOfCameras: 1,
      );
  @override
  Widget buildCameraView() => const ColoredBox(color: Colors.black);
  @override
  Future<void> stop() async {}
  @override
  Future<void> dispose() async {}
  @override
  Future<void> updateScanWindow(Rect? window) async {}
  @override
  Future<void> toggleTorch() async {
    torchToggles++;
  }

  @override
  Future<void> setZoomScale(double value) async {
    zoom = value;
  }
}

void main() {
  late _Camera camera;
  late MobileScannerPlatform original;
  setUp(() {
    original = MobileScannerPlatform.instance;
    camera = _Camera();
    MobileScannerPlatform.instance = camera;
  });
  tearDown(() {
    MobileScannerPlatform.instance = original;
  });

  Future<void> open(
    WidgetTester tester,
    void Function(Map<String, String>?) result,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () async {
                result(
                  await TableQrScannerDialog.show(
                    context,
                    onTableSelected: (_, _) {},
                  ),
                );
              },
              child: const Text('Scan'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Scan'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
  }

  testWidgets(
    'manual table entry returns to ordering and camera controls work',
    (tester) async {
      Map<String, String>? result;
      await open(tester, (value) => result = value);
      await tester.tap(find.byTooltip('Torch'));
      await tester.pump();
      expect(camera.torchToggles, 1);
      await tester.tap(find.byTooltip('Zoom'));
      await tester.pump();
      tester.widget<Slider>(find.byType(Slider)).onChanged!(.5);
      expect(camera.zoom, .5);
      await tester.tap(find.text('Enter table number manually'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      await tester.enterText(find.byType(TextField), '12');
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      expect(result?['tableCode'], 'Table 12');
      expect(find.byType(TableQrScannerDialog), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('scanned table link preserves business branch and table IDs', (
    tester,
  ) async {
    Map<String, String>? result;
    await open(tester, (value) => result = value);
    tester.widget<MobileScanner>(find.byType(MobileScanner)).onDetect!(
      BarcodeCapture(
        barcodes: [
          const Barcode(
            rawValue:
                'heylane://dine-in/order?table=4&tableId=t1&businessId=b1&branchId=r1',
          ),
        ],
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(result, {
      'tableCode': 'Table 4',
      'tableId': 't1',
      'businessId': 'b1',
      'branchId': 'r1',
    });
    expect(tester.takeException(), isNull);
  });
}
