import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/product_switch_widgets.dart';

void main() {
  const sampleProduct = SwitchProduct(
    id: 'prod-1',
    businessId: 'biz-1',
    businessName: 'Pure Roast Café',
    categoryId: 'cat-1',
    categoryName: 'Healthier Snacks',
    name: 'Ragi Millet Cookies',
    description: 'Crispy stone-ground ragi cookies',
    thumbUrl: '',
    galleryImages: [],
    price: 120,
    mrp: 150,
    unit: 'pack',
  );

  const sampleStory = SwitchStory(
    headline: 'TO HEALTHIER MUNCHIES',
    cons: ['Refined maida', 'Palm oil'],
    pros: ['100% Whole Ragi', 'Cold-pressed coconut oil'],
  );

  testWidgets('SwitchCompareCard renders headline, cons, pros, and accessibility labels', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: SizedBox(
            height: 360,
            child: SwitchCompareCard(product: sampleProduct, story: sampleStory),
          ),
        ),
      ),
    );

    expect(find.text('TO HEALTHIER MUNCHIES'), findsOneWidget);
    expect(find.text('Refined maida'), findsOneWidget);
    expect(find.text('100% Whole Ragi'), findsOneWidget);
    expect(find.bySemanticsLabel('What it has today: Refined maida, Palm oil'), findsOneWidget);
    expect(find.bySemanticsLabel('Why switch: 100% Whole Ragi, Cold-pressed coconut oil'), findsOneWidget);
  });

  testWidgets('ProductHeroCarousel places SwitchCompareCard as first slide when story is non-null', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ProductHeroCarousel(product: sampleProduct, switchStory: sampleStory),
        ),
      ),
    );
    expect(find.byType(SwitchCompareCard), findsOneWidget);

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ProductHeroCarousel(product: sampleProduct, switchStory: null),
        ),
      ),
    );
    expect(find.byType(SwitchCompareCard), findsNothing);
  });

  testWidgets('ProductSwitchDock hides when alternatives is empty and invokes onSelect when tapped', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ProductSwitchDock(
            alternatives: const [],
            activeProductId: 'prod-1',
            onSelect: (_) {},
          ),
        ),
      ),
    );
    expect(find.textContaining('alternative'), findsNothing);

    SwitchAlternative? tapped;
    const alts = [
      SwitchAlternative(
        id: 'alt-1',
        name: 'Oats Bites',
        thumbUrl: '',
        price: 140,
        mrp: 160,
        unit: 'pack',
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ProductSwitchDock(
            alternatives: alts,
            activeProductId: 'prod-1',
            onSelect: (a) => tapped = a,
          ),
        ),
      ),
    );

    expect(find.bySemanticsLabel('Alternative product: Oats Bites, price ₹140'), findsOneWidget);
    await tester.tap(find.text('Oats Bites'));
    expect(tapped?.id, 'alt-1');
  });
}
