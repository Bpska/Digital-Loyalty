// ignore: deprecated_member_use
import 'package:flutter/material.dart';

/// Every new banner enters from the left; the previous one exits to the right.
/// The transition has no scroll position to rewind when the image index wraps.
class ForwardBannerSlide extends StatelessWidget {
  const ForwardBannerSlide({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) => ClipRect(
    child: AnimatedSwitcher(
      duration: const Duration(milliseconds: 350),
      switchInCurve: Curves.easeInOut,
      switchOutCurve: Curves.easeInOut,
      layoutBuilder: (current, previous) => Stack(
        fit: StackFit.expand,
        children: [...previous, if (current != null) current],
      ),
      transitionBuilder: (child, animation) => AnimatedBuilder(
        animation: animation,
        child: child,
        builder: (context, child) => FractionalTranslation(
          translation: Offset(
            animation.status == AnimationStatus.reverse
                ? 1 - animation.value
                : animation.value - 1,
            0,
          ),
          child: child,
        ),
      ),
      child: child,
    ),
  );
}
