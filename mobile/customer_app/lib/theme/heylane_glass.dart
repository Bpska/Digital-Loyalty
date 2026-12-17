import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:ui';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// Glass token definitions from tokens.json
class HeyLaneGlassSpec {
  final Color fill;
  final double blur;
  final double saturate;
  final Color? borderColor;
  final double borderWidth;
  final String? note;

  const HeyLaneGlassSpec({
    required this.fill,
    required this.blur,
    this.saturate = 1.0,
    this.borderColor,
    this.borderWidth = 1.0,
    this.note,
  });
}

abstract class HeyLaneGlass {
  // light: white 62%, blur 24, saturate 1.8, top highlight + edge
  static const HeyLaneGlassSpec light = HeyLaneGlassSpec(
    fill: Color(0x9EFFFFFF), // rgba(255, 255, 255, 0.62)
    blur: 24.0,
    saturate: 1.8,
    borderColor: Color(0x8CFFFFFF), // rgba(255, 255, 255, 0.55)
    borderWidth: 1.0,
  );

  // lightControl: white 70%, blur 24, saturate 1.8
  static const HeyLaneGlassSpec lightControl = HeyLaneGlassSpec(
    fill: Color(0xB3FFFFFF), // rgba(255, 255, 255, 0.70)
    blur: 24.0,
    saturate: 1.8,
  );

  // onPhoto: white 22%, blur 20, saturate 1.8, edge white 25%
  static const HeyLaneGlassSpec onPhoto = HeyLaneGlassSpec(
    fill: Color(0x38FFFFFF), // rgba(255, 255, 255, 0.22)
    blur: 20.0,
    saturate: 1.8,
    borderColor: Color(0x40FFFFFF), // rgba(255, 255, 255, 0.25)
    borderWidth: 1.0,
  );

  // Dark controls keep a visible edge against the app's dark surfaces.
  static const HeyLaneGlassSpec dark = HeyLaneGlassSpec(
    fill: Color(0xE6222D28),
    blur: 24.0,
    saturate: 1.8,
    borderColor: Color(0x24FFFFFF), // rgba(255, 255, 255, 0.14)
    borderWidth: 1.0,
  );

  // fallback: paper 96%, no blur (accessibility / low-end Android)
  static const HeyLaneGlassSpec fallback = HeyLaneGlassSpec(
    fill: Color(0xF5FBFAF6), // rgba(251, 250, 246, 0.96)
    blur: 0.0,
    saturate: 1.0,
    borderColor: HeyLaneColors.hairline,
    borderWidth: 1.0,
    note: 'Use when Reduce Transparency is on or on low-end Android.',
  );
}

/// Generates a 4x5 color matrix that scales saturation by `s`.
List<double> _saturationMatrix(double s) {
  // Standard luminance weights: r=0.2126, g=0.7152, b=0.0722
  const double rw = 0.2126;
  const double gw = 0.7152;
  const double bw = 0.0722;
  final double invS = 1.0 - s;

  final double rR = invS * rw + s;
  final double rG = invS * gw;
  final double rB = invS * bw;

  final double gR = invS * rw;
  final double gG = invS * gw + s;
  final double gB = invS * bw;

  final double bR = invS * rw;
  final double bG = invS * gw;
  final double bB = invS * bw + s;

  return <double>[
    rR, rG, rB, 0, 0,
    gR, gG, gB, 0, 0,
    bR, bG, bB, 0, 0,
    0,  0,  0,  1, 0,
  ];
}

/// GlassContainer widget implementing blur + saturation matrix + border + accessibility fallback.
class GlassContainer extends StatelessWidget {
  final HeyLaneGlassSpec spec;
  final BorderRadiusGeometry borderRadius;
  final List<BoxShadow>? shadows;
  final EdgeInsetsGeometry? padding;
  final double? width;
  final double? height;
  final Widget? child;
  final bool forceFallback;

  const GlassContainer({
    super.key,
    this.spec = HeyLaneGlass.light,
    this.borderRadius = BorderRadius.zero,
    this.shadows,
    this.padding,
    this.width,
    this.height,
    this.child,
    this.forceFallback = false,
  });

  @override
  Widget build(BuildContext context) {
    // Check accessibility reduced transparency setting
    final bool reduceTransparency =
        forceFallback || MediaQuery.maybeOf(context)?.accessibleNavigation == true;

    final palette = context.heyLane;
    final effectiveSpec = reduceTransparency
        ? palette.isDark
              ? const HeyLaneGlassSpec(
                  fill: HeyLaneAppearance.darkSurface,
                  blur: 0,
                  borderColor: HeyLaneAppearance.darkOutline,
                )
              : HeyLaneGlass.fallback
        : palette.isDark && (spec == HeyLaneGlass.light || spec == HeyLaneGlass.lightControl)
        ? HeyLaneGlass.dark
        : spec;

    if (effectiveSpec.blur <= 0) {
      // Opaque / simple fallback without BackdropFilter
      return Container(
        width: width,
        height: height,
        padding: padding,
        decoration: BoxDecoration(
          color: effectiveSpec.fill,
          borderRadius: borderRadius,
          border: effectiveSpec.borderColor != null
              ? Border.all(
                  color: effectiveSpec.borderColor!,
                  width: effectiveSpec.borderWidth,
                )
              : null,
          boxShadow: shadows,
        ),
        child: child,
      );
    }

    // Combine blur and saturation using ImageFilter
    ImageFilter filter = ImageFilter.blur(
      sigmaX: effectiveSpec.blur,
      sigmaY: effectiveSpec.blur,
      tileMode: TileMode.clamp,
    );

    if (effectiveSpec.saturate != 1.0) {
      filter = ImageFilter.compose(
        outer: ColorFilter.matrix(_saturationMatrix(effectiveSpec.saturate)),
        inner: filter,
      );
    }

    final content = Container(
      width: width,
      height: height,
      padding: padding,
      decoration: BoxDecoration(
        color: effectiveSpec.fill,
        borderRadius: borderRadius,
        border: effectiveSpec.borderColor != null
            ? Border.all(
                color: effectiveSpec.borderColor!,
                width: effectiveSpec.borderWidth,
              )
            : null,
      ),
      child: child,
    );

    return Container(
      decoration: BoxDecoration(
        borderRadius: borderRadius,
        boxShadow: shadows,
      ),
      child: ClipRRect(
        borderRadius: borderRadius,
        child: BackdropFilter(
          filter: filter,
          child: content,
        ),
      ),
    );
  }
}
