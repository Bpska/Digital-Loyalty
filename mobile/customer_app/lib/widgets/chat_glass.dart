import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';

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
    this.blurBackdrop = true,
  });
  final Widget child;
  final double radius;
  final EdgeInsetsGeometry? padding;
  final bool blurBackdrop;

  @override
  Widget build(BuildContext context) => GlassContainer(
    spec: HeyLaneGlassSpec(
      fill: context.heyLane.adaptive(const Color(0xB3FFFFFF), HeyLaneAppearance.darkSurface),
      blur: blurBackdrop ? 22 : 0,
      saturate: 1.5,
      borderColor: context.heyLane.adaptive(const Color(0xD9FFFFFF), HeyLaneAppearance.darkOutline),
      borderWidth: 1,
    ),
    borderRadius: BorderRadius.circular(radius),
    padding: padding,
    child: child,
  );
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
