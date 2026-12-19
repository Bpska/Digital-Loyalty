import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

enum HeyLaneButtonVariant {
  primaryLight,
  primaryEmerald,
  primaryDark,
  secondary,
  onDarkSecondary,
  text,
  destructive,
}

/// HeyLane Design System Button.
/// Rules:
/// - Only one primary button per view.
/// - Labels start with an action verb ("Send code", "Start exploring", not "OK" / "Submit").
/// - Pressed state scales smoothly to 0.97 over 100ms.
class HeyLaneButton extends StatefulWidget {
  final String label;
  final VoidCallback? onPressed;
  final HeyLaneButtonVariant variant;
  final HeyLaneIconName? leadingIcon;
  final HeyLaneIconName? trailingIcon;
  final bool isSheet;
  final bool isLoading;
  final bool fullWidth;

  const HeyLaneButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = HeyLaneButtonVariant.primaryLight,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  });

  const HeyLaneButton.primary({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  }) : variant = HeyLaneButtonVariant.primaryLight;

  const HeyLaneButton.emerald({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  }) : variant = HeyLaneButtonVariant.primaryEmerald;

  const HeyLaneButton.primaryDark({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  }) : variant = HeyLaneButtonVariant.primaryDark;

  const HeyLaneButton.secondary({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  }) : variant = HeyLaneButtonVariant.secondary;

  const HeyLaneButton.onDarkSecondary({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = true,
  }) : variant = HeyLaneButtonVariant.onDarkSecondary;

  const HeyLaneButton.text({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = false,
  }) : variant = HeyLaneButtonVariant.text;

  const HeyLaneButton.destructive({
    super.key,
    required this.label,
    required this.onPressed,
    this.leadingIcon,
    this.trailingIcon,
    this.isSheet = false,
    this.isLoading = false,
    this.fullWidth = false,
  }) : variant = HeyLaneButtonVariant.destructive;

  @override
  State<HeyLaneButton> createState() => _HeyLaneButtonState();
}

class _HeyLaneButtonState extends State<HeyLaneButton>
    with SingleTickerProviderStateMixin {
  late AnimationController _pressController;
  late Animation<double> _scaleAnimation;

  @override
  void initState() {
    super.initState();
    _pressController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 100),
    );
    _scaleAnimation = Tween<double>(
      begin: 1.0,
      end: 0.97,
    ).animate(CurvedAnimation(parent: _pressController, curve: Curves.easeOut));
  }

  @override
  void dispose() {
    _pressController.dispose();
    super.dispose();
  }

  void _onTapDown(TapDownDetails _) {
    if (widget.onPressed != null && !widget.isLoading) {
      _pressController.forward();
    }
  }

  void _onTapUp(TapUpDetails _) {
    if (widget.onPressed != null && !widget.isLoading) {
      _pressController.reverse();
    }
  }

  void _onTapCancel() {
    _pressController.reverse();
  }

  @override
  Widget build(BuildContext context) {
    final bool isEnabled = widget.onPressed != null && !widget.isLoading;

    Color bg;
    Color fg;
    Border? border;
    double height = widget.isSheet ? 52.0 : 56.0;

    switch (widget.variant) {
      case HeyLaneButtonVariant.primaryLight:
        bg = context.heyLane.adaptive(
          HeyLaneColors.night,
          HeyLaneAppearance.darkAccent,
        );
        fg = context.heyLane.adaptive(
          HeyLaneColors.white,
          HeyLaneAppearance.darkBackground,
        );
        break;
      case HeyLaneButtonVariant.primaryEmerald:
        bg = HeyLaneColors.emerald;
        fg = HeyLaneColors.white;
        break;
      case HeyLaneButtonVariant.primaryDark:
        bg = HeyLaneColors.gold;
        fg = HeyLaneColors.night;
        break;
      case HeyLaneButtonVariant.secondary:
        bg = context.heyLane.surface;
        fg = context.heyLane.text;
        border = Border.all(color: context.heyLane.border, width: 1.0);
        height = 48.0;
        break;
      case HeyLaneButtonVariant.onDarkSecondary:
        bg = const Color(0x1AF4F3EE); // rgba(244,243,238,0.1)
        fg = HeyLaneColors.textOnDark;
        border = Border.all(color: const Color(0x33F4F3EE), width: 1.0);
        height = 48.0;
        break;
      case HeyLaneButtonVariant.text:
        bg = Colors.transparent;
        fg = context.heyLane.accent;
        height = 48.0;
        break;
      case HeyLaneButtonVariant.destructive:
        bg = Colors.transparent;
        fg = Theme.of(context).colorScheme.error;
        height = 48.0;
        break;
    }

    if (!isEnabled) {
      bg = bg.withValues(alpha: 0.45);
      fg = fg.withValues(alpha: 0.45);
    }

    final content = Row(
      mainAxisSize: widget.fullWidth ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.isLoading) ...[
          SizedBox(
            width: 18,
            height: 18,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              valueColor: AlwaysStoppedAnimation<Color>(fg),
            ),
          ),
          const SizedBox(width: 8),
        ] else if (widget.leadingIcon != null) ...[
          HeyLaneIcon(
            widget.leadingIcon!,
            size: widget.isSheet ? 18 : 20,
            color: fg,
          ),
          const SizedBox(width: 6),
        ],
        Flexible(
          child: Text(
            context.tr(widget.label),
            textAlign: TextAlign.center,
            style:
                (widget.variant == HeyLaneButtonVariant.text ||
                    widget.variant == HeyLaneButtonVariant.destructive)
                ? HeyLaneType.body(
                    color: fg,
                  ).copyWith(fontWeight: FontWeight.w600)
                : HeyLaneType.bodyL(color: fg).copyWith(
                    fontWeight: FontWeight.w600,
                    fontSize: widget.isSheet ? 15 : 17,
                  ),
          ),
        ),
        if (widget.trailingIcon != null && !widget.isLoading) ...[
          const SizedBox(width: 6),
          HeyLaneIcon(
            widget.trailingIcon!,
            size: widget.isSheet ? 18 : 20,
            color: fg,
          ),
        ],
      ],
    );

    return AnimatedBuilder(
      animation: _scaleAnimation,
      builder: (context, child) {
        return Transform.scale(scale: _scaleAnimation.value, child: child);
      },
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: _onTapDown,
        onTapUp: _onTapUp,
        onTapCancel: _onTapCancel,
        onTap: isEnabled
            ? () {
                HapticFeedback.lightImpact();
                widget.onPressed?.call();
              }
            : null,
        child: Container(
          width: widget.fullWidth ? double.infinity : null,
          constraints: BoxConstraints(minHeight: height, minWidth: 48),
          padding: EdgeInsets.symmetric(
            horizontal: widget.isSheet ? 12 : 20,
            vertical: 8,
          ),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(18),
            border: border,
          ),
          child: content,
        ),
      ),
    );
  }
}

/// Circular icon button (on light or on map/photo).
class HeyLaneIconButton extends StatelessWidget {
  final HeyLaneIconName icon;
  final VoidCallback? onPressed;
  final bool isGlass;
  final Color? iconColor;
  final double size;

  const HeyLaneIconButton({
    super.key,
    required this.icon,
    required this.onPressed,
    this.isGlass = false,
    this.iconColor,
    this.size = 48.0,
  });

  @override
  Widget build(BuildContext context) {
    void handlePress() {
      HapticFeedback.lightImpact();
      onPressed?.call();
    }

    final targetSize = size.clamp(48.0, double.infinity);
    if (isGlass) {
      return Container(
        width: targetSize,
        height: targetSize,
        decoration: const BoxDecoration(shape: BoxShape.circle),
        child: ClipOval(
          child: GlassContainer(
            spec: HeyLaneGlass.lightControl,
            borderRadius: BorderRadius.circular(targetSize / 2),
            child: IconButton(
              icon: HeyLaneIcon(
                icon,
                size: 20,
                color: iconColor ?? HeyLaneColors.ink,
              ),
              onPressed: onPressed == null ? null : handlePress,
            ),
          ),
        ),
      );
    }

    return Container(
      width: targetSize,
      height: targetSize,
      decoration: BoxDecoration(
        color: HeyLaneColors.white,
        shape: BoxShape.circle,
        border: Border.all(color: HeyLaneColors.hairline),
        boxShadow: const [
          BoxShadow(
            color: Color(0x140B3328),
            offset: Offset(0, 2),
            blurRadius: 6,
          ),
        ],
      ),
      child: IconButton(
        icon: HeyLaneIcon(
          icon,
          size: 20,
          color: iconColor ?? HeyLaneColors.ink,
        ),
        onPressed: onPressed == null ? null : handlePress,
      ),
    );
  }
}
