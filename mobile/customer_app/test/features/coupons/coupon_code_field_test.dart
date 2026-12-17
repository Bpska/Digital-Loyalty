import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/coupon_code_field.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';

void main() {
  late ApiClient api;
  late List<RequestOptions> requests;
  Map<String, dynamic>? applied;
  var validating = false;

  setUp(() {
    requests = [];
    applied = null;
    validating = false;
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test'));
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          requests.add(options);
          if (options.method == 'GET') {
            handler.resolve(
              Response(
                requestOptions: options,
                data: {
                  'items': [
                    {
                      'redemptionCode': 'COFFEE10',
                      'title': '10% Off',
                      'minSpend': 100,
                    },
                  ],
                },
              ),
            );
          } else if (((options.data as Map)['code'] ??
                  (options.data as Map)['couponCode']) ==
              'COFFEE10') {
            handler.resolve(
              Response(
                requestOptions: options,
                data: {
                  'businessId': 'business-a',
                  'code': 'COFFEE10',
                  'subtotal': (options.data as Map)['subtotal'],
                  'discountAmount': '20.00',
                  'totalAfterDiscount': '180.00',
                },
              ),
            );
          } else {
            handler.reject(
              DioException(
                requestOptions: options,
                type: DioExceptionType.badResponse,
                response: Response(
                  requestOptions: options,
                  statusCode: 400,
                  data: {
                    'error': {'message': 'Promo code expired'},
                  },
                ),
              ),
            );
          }
        },
      ),
    );
    api = ApiClient(
      environment: AppEnvironment.devBackend(),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
  });

  Widget app(double subtotal, {Map<String, dynamic>? cartData}) =>
      ProviderScope(
        overrides: [diningApiProvider.overrideWithValue(api)],
        child: MaterialApp(
          home: Scaffold(
            body: CouponCodeField(
              businessId: 'business-a',
              subtotal: subtotal,
              cartData: cartData,
              onApplied: (value) => applied = value,
              onValidating: (value) => validating = value,
            ),
          ),
        ),
      );

  testWidgets(
    'cart checkout requests a quote from saved menu items rather than sending a discount amount',
    (tester) async {
      final cart = {
        'businessId': 'business-a',
        'branchId': 'branch-a',
        'items': [
          {'variantId': 'coffee', 'quantity': 2},
        ],
      };
      await tester.pumpWidget(app(200, cartData: cart));
      await tester.pumpAndSettle();
      await tester.tap(find.text('COFFEE10 · 10% Off'));
      await tester.pumpAndSettle();
      expect(requests.last.path, '/customer/dining/coupon-quote');
      expect(requests.last.data, {...cart, 'couponCode': 'COFFEE10'});
      expect(applied?['discountAmount'], '20.00');
      expect(applied?['cartSubtotal'], '200.00');
    },
  );

  testWidgets(
    'shows business offers and applies a normalized code using the current cart total',
    (tester) async {
      await tester.pumpWidget(app(200));
      await tester.pumpAndSettle();
      expect(requests.first.queryParameters, {'businessId': 'business-a'});
      expect(find.text('COFFEE10 · 10% Off'), findsOneWidget);
      await tester.enterText(find.byType(TextField), ' coffee10 ');
      await tester.tap(find.text('Apply'));
      await tester.pumpAndSettle();
      expect(requests.last.data, {
        'businessId': 'business-a',
        'code': 'COFFEE10',
        'subtotal': '200.00',
      });
      expect(applied?['code'], 'COFFEE10');
      expect(validating, isFalse);
      await tester.enterText(find.byType(TextField), 'CHANGED');
      await tester.pump();
      expect(applied, isNull);
    },
  );

  testWidgets('clears a previously applied code when quantities change', (
    tester,
  ) async {
    await tester.pumpWidget(app(200));
    await tester.pumpAndSettle();
    await tester.tap(find.text('COFFEE10 · 10% Off'));
    await tester.pumpAndSettle();
    expect(applied, isNotNull);
    await tester.pumpWidget(app(250));
    await tester.pump();
    expect(applied, isNull);
    expect(find.text('Cart changed. Apply your code again.'), findsOneWidget);
  });

  testWidgets('shows server rejection without applying a discount', (
    tester,
  ) async {
    await tester.pumpWidget(app(200));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'EXPIRED');
    await tester.tap(find.text('Apply'));
    await tester.pumpAndSettle();
    expect(applied, isNull);
    expect(find.text('Promo code expired'), findsOneWidget);
    expect(validating, isFalse);
  });
}
