import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/ordering/domain/menu_nutrition.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_nutrition_section.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';

void main() {
  final data = {
    'basis': 'PER_SERVING',
    'nutrients': [
      {'key': 'protein', 'amount': 6.25, 'unit': 'g'},
      {'key': 'transFat', 'amount': 0, 'unit': 'g'},
      {'key': 'vitamins', 'name': 'Vitamin C', 'amount': 12, 'unit': 'mg'},
    ],
  };
  test(
    'parses selected nutrients and explicit zero without inventing missing values',
    () {
      final nutrition = MenuNutrition.fromJson(data)!;
      expect(nutrition.nutrients.length, 3);
      expect(nutrition.nutrients[0].displayValue, '6.25 g');
      expect(nutrition.nutrients[1].displayValue, '0 g');
      expect(nutrition.nutrients[2].displayName, 'Vitamin C');
      expect(MenuNutrition.fromJson(null), isNull);
      expect(
        MenuNutrition.fromJson({
          'basis': 'PER_SERVING',
          'nutrients': [
            {'key': 'sugar', 'amount': null, 'unit': 'g'},
          ],
        }),
        isNull,
      );
      expect(
        SwitchProduct.fromJson({
          'id': 'item',
          'nutrition': data,
        }).nutrition?.nutrients.length,
        3,
      );
    },
  );
  testWidgets(
    'item details show selected amounts, units and serving basis on a narrow screen',
    (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 280,
                child: MenuNutritionSection(
                  nutrition: MenuNutrition.fromJson(data),
                  servingSize: '180 ml',
                ),
              ),
            ),
          ),
        ),
      );
      expect(find.text('Nutrition information'), findsOneWidget);
      expect(find.text('Per serving · 180 ml'), findsOneWidget);
      expect(find.text('Protein'), findsOneWidget);
      expect(find.text('6.25 g'), findsOneWidget);
      expect(find.text('Vitamin C'), findsOneWidget);
      expect(find.text('12 mg'), findsOneWidget);
      expect(find.text('Sugar'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('unconfigured nutrition stays hidden', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: MenuNutritionSection(nutrition: null)),
      ),
    );
    expect(find.text('Nutrition information'), findsNothing);
  });
}
