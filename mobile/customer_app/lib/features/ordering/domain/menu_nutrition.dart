const nutrientLabels = <String, String>{
  'calories': 'Calories',
  'protein': 'Protein',
  'carbohydrates': 'Carbohydrates',
  'totalFat': 'Total Fat',
  'saturatedFat': 'Saturated Fat',
  'transFat': 'Trans Fat',
  'dietaryFiber': 'Dietary Fiber',
  'sugar': 'Sugar',
  'addedSugar': 'Added Sugar',
  'cholesterol': 'Cholesterol',
  'sodium': 'Sodium',
  'vitamins': 'Vitamins',
  'minerals': 'Minerals',
};

class MenuNutrient {
  const MenuNutrient({
    required this.key,
    required this.label,
    required this.amount,
    required this.unit,
    this.name = '',
  });
  final String key;
  final String label;
  final String name;
  final double amount;
  final String unit;
  String get displayName => name.isEmpty ? label : name;
  String get displayValue =>
      '${amount.toStringAsFixed(4).replaceFirst(RegExp(r'\.?0+$'), '')} $unit';
}

class MenuNutrition {
  const MenuNutrition({required this.basis, required this.nutrients});
  final String basis;
  final List<MenuNutrient> nutrients;
  String get basisLabel => switch (basis) {
    'PER_100_G' => 'Per 100 g',
    'PER_100_ML' => 'Per 100 ml',
    _ => 'Per serving',
  };

  static MenuNutrition? fromJson(dynamic json) {
    if (json is! Map ||
        !['PER_SERVING', 'PER_100_G', 'PER_100_ML'].contains(json['basis']) ||
        json['nutrients'] is! List) {
      return null;
    }
    final values = <MenuNutrient>[];
    final seen = <String>{};
    for (final entry in (json['nutrients'] as List).take(40)) {
      if (entry is! Map) continue;
      final key = entry['key']?.toString() ?? '';
      final label = nutrientLabels[key];
      final amount = entry['amount'] is num
          ? (entry['amount'] as num).toDouble()
          : double.tryParse(entry['amount']?.toString() ?? '');
      final unit = entry['unit'] is String
          ? (entry['unit'] as String).trim()
          : '';
      final named = key == 'vitamins' || key == 'minerals';
      final name = named && entry['name'] is String
          ? (entry['name'] as String).trim()
          : '';
      if (label == null ||
          amount == null ||
          !amount.isFinite ||
          amount < 0 ||
          amount > 10000000 ||
          unit.isEmpty ||
          unit.length > 16 ||
          (named && (name.isEmpty || name.length > 60))) {
        continue;
      }
      if (!seen.add('$key:${name.toLowerCase()}')) continue;
      values.add(
        MenuNutrient(
          key: key,
          label: label,
          name: name,
          amount: amount,
          unit: unit,
        ),
      );
    }
    return values.isEmpty
        ? null
        : MenuNutrition(
            basis: json['basis'] as String,
            nutrients: List.unmodifiable(values),
          );
  }
}
