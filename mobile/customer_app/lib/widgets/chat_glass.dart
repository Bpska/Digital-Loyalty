import 'dart:ui' show ImageFilter;

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';

const chatInk = Color(0xFF123B32);
const chatGreen = Color(0xFF007F65);

extension ChatAppearance on BuildContext {
  Color get chatText => heyLane.adaptive(chatInk, HeyLaneAppearance.darkText);
  Color get chatAccent => heyLane.adaptive(chatGreen, HeyLaneAppearance.darkAccent);
}

class ChatGlass extends StatelessWidget {
  const ChatGlass({
    super.key,
    required this.child,
    this.radius = 24,
    this.padding,
    this.blurBackdrop = false,
  });
  final Widget child;
  final double radius;
  final EdgeInsetsGeometry? padding;
  final bool blurBackdrop;

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final content = padding != null ? Padding(padding: padding!, child: child) : child;
    final surface = DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? const [Color(0xD91B2622), Color(0xB8141C19)]
              : const [Color(0xD9FFFFFF), Color(0xB8EEF6F2)],
        ),
        border: Border.all(
          color: isDark
              ? HeyLaneAppearance.darkOutline
              : const Color(0xE6FFFFFF),
          width: 1.2,
        ),
        boxShadow: isDark
            ? const [
                BoxShadow(
                  color: Color(0x33000000),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ]
            : const [
                BoxShadow(
                  color: Color(0x14123B32),
                  blurRadius: 14,
                  offset: Offset(0, 5),
                ),
                BoxShadow(
                  color: Color(0x99FFFFFF),
                  blurRadius: 1,
                  offset: Offset(0, -0.5),
                ),
              ],
      ),
      child: content,
    );
    if (!blurBackdrop) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: surface,
      );
    }
    return RepaintBoundary(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 8, sigmaY: 8),
          child: surface,
        ),
      ),
    );
  }
}

class ChatGlassButton extends StatelessWidget {
  const ChatGlassButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
    this.badge = 0,
    this.filled = false,
  });
  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final int badge;
  final bool filled;

  @override
  Widget build(BuildContext context) => Stack(
    clipBehavior: Clip.none,
    children: [
      ChatGlass(
        radius: 18,
        child: IconButton(
          tooltip: label,
          onPressed: onPressed,
          style: IconButton.styleFrom(
            backgroundColor: filled ? chatGreen : Colors.transparent,
            foregroundColor: filled ? Colors.white : context.chatText,
            minimumSize: const Size(46, 46),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
            ),
          ),
          icon: Icon(icon, size: 23),
        ),
      ),
      if (badge > 0)
        Positioned(
          right: -2,
          top: -3,
          child: IgnorePointer(
            child: Container(
              constraints: const BoxConstraints(minWidth: 19, minHeight: 19),
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
              decoration: BoxDecoration(
                color: const Color(0xFFE96F52),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.white, width: 2),
              ),
              child: Text(
                badge > 99 ? '99+' : '$badge',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ),
          ),
        ),
    ],
  );
}
