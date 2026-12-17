import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_motion_browser.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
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

class _SignedOut extends SessionController {
  @override
  AuthSession? build() => null;
}
class _Tracker implements CustomerActivityTracker {
  @override
  dynamic noSuchMethod(Invocation invocation) => Future<void>.value();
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
  testWidgets('validates the café table and submits it with the existing cart', (
    tester,
  ) async {
    final dio = Dio();
    final environment = AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse('http://localhost'),
      allowFakeRepositories: false,
    );
    final api = ApiClient(
      environment: environment,
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
    Map<String, dynamic>? order;
    Map<String, dynamic>? resolvedQuery;
    dio.interceptors.insert(
      0,
      InterceptorsWrapper(
        onRequest: (request, handler) {
          final Map<String, dynamic> data;
          if (request.path.endsWith('/menu')) {
            data = {
              'businessId': 'b1',
              'branchId': 'r1',
              'businessName': 'Pine Café',
              'items': [
                {'id': 'v1', 'variantId': 'v1', 'name': 'Latte', 'price': 100},
              ],
            };
          } else if (request.path.endsWith('/resolve')) {
            resolvedQuery = request.queryParameters;
            data = {
              'businessId': 'b1',
              'branchId': 'r1',
              'tableId': 't1',
              'tableNumber': 'Table 4',
            };
          } else {
            expect(request.path, '/customer/dining/orders');
            order = Map<String, dynamic>.from(request.data as Map);
            data = {
              'orderNumber': '42',
              'tableNumber': 'Table 4',
              'grandTotal': 100,
            };
          }
          handler.resolve(
            Response<Map<String, dynamic>>(requestOptions: request, data: data),
          );
        },
      ),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          diningApiProvider.overrideWithValue(api),
          customerActivityTrackerProvider.overrideWithValue(_Tracker()),
          sessionControllerProvider.overrideWith(_SignedOut.new),
        ],
        child: const MaterialApp(
          home: TableMenuOrderingScreen(
            businessId: 'b1',
            branchId: 'r1',
            businessName: 'Pine Café',
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    tester
        .widget<MenuMotionBrowser>(find.byType(MenuMotionBrowser))
        .onAdd('v1');
    await tester.pump();

    Future<void> openScanner() async {
      await tester.tap(find.text('View Cart & Order'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 450));
    }

    void scan(String businessId) {
      final scanner = tester.widget<MobileScanner>(find.byType(MobileScanner));
      scanner.onDetect!(
        BarcodeCapture(
          barcodes: [
            Barcode(
              rawValue:
                  'heylane://dine-in/order?tableId=t1&businessId=$businessId&branchId=r1',
            ),
          ],
        ),
      );
    }

    await openScanner();
    scan('other');
    await tester.pump();
    expect(
      find.text('This table QR belongs to a different café.'),
      findsOneWidget,
    );
    expect(find.text('Scan again'), findsOneWidget);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.text('View Cart & Order'), findsOneWidget);

    await openScanner();
    scan('b1');
    for (var frame = 0; frame < 8; frame++) {
      await tester.pump(const Duration(milliseconds: 120));
    }
    expect(resolvedQuery, {
      'businessId': 'b1',
      'branchId': 'r1',
      'tableId': 't1',
    });
    expect(
      find.byType(TableQrScannerDialog),
      findsNothing,
      reason: tester
          .widgetList<Text>(find.byType(Text))
          .map((text) => text.data)
          .join(', '),
    );
    expect(find.text('Table No. 4 · Pine Café'), findsOneWidget);
    await tester.tap(find.textContaining('Place Order'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    expect(order?['tableId'], 't1');
    expect(order?['table'], 'Table 4');
    expect(order?['items'], [
      {'variantId': 'v1', 'quantity': 1},
    ]);
    expect(
      find.text('Order Sent to Kitchen!'),
      findsOneWidget,
      reason: tester
          .widgetList<Text>(find.byType(Text))
          .map((text) => text.data)
          .join(', '),
    );
    expect(find.text('Table No. 4'), findsWidgets);
  });
}
