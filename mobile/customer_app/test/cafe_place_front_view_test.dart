// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/screens/place/cafe_place_front_view.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';

void main() {
  testWidgets('CafePlaceFrontView caps amenities at 6 + popup, places time under Today, removes Menu Highlights, and shows 4 highlights + View all -> Photos', (tester) async {
    tester.view.physicalSize = const Size(360, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final controller = PageController();
    addTearDown(controller.dispose);
    var saves = 0;
    var shares = 0;

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          builder: (context, child) => HeyLaneTheme.readableText(context, child!),
          home: Scaffold(
            body: CafePlaceFrontView(
              businessId: '',
              placeName: 'sibus Caffe',
              categoryLabel: 'Café',
              tagline: 'Coffee, Desserts, Light Bites',
              about: 'Warm sunlit cafe with handcrafted espresso.',
              address: 'Patia, Bhubaneswar, Odisha',
              phone: '+91 98765 43210',
              website: 'https://www.sibuscaffe.in',
              distanceLabel: '450 m away',
              latitude: 20.3659996,
              longitude: 85.7599037,
              isOpen: true,
              openingHours: '7:00 AM – 11:00 PM',
              photos: const [
                'asset:assets/cafe/banner-1.jpg',
                'asset:assets/cafe/banner-2.jpg',
                'asset:assets/cafe/banner-3.jpg',
                'asset:assets/cafe/banner-4.jpg',
                'asset:assets/cafe/banner-1.jpg',
              ],
              highlightImages: const [
                'asset:assets/cafe/banner-1.jpg',
                'asset:assets/cafe/banner-2.jpg',
                'asset:assets/cafe/banner-3.jpg',
                'asset:assets/cafe/banner-4.jpg',
                'asset:assets/cafe/banner-1.jpg',
              ],
              resolvedMedia: const [
                {'url': 'asset:assets/cafe/banner-1.jpg', 'type': 'IMAGE'},
                {'url': 'asset:assets/cafe/banner-2.jpg', 'type': 'IMAGE'},
                {'url': 'asset:assets/cafe/banner-3.jpg', 'type': 'IMAGE'},
                {'url': 'asset:assets/cafe/banner-4.jpg', 'type': 'IMAGE'},
                {'url': 'asset:assets/cafe/banner-1.jpg', 'type': 'IMAGE'},
              ],
              facilities: const [
                'Wi-Fi',
                'Work Friendly',
                'Good for Groups',
                'Veg Options',
                'Parking',
                'Accessible',
                'Pet Friendly',
                'Power Outlets',
              ],
              facilityIcons: const {
                'Wi-Fi': 'wifi',
                'Work Friendly': 'laptop',
                'Good for Groups': 'groups',
                'Veg Options': 'veg',
                'Parking': 'parking',
                'Accessible': 'accessible',
                'Pet Friendly': 'pet',
                'Power Outlets': 'power',
              },
              vibeData: const {'overallScore': 4.8, 'totalReviews': 12},
              loyalty: const {'isActive': true, 'programName': 'Coffee Club', 'userPoints': 120},
              isSaved: false,
              photoPageController: controller,
              currentPhotoIndex: 0,
              onPhotoPageChanged: (_) {},
              onBack: () {},
              onToggleSave: () => saves++,
              onShare: () => shares++,
              onCall: () {},
              onDirections: () {},
              onOpenChat: () {},
              onOpenHoursSheet: () {},
              onOpenMediaGallery: (_) {},
              onOpenFullMap: () {},
              reviewSection: const Text('Reviews Body'),
              highlightsSection: const SizedBox.shrink(),
              policiesSection: const SizedBox.shrink(),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('sibus Caffe'), findsOneWidget);
    expect(tester.widget<Text>(find.text('sibus Caffe')).style?.fontSize, 26);
    expect(tester.widget<Text>(find.text('View Menu')).style?.fontSize, 15);
    expect(find.text('Scan QR'), findsOneWidget);
    expect(find.text('5 photos'), findsOneWidget);
    expect(find.text('Photos (5)'), findsOneWidget);
    expect(find.text('Hours & Days'), findsNothing);
    expect(find.text('Menu Highlights'), findsNothing);
    expect(find.text('Today'), findsOneWidget);
    expect(find.text('7:00 AM – 11:00 PM'), findsWidgets);

    expect(find.byIcon(Icons.bookmark_border_rounded), findsOneWidget);
    expect(find.byIcon(Icons.share_outlined), findsOneWidget);
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.tap(find.text('Share'));
    expect(saves, 1);
    expect(shares, 1);

    // Facilities strip shows up to 6 items; 7th/8th stay inside popup until View all is tapped
    expect(find.text('Wi-Fi'), findsOneWidget);
    expect(find.text('Pet Friendly'), findsNothing);

    final facilitiesList = find.byKey(const ValueKey('profile-amenities'));
    final facilitiesAction = find.descendant(
      of: facilitiesList,
      matching: find.text('View all'),
    );
    await tester.ensureVisible(find.text('Wi-Fi'));
    await tester.scrollUntilVisible(
      facilitiesAction,
      150,
      scrollable: find.descendant(
        of: facilitiesList,
        matching: find.byType(Scrollable),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(facilitiesAction);
    await tester.pumpAndSettle();
    expect(find.text('Facilities & Amenities (8)'), findsOneWidget);
    expect(find.text('Pet Friendly'), findsOneWidget);
    expect(find.text('Power Outlets'), findsOneWidget);

    // Dismiss facilities popup
    await tester.tapAt(const Offset(10, 10));
    await tester.pumpAndSettle();

    // Highlights section displays 4 + View all -> switches to Photos tab
    expect(find.text('Highlights'), findsOneWidget);
    final highlightsAction = find.widgetWithText(TextButton, 'View all');
    await tester.ensureVisible(highlightsAction);
    await tester.pumpAndSettle();
    await tester.tap(highlightsAction);
    await tester.pumpAndSettle();
    expect(find.byType(GridView), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
