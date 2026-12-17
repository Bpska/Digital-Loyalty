import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_motion.dart';

/// HeyLane Segmented Control:
/// Track: segment #E9E6DC, height 40-44.
/// Selected segment: white pill with soft shadow, animated 240ms standard curve.
class HeyLaneSegmentedControl<T> extends StatelessWidget {
  final List<T> items;
  final T selectedValue;
  final ValueChanged<T> onValueChanged;
  final String Function(T) labelBuilder;

  const HeyLaneSegmentedControl({
    super.key,
    required this.items,
    required this.selectedValue,
    required this.onValueChanged,
    required this.labelBuilder,
  });

  @override
  Widget build(BuildContext context) {
    final selectedIndex = items.indexOf(selectedValue);

    return Container(
      height: 42,
      padding: const EdgeInsets.all(3.0),
      decoration: BoxDecoration(
        color: context.heyLane.segment, // #E9E6DC
        borderRadius: HeyLaneRadius.borderFull,
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final itemWidth = constraints.maxWidth / items.length;

          return Stack(
            children: [
              // Sliding white pill
              AnimatedPositioned(
                duration: HeyLaneMotion.base,
                curve: HeyLaneMotion.standard,
                left: selectedIndex * itemWidth,
                top: 0,
                bottom: 0,
                width: itemWidth,
                child: Container(
                  decoration: BoxDecoration(
                    color: context.heyLane.surface,
                    borderRadius: HeyLaneRadius.borderFull,
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x1A0B3328),
                        offset: Offset(0, 2),
                        blurRadius: 6,
                      ),
                    ],
                  ),
                ),
              ),

              // Segment labels
              Row(
                children: items.map((item) {
                  final isSelected = item == selectedValue;

                  return Expanded(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () {
                        HapticFeedback.lightImpact();
                        onValueChanged(item);
                      },
                      child: Center(
                        child: Text(
                          context.tr(labelBuilder(item)),
                          style: HeyLaneType.label(
                            color: isSelected ? context.heyLane.text : context.heyLane.muted,
                          ).copyWith(
                            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          );
        },
      ),
    );
  }
}
