import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:scanloyal_customer/features/superapp/screens/loyal_customer_chart_screen.dart';

void main() {
  late ApiClient api;

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    api = ApiClient(
      environment: AppEnvironment.dev(),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: Dio(),
    );
    api.dio.interceptors.clear();
    api.accessToken = 'test.jwt.token';

    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      if (options.path.contains('/customer/analytics/loyalty-frequency')) {
        handler.resolve(Response(
          requestOptions: options,
          data: {
            'businessId': 'masala-brew',
            'businessName': 'Masala & Brew Artisanal Kitchen',
            'timeRange': options.queryParameters['timeRange'] ?? '90d',
            'summary': {
              'totalCustomers': 1248,
              'repeatCustomers': 854,
              'repeatRate': 68.4,
              'avgVisitsPerCustomer': 3.8,
              'avgDaysBetweenVisits': 5.2,
              'totalVisits': 4742,
            },
            'frequencyDistribution': [
              {
                'bucket': '1 Visit',
                'label': '1st Visit (New Guests)',
                'description': 'Discovered your place recently',
                'count': 394,
                'percentage': 31.6,
                'color': '#3B82F6',
                'badge': 'New Guest',
                'avgSpend': 450,
              },
              {
                'bucket': '2-3 Visits',
                'label': '2-3 Visits (Returning)',
                'description': 'Enjoyed 1st trip, came back',
                'count': 420,
                'percentage': 33.7,
                'color': '#10B981',
                'badge': 'Returning',
                'avgSpend': 1120,
              },
              {
                'bucket': '4-6 Visits',
                'label': '4-6 Visits (Frequent Regulars)',
                'description': 'Weekly or bi-weekly patrons',
                'count': 268,
                'percentage': 21.5,
                'color': '#F59E0B',
                'badge': 'Regulars',
                'avgSpend': 2680,
              },
              {
                'bucket': '7-10 Visits',
                'label': '7-10 Visits (Loyalists)',
                'description': 'Strong community advocates',
                'count': 112,
                'percentage': 9.0,
                'color': '#8B5CF6',
                'badge': 'Loyalists',
                'avgSpend': 5400,
              },
              {
                'bucket': '10+ Visits',
                'label': '10+ Visits (VIP Champions)',
                'description': 'Top brand ambassadors',
                'count': 54,
                'percentage': 4.3,
                'color': '#EC4899',
                'badge': 'VIP Champion',
                'avgSpend': 14200,
              },
            ],
            'velocityTimeline': [
              {'period': 'Mon', 'newVisits': 18, 'repeatVisits': 42, 'total': 60},
              {'period': 'Tue', 'newVisits': 22, 'repeatVisits': 49, 'total': 71},
              {'period': 'Wed', 'newVisits': 25, 'repeatVisits': 58, 'total': 83},
              {'period': 'Thu', 'newVisits': 28, 'repeatVisits': 64, 'total': 92},
              {'period': 'Fri', 'newVisits': 44, 'repeatVisits': 92, 'total': 136},
              {'period': 'Sat', 'newVisits': 58, 'repeatVisits': 114, 'total': 172},
              {'period': 'Sun', 'newVisits': 51, 'repeatVisits': 108, 'total': 159},
            ],
            'topLoyalCustomers': [
              {
                'id': 'cust-01',
                'name': 'Dr. Ramesh Verma',
                'phone': '+91 98*** **412',
                'visits': 16,
                'tier': 'Platinum VIP',
                'totalSpend': 28450,
                'lastVisit': 'Yesterday, 7:30 PM',
                'favoriteItem': 'Chef\'s Special Biryani & Cold Brew',
              },
              {
                'id': 'cust-02',
                'name': 'Pooja Sundaram',
                'phone': '+91 97*** **884',
                'visits': 14,
                'tier': 'Gold Loyalist',
                'totalSpend': 21200,
                'lastVisit': '2 days ago',
                'favoriteItem': 'Avocado Sourdough & Flat White',
              },
            ],
          },
        ));
        return;
      }
      handler.next(options);
    }));
  });

  Widget buildTestableWidget(Widget child) {
    return ProviderScope(
      overrides: [
        diningApiProvider.overrideWithValue(api),
      ],
      child: MaterialApp(
        home: child,
      ),
    );
  }

  testWidgets('LoyalCustomerChartScreen renders summary KPIs and visit frequency distribution', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(buildTestableWidget(
      const LoyalCustomerChartScreen(
        businessId: 'masala-brew',
        businessName: 'Masala & Brew Kitchen',
      ),
    ));
    await tester.pumpAndSettle();

    // Verify Title & Subtitle
    expect(find.text('Loyal Customer Chart™'), findsOneWidget);
    expect(find.text('Masala & Brew Kitchen'), findsOneWidget);

    // Verify KPI Cards
    expect(find.text('Customer Visit Summary'), findsOneWidget);
    expect(find.text('Total Guests'), findsOneWidget);
    expect(find.text('1248'), findsOneWidget);
    expect(find.text('Repeat Rate'), findsOneWidget);
    expect(find.text('68.4%'), findsOneWidget);
    expect(find.text('Avg Visits / Guest'), findsOneWidget);
    expect(find.text('3.8x'), findsOneWidget);
    expect(find.text('Return Velocity'), findsOneWidget);
    expect(find.text('5.2d'), findsOneWidget);

    // Verify Frequency Tab content
    expect(find.text('Customer Visit Frequency'), findsOneWidget);
    expect(find.text('How many times customers visit this place'), findsOneWidget);
    expect(find.text('1st Visit (New Guests)'), findsOneWidget);
    expect(find.text('2-3 Visits (Returning)'), findsOneWidget);
    expect(find.text('4-6 Visits (Frequent Regulars)'), findsOneWidget);
    expect(find.text('7-10 Visits (Loyalists)'), findsOneWidget);
    expect(find.text('10+ Visits (VIP Champions)'), findsOneWidget);

    // Verify bucket guest counts and percentages
    expect(find.text('394 guests (31.6%)'), findsOneWidget);
    expect(find.text('420 guests (33.7%)'), findsOneWidget);
    expect(find.text('54 guests (4.3%)'), findsOneWidget);
  });

  testWidgets('LoyalCustomerChartScreen switches tabs between Frequency, Velocity, and Top Regulars', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(buildTestableWidget(
      const LoyalCustomerChartScreen(
        businessId: 'masala-brew',
        businessName: 'Masala & Brew Kitchen',
      ),
    ));
    await tester.pumpAndSettle();

    // Switch to Tab 1: Weekly Velocity
    await tester.tap(find.text('Weekly Velocity'));
    await tester.pumpAndSettle();

    expect(find.text('Repeat Visit Velocity'), findsOneWidget);
    expect(find.text('Repeat visits vs first-timers across the week'), findsOneWidget);
    expect(find.text('Mon'), findsOneWidget);
    expect(find.text('Sat'), findsOneWidget);
    expect(find.textContaining('Peak Repeat Day'), findsOneWidget);

    // Switch to Tab 2: Top Regulars
    await tester.tap(find.text('Top Regulars'));
    await tester.pumpAndSettle();

    expect(find.text('Top Loyal Customers Leaderboard'), findsOneWidget);
    expect(find.text('Exact number of times your most loyal guests have visited'), findsOneWidget);
    expect(find.text('Dr. Ramesh Verma'), findsOneWidget);
    expect(find.text('🔥 16 visits'), findsOneWidget);
    expect(find.text('Pooja Sundaram'), findsOneWidget);
    expect(find.text('🔥 14 visits'), findsOneWidget);
  });

  testWidgets('LoyalCustomerChartScreen switches time ranges and triggers perk action', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(buildTestableWidget(
      const LoyalCustomerChartScreen(
        businessId: 'masala-brew',
        businessName: 'Masala & Brew Kitchen',
      ),
    ));
    await tester.pumpAndSettle();

    // Tap '30 Days'
    await tester.tap(find.text('30 Days'));
    await tester.pumpAndSettle();

    // Tap '7 Days'
    await tester.tap(find.text('7 Days'));
    await tester.pumpAndSettle();

    // Scroll to action banner
    await tester.scrollUntilVisible(find.text('Reward Returning Regulars'), 300);
    await tester.tap(find.text('Reward Returning Regulars'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Loyalty perk scheduled for 4+ frequent visitors!'), findsOneWidget);
  });
}

