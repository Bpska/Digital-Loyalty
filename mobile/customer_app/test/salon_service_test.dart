import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';
import 'package:scanloyal_customer/features/salon/presentation/salon_service_suite.dart';
import 'package:scanloyal_customer/screens/place/salon_services_screen.dart';

void main() {
  testWidgets('service catalog fits long names and both prices at large text sizes', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 720);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(1.5)),
          child: child!,
        ),
        home: const SalonServicesScreen(
          businessId: 'business-a',
          businessName: 'Sample Salon',
          initialServices: [
            {
              'id': 'service-a',
              'name': 'Signature scalp and hair treatment',
              'category': 'Treatments',
              'durationMinutes': 75,
              'price': 4500,
              'offerPrice': 3600,
            },
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Signature scalp and hair treatment'), findsOneWidget);
    expect(find.text('75 min'), findsOneWidget);
    expect(find.text('₹4500'), findsOneWidget);
    expect(find.text('₹3600'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  test(
    'loads service media, manual duration and standard GST total from API',
    () {
      final service = SalonServiceModel.fromJson({
        'id': 'haircut',
        'name': 'Signature haircut',
        'price': 500,
        'payableAmount': 590,
        'offerPrice': 1,
        'durationMinutes': 37,
        'includedItems': ['Hair wash'],
        'media': [
          {
            'url': '/uploads/salon-services/business-a/photo.png',
            'kind': 'IMAGE',
          },
          {
            'url': '/uploads/salon-services/business-a/video.mp4',
            'kind': 'VIDEO',
          },
        ],
      });
      expect(service.price, 590);
      expect(service.durationMinutes, 37);
      expect(service.media.map((e) => e.kind), ['IMAGE', 'VIDEO']);
      expect(service.includedItems, ['Hair wash']);
      expect(SalonServiceModel.fromJson({'media': null}).media, isEmpty);
    },
  );

  testWidgets('shows backend services and opens the existing booking chat', (
    tester,
  ) async {
    var enquiries = 0;
    var loads = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: SalonServiceSuite(
              businessId: 'business-a',
              onEnquire: () => enquiries++,
              loader: (id) async {
                expect(id, 'business-a');
                loads++;
                return [
                  SalonServiceModel.fromJson({
                    'id': 'haircut',
                    'name': 'Signature haircut',
                    'price': 500,
                    'durationMinutes': 37,
                  }),
                ];
              },
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Signature haircut'), findsOneWidget);
    expect(find.text('37 min'), findsOneWidget);
    expect(find.text('₹500.00'), findsOneWidget);
    await tester.tap(find.text('Message to book'));
    expect(enquiries, 1);
    await tester.tap(find.byTooltip('Refresh services'));
    await tester.pumpAndSettle();
    expect(loads, 2);
    expect(tester.takeException(), isNull);
  });

  testWidgets('allows retry after API failure and shows real empty state', (
    tester,
  ) async {
    var attempts = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SalonServiceSuite(
            businessId: 'business-a',
            onEnquire: () {},
            loader: (_) async {
              if (++attempts == 1) throw Exception('offline');
              return [];
            },
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Unable to load services.'), findsOneWidget);
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('No services available right now.'), findsOneWidget);
    expect(attempts, 2);
  });
}
