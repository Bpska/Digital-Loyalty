import 'dart:math' as math;

import 'package:scanloyal_customer/core/theme/flutter_material.dart';

abstract final class ResponsiveLayout {
  static const double minTouchTarget = 48;
  static const double maxFeedWidth = 840;
  static const double maxFormWidth = 560;

  static double sidePadding(double width) => width < 360 ? 12 : 20;

  static int columns(
    BoxConstraints constraints, {
    required double minItemWidth,
    required double gap,
    required int maxColumns,
  }) {
    if (!constraints.hasBoundedWidth) return 1;
    return ((constraints.maxWidth + gap) / (minItemWidth + gap)).floor().clamp(
      1,
      maxColumns,
    );
  }

  static double keyboardInset(BuildContext context) =>
      MediaQuery.viewInsetsOf(context).bottom;

  static double navigationSafeBottom(BuildContext context) {
    final padding = MediaQuery.viewPaddingOf(context).bottom;
    return math.max(8, padding);
  }
}

/// Caps content while leaving the surrounding route background full width.
class ResponsiveContent extends StatelessWidget {
  const ResponsiveContent({
    super.key,
    required this.child,
    this.maxWidth = ResponsiveLayout.maxFeedWidth,
  });

  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.topCenter,
    child: ConstrainedBox(
      constraints: BoxConstraints(maxWidth: maxWidth),
      child: child,
    ),
  );
}

/// Keeps short forms centered while allowing every control to scroll in a
/// short window or above the keyboard.
class ResponsiveFormScroll extends StatelessWidget {
  const ResponsiveFormScroll({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
  });

  final Widget child;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => ResponsiveContent(
    maxWidth: ResponsiveLayout.maxFormWidth,
    child: LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        padding: padding,
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        child: ConstrainedBox(
          constraints: BoxConstraints(
            minHeight: math.max(0, constraints.maxHeight - padding.vertical),
          ),
          child: child,
        ),
      ),
    ),
  );
}

/// Routes inside the tab shell already have space reserved for navigation.
class TabContentViewport extends InheritedWidget {
  const TabContentViewport({super.key, required super.child});

  static bool contains(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<TabContentViewport>() != null;

  static double bottomGap(BuildContext context, double standalone) =>
      contains(context) ? 16 : standalone;

  @override
  bool updateShouldNotify(TabContentViewport oldWidget) => false;
}
