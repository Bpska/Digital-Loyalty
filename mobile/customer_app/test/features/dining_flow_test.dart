import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:scanloyal_customer/app/app_router.dart';

void main() {
  late ApiClient api;
  late List<RequestOptions> requests;
  late Map<String, dynamic> menu;
  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    requests = [];
    api = ApiClient(environment: AppEnvironment.dev(), sessionStore: SecureSessionStore(const FlutterSecureStorage()), onSessionExpired: () async {}, customDio: Dio());
    api.dio.interceptors.clear();
    api.accessToken = 'test.eyJzdWIiOiJ0ZXN0LWN1c3RvbWVyIn0.signature';
    menu = {'businessId': 'cafe-id', 'branchId': 'branch-id', 'businessName': 'Test Café', 'branchName': 'Main', 'address': 'Café Lane', 'tableId': 'table-id', 'tableNumber': 'Table 1',
      'items': [
        {'id': 'coffee', 'name': 'Coffee', 'category': 'Drinks', 'price': 125, 'isAvailable': true},
        {'id': 'cake', 'name': 'Cake', 'category': 'Food', 'price': 80, 'isAvailable': false},
      ]};
  });
  Widget wrap(Widget child) => ProviderScope(overrides: [diningApiProvider.overrideWithValue(api)], child: MaterialApp(home: child));
  testWidgets('missing deployed dining route displays an error and stops loading', (tester) async {
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      if (options.path.contains('/customer/dining/businesses') || options.path.contains('/customer/nearby-branches')) {
        handler.reject(DioException(requestOptions: options, type: DioExceptionType.badResponse,
          response: Response(requestOptions: options, statusCode: 404, data: {'error': {'message': 'Cannot GET /api/v1/customer/dining/businesses'}})));
      } else {
        handler.next(options);
      }
    }));
    await tester.pumpWidget(wrap(const DiningDirectoryScreen()));
    await tester.pumpAndSettle();
    expect(find.text('Dining service is temporarily unavailable. Please retry later.'), findsOneWidget);
    expect(find.byType(CircularProgressIndicator), findsNothing);
    expect(find.text('Retry'), findsOneWidget);
  });
  testWidgets('directory failure stops loading and Retry loads current admin data', (tester) async {
    var failing = true;
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      requests.add(options);
      if (failing) {
        handler.reject(DioException(requestOptions: options, type: DioExceptionType.connectionError));
      } else {
        handler.resolve(Response(requestOptions: options, data: {'items': [
          {'businessId': 'cafe', 'branchId': 'branch', 'name': 'Admin Cafe', 'businessType': 'CAFE', 'address': 'Saved address'},
        ]}));
      }
    }));
    await tester.pumpWidget(wrap(const DiningDirectoryScreen()));
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 10));
    expect(find.byType(CircularProgressIndicator), findsNothing);
    expect(find.text('Retry'), findsOneWidget);
    expect(requests, hasLength(1));
    expect(requests.single.extra['skipAuth'], isTrue);
    failing = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.text('Admin Cafe'), findsOneWidget);
    expect(requests, hasLength(2));
  });
  testWidgets('stalled directory request times out and cancels instead of spinning forever', (tester) async {
    late RequestInterceptorHandler pending;
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      requests.add(options);
      pending = handler;
    }));
    await tester.pumpWidget(wrap(const DiningDirectoryScreen()));
    await tester.pump();
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    await tester.pump(const Duration(seconds: 21));
    await tester.pumpAndSettle();
    expect(find.byType(CircularProgressIndicator), findsNothing);
    expect(find.textContaining('Loading took too long'), findsOneWidget);
    expect(requests.single.cancelToken!.isCancelled, isTrue);
    pending.resolve(Response(requestOptions: requests.single, data: {'items': []}));
    await tester.pumpAndSettle();
    expect(find.text('Retry'), findsOneWidget);
  });
  testWidgets('empty directory can refresh after admin publishes a branch', (tester) async {
    var rows = <Map<String, dynamic>>[];
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      handler.resolve(Response(requestOptions: options, data: {'items': rows}));
    }));
    await tester.pumpWidget(wrap(const DiningDirectoryScreen()));
    await tester.pumpAndSettle();
    expect(find.text('No eligible businesses found'), findsOneWidget);
    rows = [{'businessId': 'cafe', 'branchId': 'branch', 'name': 'New Cafe', 'businessType': 'CAFE', 'address': 'Saved address'}];
    await tester.tap(find.byTooltip('Refresh businesses'));
    await tester.pumpAndSettle();
    expect(find.text('New Cafe'), findsOneWidget);
  });
  testWidgets('both business types use saved locality; category filter and selection preserve business and branch', (tester) async {
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      requests.add(options);
      handler.resolve(Response(requestOptions: options, data: {'items': [
        {'businessId': 'cafe-id', 'branchId': 'cafe-branch', 'name': 'Test Café', 'businessType': 'CAFE', 'address': 'Café Lane', 'city': 'City', 'lane': 'Café Lane', 'latitude': null, 'longitude': null},
        {'businessId': 'restaurant-id', 'branchId': 'restaurant-branch', 'name': 'Test Restaurant', 'businessType': 'RESTAURANT', 'address': 'Restaurant Lane', 'city': 'City', 'lane': 'Restaurant Lane', 'latitude': 20.3, 'longitude': 85.8},
      ]}));
    }));
    final router = GoRouter(routes: [GoRoute(path: '/', builder: (_, __) => const DiningDirectoryScreen()), GoRoute(path: '/explore/business/:id', builder: (_, state) => Text('${state.pathParameters['id']}/${state.uri.queryParameters['branchId']}'))]);
    await tester.pumpWidget(ProviderScope(overrides: [diningApiProvider.overrideWithValue(api)], child: MaterialApp.router(routerConfig: router)));
    await tester.pumpAndSettle();
    expect(find.text('Test Café'), findsOneWidget); expect(find.text('Test Restaurant'), findsOneWidget);
    expect(find.textContaining('Map location unavailable'), findsOneWidget);
    await tester.tap(find.text('Restaurants')); await tester.pumpAndSettle();
    expect(find.text('Test Café'), findsNothing);
    await tester.tap(find.text('Test Restaurant')); await tester.pumpAndSettle();
    expect(find.text('restaurant-id/restaurant-branch'), findsOneWidget);
  });
  testWidgets('resolved menu, unavailable item, cart selection and panel refresh use current server data', (tester) async {
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) { requests.add(options); handler.resolve(Response(requestOptions: options, data: menu)); }));
    await tester.pumpWidget(wrap(const DiningMenuScreen(businessId: 'cafe-id', branchId: 'branch-id', tableId: 'table-id')));
    await tester.pumpAndSettle();
    expect(requests.single.path, '/customer/dining/resolve');
    expect(requests.single.queryParameters['tableId'], 'table-id');
    expect(find.text('Coffee'), findsOneWidget); expect(find.textContaining('Unavailable'), findsOneWidget);
    final add = find.widgetWithIcon(IconButton, Icons.add);
    expect(tester.widget<IconButton>(add.at(1)).onPressed, isNull);
    await tester.tap(add.first); await tester.pumpAndSettle();
    expect(find.textContaining('Review order · ₹125.00'), findsOneWidget);
    menu = {...menu, 'items': [{'id': 'coffee', 'name': 'Panel Updated Coffee', 'category': 'Drinks', 'price': 150, 'isAvailable': true}]};
    await tester.tap(find.byIcon(Icons.refresh)); await tester.pumpAndSettle();
    expect(find.text('Panel Updated Coffee'), findsOneWidget); expect(find.text('Coffee'), findsNothing);
    expect(find.textContaining('Review order · ₹0.00'), findsOneWidget);
  });
  testWidgets('network failure retries the identical payload/key and confirms authoritative total and status', (tester) async {
    var submits = 0;
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      requests.add(options);
      if (options.method == 'POST') {
        submits++;
        if (submits == 1) { handler.reject(DioException(requestOptions: options, type: DioExceptionType.connectionError)); return; }
        handler.resolve(Response(requestOptions: options, data: {'id': 'order-id'})); return;
      }
      handler.resolve(Response(requestOptions: options, data: {'id': 'order-id', 'orderNumber': 'Order-1', 'tableNumber': 'Table 1', 'status': 'SERVED', 'grandTotal': 255, 'items': [{'menuItem': {'name': 'Coffee'}, 'quantity': 2}]}));
    }));
    await tester.pumpWidget(wrap(DiningCheckoutScreen(menu: menu, items: const [{'id': 'coffee', 'name': 'Coffee', 'price': 125, 'quantity': 2}])));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Submit order')); await tester.pumpAndSettle();
    expect(find.textContaining('Connection unavailable'), findsOneWidget);
    await tester.pumpWidget(const SizedBox()); await tester.pumpAndSettle();
    await tester.pumpWidget(wrap(DiningCheckoutScreen(menu: menu, items: const [{'id': 'cake', 'name': 'Different selection', 'price': 80, 'quantity': 1}])));
    await tester.pumpAndSettle();
    expect(find.textContaining('An earlier order is awaiting confirmation'), findsOneWidget);
    expect(find.text('Coffee × 2'), findsOneWidget);
    await tester.tap(find.text('Retry confirmation')); await tester.pumpAndSettle();
    final posts = requests.where((r) => r.method == 'POST').toList();
    expect(posts.length, 2); expect(posts[0].headers['Idempotency-Key'], posts[1].headers['Idempotency-Key']);
    expect(posts[0].data, posts[1].data);
    expect(posts[0].data, {'businessId': 'cafe-id', 'branchId': 'branch-id', 'tableId': 'table-id', 'items': [{'variantId': 'coffee', 'quantity': 2}]});
    expect(find.text('Total: ₹255.00'), findsOneWidget); expect(find.textContaining('SERVED'), findsOneWidget);
  });
  testWidgets('staff status changes replace the customer status during polling', (tester) async {
    var status = 'PREPARING';
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) => handler.resolve(Response(requestOptions: options, data: {'orderNumber': 'Order-1', 'tableNumber': 'Table 1', 'status': status, 'grandTotal': 250, 'items': []}))));
    await tester.pumpWidget(wrap(const DiningTrackingScreen(orderId: 'order-id')));
    await tester.pumpAndSettle(); expect(find.textContaining('PREPARING'), findsOneWidget);
    status = 'READY'; await tester.pump(const Duration(seconds: 3)); await tester.pumpAndSettle();
    expect(find.textContaining('READY'), findsOneWidget);
    status = 'SERVED'; await tester.pump(const Duration(seconds: 3)); await tester.pumpAndSettle();
    expect(find.textContaining('SERVED'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('invalid business or QR displays failure instead of another business menu', (tester) async {
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) => handler.reject(DioException(requestOptions: options, response: Response(requestOptions: options, statusCode: 404, data: {'message': 'Table QR code is inactive or invalid'}), type: DioExceptionType.badResponse))));
    await tester.pumpWidget(wrap(const DiningMenuScreen(businessId: 'wrong', branchId: 'wrong', tableId: 'wrong')));
    await tester.pumpAndSettle();
    expect(find.text('Table QR code is inactive or invalid'), findsOneWidget);
    expect(find.text('Coffee'), findsNothing);
    expect(find.text('Retry'), findsOneWidget);
  });
  testWidgets('default app routes resolve table deep links with business and branch intact', (tester) async {
    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) { requests.add(options); handler.resolve(Response(requestOptions: options, data: menu)); }));
    final router = createRouter(initialLocation: '/order?businessId=cafe-id&branchId=branch-id&tableId=table-id', superapp: true);
    addTearDown(router.dispose);
    await tester.pumpWidget(ProviderScope(overrides: [diningApiProvider.overrideWithValue(api)], child: MaterialApp.router(routerConfig: router)));
    await tester.pumpAndSettle();
    expect(find.text('Ordering for Table 1'), findsOneWidget);
    expect(requests.single.queryParameters, {'businessId': 'cafe-id', 'branchId': 'branch-id', 'tableId': 'table-id'});
  });
  testWidgets('guest checkout requires backend sign-in before order submission', (tester) async {
    api.accessToken = null;
    await tester.pumpWidget(wrap(DiningCheckoutScreen(menu: menu, items: const [{'id': 'coffee', 'name': 'Coffee', 'price': 125, 'quantity': 1}])));
    await tester.pumpAndSettle();
    expect(find.text('Sign in to place order'), findsOneWidget);
    expect(find.text('Submit order'), findsNothing);
    expect(requests, isEmpty);
  });
}
