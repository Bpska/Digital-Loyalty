import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/ordering/domain/menu_nutrition.dart';

class MenuNutritionSection extends StatelessWidget {
  const MenuNutritionSection({
    required this.nutrition,
    this.servingSize = '',
    super.key,
  });
  final MenuNutrition? nutrition;
  final String servingSize;

  @override
  Widget build(BuildContext context) {
    final info = nutrition;
    if (info == null || info.nutrients.isEmpty) return const SizedBox.shrink();
    final basis = info.basis == 'PER_SERVING' && servingSize.trim().isNotEmpty
        ? '${info.basisLabel} · ${servingSize.trim()}'
        : info.basisLabel;
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Nutrition information',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: Color(0xFF293347),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            basis,
            style: const TextStyle(fontSize: 12, color: Color(0xFF697181)),
          ),
          const SizedBox(height: 8),
          for (final nutrient in info.nutrients)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      nutrient.displayName,
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFF475569),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Flexible(
                    child: Text(
                      nutrient.displayValue,
                      textAlign: TextAlign.right,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF293347),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 4),
          const Text(
            'Provided by the business',
            style: TextStyle(fontSize: 10, color: Color(0xFF697181)),
          ),
        ],
      ),
    );
  }
}
