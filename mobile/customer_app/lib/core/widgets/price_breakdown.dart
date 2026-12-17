import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/money_text.dart';

class PriceBreakdown extends StatelessWidget {
  const PriceBreakdown({
    super.key,
    required this.baseAmount,
    required this.taxesAmount,
    this.discountAmount = 0,
    this.loyaltyPointsDeduction = 0,
    this.deliveryFee = 0,
    required this.grandTotal,
    this.taxLabel = 'Taxes & GST (18%)',
  });

  final num baseAmount;
  final num taxesAmount;
  final num discountAmount;
  final num loyaltyPointsDeduction;
  final num deliveryFee;
  final num grandTotal;
  final String taxLabel;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      padding: AppSpacing.card,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Bill Summary',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          _buildRow('Item Total', baseAmount),
          if (taxesAmount > 0) ...[
            const SizedBox(height: 6),
            _buildRow(taxLabel, taxesAmount),
          ],
          if (deliveryFee > 0) ...[
            const SizedBox(height: 6),
            _buildRow('Delivery Fee', deliveryFee),
          ],
          if (discountAmount > 0) ...[
            const SizedBox(height: 6),
            _buildRow('Offer Discount', -discountAmount, color: AppColors.offer),
          ],
          if (loyaltyPointsDeduction > 0) ...[
            const SizedBox(height: 6),
            _buildRow('Points Redeemed', -loyaltyPointsDeduction, color: AppColors.loyalty),
          ],
          const SizedBox(height: AppSpacing.md),
          const Divider(height: 1),
          const SizedBox(height: AppSpacing.md),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Grand Total',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              MoneyText(
                amount: grandTotal,
                fontSize: 18,
                color: AppColors.primary,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRow(String label, num amount, {Color? color}) {
    final isNegative = amount < 0;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            color: color ?? AppColors.textMuted,
            fontWeight: FontWeight.w500,
          ),
        ),
        MoneyText(
          amount: amount.abs(),
          prefix: isNegative ? '- ₹' : '₹',
          fontSize: 13,
          color: color ?? AppColors.textPrimary,
          fontWeight: FontWeight.w600,
        ),
      ],
    );
  }
}
