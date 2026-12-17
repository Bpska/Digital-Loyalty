import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

class MoneyText extends StatelessWidget {
  const MoneyText({
    super.key,
    required this.amount,
    this.style,
    this.color,
    this.fontSize,
    this.fontWeight = FontWeight.w700,
    this.showDecimals = true,
    this.prefix = '₹',
    this.suffix,
  });

  final num amount;
  final TextStyle? style;
  final Color? color;
  final double? fontSize;
  final FontWeight fontWeight;
  final bool showDecimals;
  final String prefix;
  final String? suffix;

  String _formatAmount(num value) {
    final format = NumberFormat.currency(
      locale: 'en_IN',
      symbol: '',
      decimalDigits: showDecimals ? (value % 1 == 0 ? 0 : 2) : 0,
    );
    return format.format(value).trim();
  }

  @override
  Widget build(BuildContext context) {
    final defaultStyle = style ??
        AppTypography.currencyMedium(
          color: color ?? Theme.of(context).colorScheme.onSurface,
        ).copyWith(
          fontSize: fontSize,
          fontWeight: fontWeight,
        );

    final formatted = '$prefix${_formatAmount(amount)}${suffix != null ? ' $suffix' : ''}';

    return Semantics(
      label: 'Amount: $formatted',
      child: Text(
        formatted,
        style: defaultStyle,
      ),
    );
  }
}
