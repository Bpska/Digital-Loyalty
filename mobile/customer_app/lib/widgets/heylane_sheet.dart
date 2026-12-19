import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';

/// HeyLane Bottom Sheet:
/// - Radius 28 top, 36×5 handle, padding 20.
/// - Supports modal presentations with detents.
class HeyLaneSheet extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const HeyLaneSheet({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20.0),
  });

  static Future<T?> show<T>({
    required BuildContext context,
    required WidgetBuilder builder,
    bool isScrollControlled = true,
    bool useRootNavigator = false,
  }) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: isScrollControlled,
      useSafeArea: true,
      useRootNavigator: useRootNavigator,
      backgroundColor: Colors.transparent,
      builder: (ctx) => HeyLaneSheet(child: builder(ctx)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.sheetTop,
      ),
      child: Padding(
        padding: EdgeInsets.only(
          bottom: ResponsiveLayout.keyboardInset(context),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const SizedBox(height: 12),
              // 36 × 5 Handle
              Container(
                width: 36,
                height: 5,
                decoration: BoxDecoration(
                  color: context.heyLane.track,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
              ),
              const SizedBox(height: 8),
              Flexible(
                child: Padding(padding: padding, child: child),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
