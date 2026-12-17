import 'dart:async';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_order_details_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_motion_browser.dart';

class _SignedOut extends SessionController {
  @override
  AuthSession? build() => null;
}

class _Tracker implements CustomerActivityTracker {
  @override
  dynamic noSuchMethod(Invocation invocation) => Future<void>.value();
}

class _Fixture {
  final dio = Dio();
  late final ApiClient api;
  bool allowed = true;
  bool applied = false;
  bool loseFirstResponse = false;
  bool rejectFirst = false;
  bool failQuote = false;
  bool failRefreshAfterConfirm = false;
  Completer<void>? gate;
  final confirmations = <RequestOptions>[];
  final menuRequests = <RequestOptions>[];
  int quotes = 0;
  Map<String, dynamic> get order => {
    'id': 'order-1',
    'businessId': 'business-1',
    'branchId': 'branch-1',
    'tableId': 'table-1',
    'orderNumber': '42',
    'tableNumber': 'Table 4',
    'status': allowed ? 'PREPARING' : 'READY',
    'canAddItems': allowed,
    'additionsUnavailableReason': 'This order cannot accept additions.',
    'grandTotal': applied ? 300 : 100,
    'items': [
      {
        'menuItem': {'name': 'Original Coffee'},
        'quantity': 1,
      },
      if (applied)
        {
          'menuItem': {'name': 'Latte'},
          'quantity': 2,
        },
    ],
  };
  _Fixture() {
    api = ApiClient(
      environment: AppEnvironment(
        flavor: AppFlavor.dev,
        apiBaseUrl: Uri.parse('https://dummy.invalid'),
        allowFakeRepositories: false,
      ),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
    dio.interceptors.clear();
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (request, handler) async {
          dynamic data;
          if (request.path.endsWith('/menu')) {
            menuRequests.add(request);
            data = {
              'businessId': 'business-1',
              'branchId': 'branch-1',
              'businessName': 'Dummy Cafe',
              'items': [
                {
                  'id': 'v1',
                  'variantId': 'v1',
                  'name': 'Latte',
                  'price': 100,
                  'isAvailable': true,
                },
              ],
            };
          } else if (request.path.endsWith('/additions/quote')) {
            quotes++;
            if (failQuote) {
              handler.reject(
                DioException(
                  requestOptions: request,
                  type: DioExceptionType.connectionError,
                ),
              );
              return;
            }
            data = {
              'quoteHash': 'quote-$quotes',
              'originalTotal': '100.00',
              'additionSubtotal': '200.00',
              'additionTax': '0.00',
              'additionTotal': '200.00',
              'updatedTotal': '300.00',
              'items': [
                {'name': 'Latte', 'quantity': 2, 'total': '200.00'},
              ],
            };
          } else if (request.path.endsWith('/additions')) {
            confirmations.add(request);
            if (gate != null) await gate!.future;
            if (rejectFirst && confirmations.length == 1) {
              handler.reject(
                DioException(
                  requestOptions: request,
                  response: Response(
                    requestOptions: request,
                    statusCode: 409,
                    data: {
                      'error': {
                        'message': 'Order or prices changed. Review again.',
                      },
                    },
                  ),
                  type: DioExceptionType.badResponse,
                ),
              );
              return;
            }
            applied = true;
            if (loseFirstResponse && confirmations.length == 1) {
              handler.reject(
                DioException(
                  requestOptions: request,
                  type: DioExceptionType.receiveTimeout,
                ),
              );
              return;
            }
            data = order;
          } else {
            expect(request.path, '/customer/dining/orders/order-1');
            if (applied && failRefreshAfterConfirm) {
              handler.reject(DioException(requestOptions: request, type: DioExceptionType.connectionError));
              return;
            }
            data = order;
          }
          handler.resolve(
            Response(requestOptions: request, data: data, statusCode: 200),
          );
        },
      ),
    );
  }
}

void main() {
  Future<void> details(
    WidgetTester tester,
    _Fixture f, {
    double width = 390,
  }) async {
    tester.view.physicalSize = Size(width, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          diningApiProvider.overrideWithValue(f.api),
          customerActivityTrackerProvider.overrideWithValue(_Tracker()),
          sessionControllerProvider.overrideWith(_SignedOut.new),
        ],
        child: const MaterialApp(
          home: DiningOrderDetailsScreen(
            orderId: 'order-1',
            businessName: 'Dummy Cafe',
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> checkout(WidgetTester tester, _Fixture f) async {
    await tester.tap(find.text('Add more items'));
    await tester.pumpAndSettle();
    final menu = tester.widget<MenuMotionBrowser>(
      find.byType(MenuMotionBrowser),
    );
    menu.onAdd('v1');
    menu.onAdd('v1');
    await tester.pump();
    await tester.tap(find.text('View Cart & Order'));
    await tester.pumpAndSettle();
    expect(find.text('Review additions'), findsOneWidget);
  }

  for (final width in [320.0, 390.0]) {
    testWidgets('same venue menu, server totals and same order at ${width}px', (
      tester,
    ) async {
      final f = _Fixture();
      await details(tester, f, width: width);
      await checkout(tester, f);
      expect(
        f.menuRequests.single.path,
        '/customer/dining/businesses/business-1/menu',
      );
      expect(f.menuRequests.single.queryParameters['branchId'], 'branch-1');
      expect(find.text('Updated order total'), findsOneWidget);
      expect(find.text('₹300.00'), findsOneWidget);
      await tester.tap(find.text('Confirm additions'));
      await tester.pumpAndSettle();
      expect(find.text('2 × Latte'), findsOneWidget);
      expect(find.text('Order total: ₹300.00'), findsOneWidget);
      expect(f.confirmations.length, 1);
      expect(
        f.confirmations.single.path,
        '/customer/dining/orders/order-1/additions',
      );
      expect((f.confirmations.single.data as Map)['items'], [
        {'variantId': 'v1', 'quantity': 2},
      ]);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }

  testWidgets('saved confirmation remains visible if the follow-up refresh fails', (tester) async {
    final f = _Fixture()..failRefreshAfterConfirm = true;
    await details(tester, f); await checkout(tester, f);
    await tester.tap(find.text('Confirm additions')); await tester.pumpAndSettle();
    expect(find.text('Order total: ₹300.00'), findsOneWidget);
    expect(find.text('2 × Latte'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
    expect(f.confirmations.length, 1);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('ineligible details have no Add more items action', (
    tester,
  ) async {
    final f = _Fixture()..allowed = false;
    await details(tester, f);
    expect(find.text('Add more items'), findsNothing);
    expect(f.confirmations, isEmpty);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('cancel before confirmation keeps original order unchanged', (
    tester,
  ) async {
    final f = _Fixture();
    await details(tester, f);
    await checkout(tester, f);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.text('Order total: ₹100.00'), findsOneWidget);
    expect(f.confirmations, isEmpty);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('double taps and Back while submitting produce one request', (
    tester,
  ) async {
    final f = _Fixture()..gate = Completer<void>();
    await details(tester, f);
    await checkout(tester, f);
    await tester.tap(find.text('Confirm additions'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Adding items…'));
    await tester.binding.handlePopRoute();
    await tester.pump();
    expect(f.confirmations.length, 1);
    expect(find.text('Review additions'), findsOneWidget);
    f.gate!.complete();
    await tester.pumpAndSettle();
    expect(find.text('Order total: ₹300.00'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets(
    'a lost response retries the same key, including reopening checkout',
    (tester) async {
      final f = _Fixture()..loseFirstResponse = true;
      await details(tester, f);
      await checkout(tester, f);
      await tester.tap(find.text('Confirm additions'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Could not confirm'), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('View Cart & Order'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Confirm additions'));
      await tester.pumpAndSettle();
      expect(f.confirmations.length, 2);
      expect(
        f.confirmations[0].headers['Idempotency-Key'],
        f.confirmations[1].headers['Idempotency-Key'],
      );
      expect(f.confirmations[0].data, f.confirmations[1].data);
      expect(find.text('Order total: ₹300.00'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'changed order or prices requires reviewing and confirming again',
    (tester) async {
      final f = _Fixture()..rejectFirst = true;
      await details(tester, f);
      await checkout(tester, f);
      await tester.tap(find.text('Confirm additions'));
      await tester.pumpAndSettle();
      expect(f.confirmations.length, 1);
      expect(f.applied, false);
      expect(f.quotes, 2);
      expect(find.textContaining('Order or prices changed'), findsOneWidget);
      await tester.tap(find.text('Confirm additions'));
      await tester.pumpAndSettle();
      expect(
        f.confirmations[0].headers['Idempotency-Key'],
        isNot(f.confirmations[1].headers['Idempotency-Key']),
      );
      expect(find.text('Order total: ₹300.00'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets('quote failure offers retry and never submits before a preview', (
    tester,
  ) async {
    final f = _Fixture()..failQuote = true;
    await details(tester, f);
    await checkout(tester, f);
    expect(find.text('Retry'), findsOneWidget);
    expect(find.text('Confirm additions'), findsNothing);
    f.failQuote = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.text('Confirm additions'), findsOneWidget);
    expect(f.confirmations, isEmpty);
    await tester.pumpWidget(const SizedBox());
  });
}
