import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'dart:convert';
import 'dart:ui' as ui;
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_motion_browser.dart';

void main() {
  for (final (width, textScale) in [(320.0, 1.5), (768.0, 1.0)]) {
    testWidgets('menu stays readable at width $width and text scale $textScale', (
      tester,
    ) async {
      tester.view.physicalSize = Size(width, 860);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final cart = <String, int>{};
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(textScale)),
            child: child!,
          ),
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, update) => MenuMotionBrowser(
                items: const [
                  {'id': 'a', 'name': 'House special roasted coffee', 'categoryName': 'Drinks', 'price': 145},
                  {'id': 'b', 'name': 'Cold chocolate with oat milk', 'categoryName': 'Drinks', 'price': 225},
                ],
                quantities: cart,
                onAdd: (id) => update(() => cart[id] = 1),
                onRemove: (id) => update(() => cart.remove(id)),
                onDetails: (_) {},
                onRefresh: () async {},
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final first = find.text('House special roasted coffee');
      final second = find.text('Cold chocolate with oat milk');
      expect(tester.widget<Text>(first).style?.fontSize, greaterThanOrEqualTo(17));
      if (width == 320) {
        expect(tester.getTopLeft(second).dx, tester.getTopLeft(first).dx);
        expect(tester.getTopLeft(second).dy, greaterThan(tester.getTopLeft(first).dy));
      } else {
        expect(tester.getTopLeft(second).dx, greaterThan(tester.getTopLeft(first).dx));
      }
      final add = find.byTooltip('Add House special roasted coffee');
      await tester.ensureVisible(add);
      await tester.tap(add);
      await tester.pumpAndSettle();
      expect(cart['a'], 1);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets(
    'scroll expands the card and pulling down at the top collapses it with cart intact',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final cart = <String, int>{};
      final items = [
        {
          'id': 'coffee',
          'name': 'Coffee',
          'category': 'Drinks',
          'price': 100,
          'sellingPrice': 120,
          'discountedPrice': 100,
          'servingSize': '180 ml',
          'description': List.filled(30, 'Owner description.').join(' '),
          'ingredients': ['Coffee', 'Milk'],
        },
        {
          'id': 'tea',
          'name': 'Tea',
          'category': 'Drinks',
          'price': 60,
          'sellingPrice': 80,
          'discountedPrice': 60,
          'servingSize': '200 ml',
          'foodPreference': 'Vegetarian',
          'description': List.filled(25, 'Saved tea description.').join(' '),
        },
      ];
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (_, update) => MenuMotionBrowser(
                items: items,
                quantities: cart,
                onAdd: (id) => update(() => cart[id] = (cart[id] ?? 0) + 1),
                onRemove: (id) => update(() => cart.remove(id)),
                onDetails: (_) {},
                onRefresh: () async {},
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Coffee'));
      await tester.pumpAndSettle();
      await tester.drag(
        find.byType(CustomScrollView).hitTestable().first,
        const Offset(0, -150),
      );
      await tester.pumpAndSettle();
      final close = find.byTooltip('Close item details');
      expect(close, findsOneWidget);
      final fullPage = find
          .ancestor(of: close, matching: find.byType(Scaffold))
          .first;
      expect(tester.getSize(fullPage), const Size(390, 844));
      await tester.tap(find.text('ADD +').hitTestable().last);
      await tester.pumpAndSettle();
      expect(cart['coffee'], 1);
      final vertical = find
          .descendant(of: fullPage, matching: find.byType(Scrollable))
          .first;
      final detailScroll = find
          .descendant(of: fullPage, matching: find.byType(CustomScrollView))
          .first;
      await tester.drag(detailScroll, const Offset(0, -200));
      await tester.pumpAndSettle();
      await tester.drag(detailScroll, const Offset(0, 70));
      await tester.pumpAndSettle();
      expect(
        close,
        findsOneWidget,
      ); // Ordinary downward reading stays full-screen.
      await tester.scrollUntilVisible(
        find.text('Similar dishes'),
        280,
        scrollable: vertical,
      );
      await tester.pumpAndSettle();
      final relatedTea = find.byKey(const ValueKey('related-item-tea'));
      expect(
        find.descendant(of: relatedTea, matching: find.text('Original Price')),
        findsNothing,
      );
      expect(
        find.descendant(of: relatedTea, matching: find.text('Discount Price')),
        findsNothing,
      );
      expect(
        find.descendant(of: relatedTea, matching: find.text('25% OFF')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: relatedTea, matching: find.text('200 ml')),
        findsNothing,
      );
      expect(
        find.descendant(of: relatedTea, matching: find.text('Vegetarian')),
        findsNothing,
      );
      final relatedName = find.descendant(
        of: relatedTea,
        matching: find.text('Tea'),
      );
      await tester.scrollUntilVisible(relatedName, 160, scrollable: vertical);
      await tester.pumpAndSettle();
      await tester.tap(relatedName);
      await tester.pumpAndSettle();
      expect(close, findsNothing);
      expect(find.text('2 / 2'), findsOneWidget);
      await tester.tap(find.text('ADD +').hitTestable().last);
      await tester.pumpAndSettle();
      expect(cart['tea'], 1);
      // Related-item taps select a compact card; only scrolling expands it.
      await tester.drag(
        find.byType(CustomScrollView).hitTestable().first,
        const Offset(0, -160),
      );
      await tester.pumpAndSettle();
      expect(close, findsOneWidget);
      final expandedAgain = find
          .ancestor(of: close, matching: find.byType(Scaffold))
          .first;
      final expandedScroll = find
          .descendant(
            of: expandedAgain,
            matching: find.byType(CustomScrollView),
          )
          .first;
      await tester.drag(expandedScroll, const Offset(0, 1000));
      await tester.pumpAndSettle();
      expect(close, findsNothing);
      final compact = find.byType(CustomScrollView).hitTestable().first;
      final compactScrollable = find
          .descendant(of: compact, matching: find.byType(Scrollable))
          .first;
      expect(
        tester.state<ScrollableState>(compactScrollable).position.pixels,
        closeTo(0, .1),
      );
      expect(find.text('2 / 2'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'grid plus adds directly and back closes the viewer without losing the cart',
    (tester) async {
      final cart = <String, int>{};
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (_, update) => MenuMotionBrowser(
                items: const [
                  {
                    'id': 'a',
                    'name': 'Coffee',
                    'price': 120,
                    'mrp': 150,
                    'originalPrice': '150',
                    'servingSize': '180 ml',
                    'itemType': 'Hot drink',
                    'foodPreference': 'Vegan',
                    'ingredients': ['Coffee', 'Oat milk'],
                    'customizations': ['Extra shot'],
                    'description': 'Owner-written description',
                    'availableChannels': ['Dine-in'],
                    'tags': ['Freshly brewed'],
                  },
                ],
                quantities: cart,
                onAdd: (id) => update(() => cart[id] = (cart[id] ?? 0) + 1),
                onRemove: (id) => update(() => cart.remove(id)),
                onDetails: (_) {},
                onRefresh: () async {},
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('20% OFF'), findsOneWidget);
      expect(find.text('Original Price'), findsNothing);
      expect(find.text('Discount Price'), findsNothing);
      expect(find.text('Serving Size'), findsNothing);
      expect(find.text('Food Preference'), findsNothing);
      expect(find.text('Freshly brewed'), findsNothing);
      expect(find.text('180 ml'), findsNothing);
      expect(find.text('Hot drink'), findsNothing);
      expect(find.text('Vegan'), findsNothing);
      expect(find.text('Ingredients: Coffee, Oat milk'), findsNothing);
      expect(find.text('Options: Extra shot'), findsNothing);
      expect(find.text('Owner-written description'), findsNothing);
      await tester.tap(find.byTooltip('Add Coffee'));
      await tester.pumpAndSettle();
      expect(cart['a'], 1);
      expect(find.text('All dishes'), findsNothing);
      await tester.tap(find.text('Coffee'));
      await tester.pumpAndSettle();
      expect(find.text('All dishes'), findsOneWidget);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('All dishes'), findsNothing);
      expect(cart['a'], 1);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'compact prices preserve owner values and descriptions appear only in the viewer',
    (tester) async {
      const description =
          'This is the complete owner description. It includes all preparation details and serving notes without truncation.';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MenuMotionBrowser(
              items: const [
                {
                  'id': 'price-test',
                  'name': 'Owner item',
                  'price': '84',
                  'mrp': 200,
                  'sellingPrice': '100',
                  'discountedPrice': '80',
                  'originalPrice': '105',
                  'description': description,
                  'servingSize': '250 ml',
                  'foodPreference': 'Vegan',
                },
              ],
              quantities: const {},
              onAdd: (_) {},
              onRemove: (_) {},
              onDetails: (_) {},
              onRefresh: () async {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('20% OFF'), findsOneWidget);
      expect(find.text('₹100'), findsOneWidget);
      expect(find.text('₹80'), findsOneWidget);
      expect(find.text('250 ml'), findsNothing);
      expect(find.text('Vegan'), findsNothing);
      expect(find.text(description), findsNothing);
      expect(find.byTooltip('Vegan'), findsOneWidget);
      await tester.tap(find.text('Owner item'));
      await tester.pumpAndSettle();
      expect(find.text('Discount Price'), findsWidgets);
      expect(find.text('20% OFF'), findsWidgets);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'photo swipes change dishes and long details scroll inside the card on small phones',
    (tester) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final photo = await tester.runAsync(() async {
        final recorder = ui.PictureRecorder();
        Canvas(recorder).drawColor(Colors.orange, BlendMode.src);
        final picture = recorder.endRecording();
        final image = await picture.toImage(8, 8);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        image.dispose();
        picture.dispose();
        return 'data:image/png;base64,${base64Encode(bytes!.buffer.asUint8List())}';
      });
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MenuMotionBrowser(
              items: [
                {
                  'id': 'a',
                  'name': 'Coffee',
                  'price': 120,
                  'imageUrl': photo,
                  'description': List.filled(
                    60,
                    'Freshly brewed coffee.',
                  ).join(' '),
                },
                {
                  'id': 'b',
                  'name': 'Sold out dish',
                  'price': 90,
                  'isAvailable': false,
                },
              ],
              quantities: const {},
              onAdd: (_) {},
              onRemove: (_) {},
              onDetails: (_) {},
              onRefresh: () async {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Coffee'));
      await tester.pumpAndSettle();
      await tester.dragFrom(const Offset(230, 170), const Offset(-250, 0));
      await tester.pumpAndSettle();
      expect(find.text('2 / 2'), findsOneWidget);
      expect(find.text('Unavailable'), findsWidgets);
      await tester.tap(find.bySemanticsLabel('Select Coffee'));
      await tester.pumpAndSettle();
      final scroller = find.byType(CustomScrollView).hitTestable().first;
      await tester.drag(scroller, const Offset(0, -350));
      await tester.pumpAndSettle();
      expect(find.text('1 / 2'), findsOneWidget);
      expect(find.text('ADD +').hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'deck swipes, thumbnail selection, grid filters and cart actions stay connected',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final cart = <String, int>{};
      final items = [
        {
          'id': 'a',
          'name': 'Coffee',
          'category': 'Drinks',
          'price': 120,
          'isVeg': true,
        },
        {
          'id': 'b',
          'name': 'Toast',
          'category': 'Food',
          'price': 85,
          'isVeg': true,
        },
        {
          'id': 'c',
          'name': 'Eggs',
          'category': 'Food',
          'price': 95,
          'isVeg': false,
        },
      ];
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, update) => MenuMotionBrowser(
                items: items,
                quantities: cart,
                onAdd: (id) => update(() => cart[id] = (cart[id] ?? 0) + 1),
                onRemove: (id) => update(() => cart.remove(id)),
                onDetails: (_) {},
                onRefresh: () async {},
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Coffee'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('ADD +').first);
      await tester.pumpAndSettle();
      expect(cart['a'], 1);
      await tester.drag(find.byType(PageView).first, const Offset(-330, 0));
      await tester.pumpAndSettle();
      expect(find.text('2 / 3'), findsOneWidget);
      final selectedThumb = find.byKey(const ValueKey('menu-thumb-b'));
      final neighborThumb = find.byKey(const ValueKey('menu-thumb-c'));
      expect(tester.getCenter(selectedThumb).dx, closeTo(195, 1));
      expect(
        tester.getTopLeft(selectedThumb).dy,
        lessThan(tester.getTopLeft(neighborThumb).dy),
      );
      final rail = find.byKey(const ValueKey('five-item-menu-rail'));
      await tester.timedDrag(
        rail,
        const Offset(78, 0),
        const Duration(seconds: 1),
      );
      await tester.pumpAndSettle();
      expect(find.text('1 / 3'), findsOneWidget);
      await tester.timedDrag(
        rail,
        const Offset(-78, 0),
        const Duration(seconds: 1),
      );
      await tester.pumpAndSettle();
      expect(find.text('2 / 3'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Select Eggs'));
      await tester.pumpAndSettle();
      expect(find.text('3 / 3'), findsOneWidget);
      expect(
        tester.getCenter(find.byKey(const ValueKey('menu-thumb-c'))).dx,
        closeTo(195, 1),
      );
      await tester.tap(find.text('All dishes'));
      await tester.pumpAndSettle();
      expect(find.byKey(const PageStorageKey('menu-grid')), findsOneWidget);
      await tester.tap(find.text('Veg'));
      await tester.pumpAndSettle();
      expect(find.text('Eggs'), findsNothing);
      await tester.enterText(find.byType(TextField), 'Toast');
      await tester.pumpAndSettle();
      expect(find.text('Coffee'), findsNothing);
      await tester.tap(find.text('Toast').last);
      await tester.pumpAndSettle();
      expect(find.text('1 / 1'), findsOneWidget);
      await tester.tap(find.text('ADD +').first);
      await tester.pumpAndSettle();
      expect(cart['b'], 1);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'pulling down at the top of the dish story card shrinks back to the menu grid',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final cart = <String, int>{};
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (_, update) => MenuMotionBrowser(
                items: const [
                  {
                    'id': 'coffee',
                    'name': 'Coffee',
                    'category': 'Drinks',
                    'price': 100,
                  },
                  {
                    'id': 'tea',
                    'name': 'Tea',
                    'category': 'Drinks',
                    'price': 60,
                  },
                ],
                quantities: cart,
                onAdd: (id) => update(() => cart[id] = (cart[id] ?? 0) + 1),
                onRemove: (id) => update(() => cart.remove(id)),
                onDetails: (_) {},
                onRefresh: () async {},
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Coffee'));
      await tester.pumpAndSettle();
      expect(find.text('All dishes'), findsOneWidget);

      // Pull down at the top of the dish card -> collapses smoothly back to menu grid.
      await tester.drag(
        find.byType(CustomScrollView).hitTestable().first,
        const Offset(0, 140),
      );
      await tester.pumpAndSettle();
      expect(find.text('All dishes'), findsNothing);
      expect(find.byKey(const PageStorageKey('menu-grid')), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );
}
