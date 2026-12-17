import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// PassCard widget: 343×216, credit-card ratio.
/// Signature visual: The Konark Wheel with 24 spokes.
/// Supports active pass state and progress/building-up state.
class PassCard extends StatefulWidget {
  final String placeName;
  final String kind; // e.g. "CAFÉ PASS", "SALON PASS"
  final String? memberName;
  final int points;
  final int pointsNeeded;
  final String benefit;
  final String? validity; // e.g. "Valid till Mar 2027"
  final bool isActive;
  final VoidCallback? onTap;

  const PassCard({
    super.key,
    required this.placeName,
    required this.kind,
    this.memberName,
    this.points = 640,
    this.pointsNeeded = 1000,
    required this.benefit,
    this.validity,
    this.isActive = true,
    this.onTap,
  });

  @override
  State<PassCard> createState() => _PassCardState();
}

class _PassCardState extends State<PassCard> with SingleTickerProviderStateMixin {
  AnimationController? _sheenController;
  bool _isPressed = false;

  @override
  void initState() {
    super.initState();
    _sheenController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3600),
    )..repeat();
  }

  @override
  void dispose() {
    _sheenController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bool disableAnimations = MediaQuery.of(context).disableAnimations;
    final formatter = NumberFormat('#,##,###');

    // Background radial gradient:
    // active: #145A45 -> #0B3328 -> #082920 (light from top-right: 85% 30%)
    // progress: #12392F -> #0D2A23 -> #0A231D
    final Gradient bgGradient = RadialGradient(
      center: const Alignment(0.7, -0.4),
      radius: 1.3,
      colors: widget.isActive
          ? const [
              Color(0xFF145A45),
              Color(0xFF0B3328),
              Color(0xFF082920),
            ]
          : const [
              Color(0xFF12392F),
              Color(0xFF0D2A23),
              Color(0xFF0A231D),
            ],
      stops: const [0.0, 0.55, 1.0],
    );

    final edgeBorder = widget.isActive
        ? Border.all(color: const Color(0xFFE8B547), width: 1.5) // Gold foil #E8B547
        : Border.all(color: const Color(0x24F4F3EE), width: 1.0); // white 14%

    final litSpokes = widget.isActive
        ? 24
        : (widget.pointsNeeded > 0
            ? ((widget.points / widget.pointsNeeded) * 24).round().clamp(0, 24)
            : 0);

    return GestureDetector(
      onTapDown: (_) {
        if (!_isPressed) setState(() => _isPressed = true);
      },
      onTapUp: (_) {
        if (_isPressed) setState(() => _isPressed = false);
        widget.onTap?.call();
      },
      onTapCancel: () {
        if (_isPressed) setState(() => _isPressed = false);
      },
      child: AnimatedScale(
        scale: _isPressed ? 1.03 : 1.0,
        duration: const Duration(milliseconds: 150),
        curve: Curves.easeOutCubic,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          curve: Curves.easeOutCubic,
          transform: Matrix4.translationValues(0, _isPressed ? -8 : 0, 0),
          width: 343,
          height: 216,
          decoration: BoxDecoration(
            borderRadius: HeyLaneRadius.borderXl,
            boxShadow: _isPressed
                ? const [
                    BoxShadow(
                      color: Color(0x66082920),
                      offset: Offset(0, 18),
                      blurRadius: 36,
                    ),
                  ]
                : (widget.isActive
                    ? HeyLaneElevation.passCard
                    : const [
                        BoxShadow(
                          color: Color(0x380B3328), // 0 12px 28px rgba(11,51,40,0.22)
                          offset: Offset(0, 12),
                          blurRadius: 28,
                        ),
                      ]),
          ),
          child: ClipRRect(
          borderRadius: HeyLaneRadius.borderXl,
          child: Stack(
            children: [
              // 1. Background radial gradient
              Container(
                decoration: BoxDecoration(
                  gradient: bgGradient,
                ),
              ),

              // 2. The Konark Wheel (CustomPainter)
              Positioned.fill(
                child: CustomPaint(
                  painter: _KonarkWheelPainter(
                    litSpokes: litSpokes,
                    isActive: widget.isActive,
                  ),
                ),
              ),

              // 3. Diagonal Sheen sweep (active only, 3.6s loop)
              if (widget.isActive && !disableAnimations && _sheenController != null)
                AnimatedBuilder(
                  animation: _sheenController!,
                  builder: (context, child) {
                    final progress = _sheenController!.value;
                    // Moves from -140% to 420% across width
                    final left = -140.0 + (progress * (343 + 240));

                    return Positioned(
                      top: -100,
                      left: left,
                      width: 70,
                      height: 400,
                      child: Transform.rotate(
                        angle: 20 * math.pi / 180,
                        child: Container(
                          decoration: const BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                Colors.transparent,
                                Color(0x47FFE9AA), // rgba(255, 233, 170, 0.28)
                                Colors.transparent,
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),

              // 4. Inner edge highlight and border
              Positioned.fill(
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: HeyLaneRadius.borderXl,
                    border: edgeBorder,
                  ),
                ),
              ),

              // 5. Header row: Place avatar (gold ring when active), Name, Kind, HeyLane symbol
              Positioned(
                left: 20,
                top: 18,
                right: 20,
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(2.0),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: widget.isActive
                              ? HeyLaneColors.gold
                              : const Color(0x80F4F3EE),
                          width: 2.0,
                        ),
                      ),
                      child: HeyLaneAvatar(
                        name: widget.placeName,
                        size: 32,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.placeName,
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              height: 18 / 15,
                              color: HeyLaneColors.white,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            widget.kind.toUpperCase(),
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 11.5,
                              letterSpacing: 0.8,
                              color: HeyLaneColors.textMutedOnDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                    // HeyLane symbol
                    const HeyLaneIcon(
                      HeyLaneIconName.uiShield,
                      size: 22,
                      color: HeyLaneColors.white,
                    ),
                  ],
                ),
              ),

              // 6. Main text block
              Positioned(
                left: 20,
                top: 84,
                width: 170,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.isActive ? context.tr('MEMBER') : context.tr('BUILDING UP'),
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        letterSpacing: widget.isActive ? 1.6 : 1.0,
                        color: widget.isActive
                            ? HeyLaneColors.gold
                            : HeyLaneColors.textMutedOnDark,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      widget.isActive
                          ? (widget.memberName ?? context.tr('Valued Member'))
                          : formatter.format(widget.points),
                      style: TextStyle(
                        fontFamily: 'Bricolage Grotesque',
                        fontWeight: FontWeight.w700,
                        fontSize: widget.isActive ? 22 : 40,
                        height: 1.05,
                        letterSpacing: -0.02,
                        color: HeyLaneColors.white,
                        shadows: const [
                          Shadow(
                            color: Color(0x59000000),
                            offset: Offset(0, 1),
                            blurRadius: 2,
                          ),
                        ],
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      widget.isActive
                          ? context.tr('Pass active')
                          : context.tr("of {0} points", {'0': formatter.format(widget.pointsNeeded)}),
                      style: const TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 12.5,
                        color: HeyLaneColors.textSoftOnDark,
                      ),
                    ),
                  ],
                ),
              ),

              // 7. Footer: Benefit + validity / N to go
              Positioned(
                left: 20,
                right: 20,
                bottom: 16,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                           Text(
                            context.tr('BENEFIT'),
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 1.0,
                              color: HeyLaneColors.textMutedOnDark,
                            ),
                          ),
                          const SizedBox(height: 1),
                          Text(
                            widget.benefit,
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: HeyLaneColors.white,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    Text(
                      widget.isActive
                          ? (widget.validity ?? context.tr('Valid till Mar 2027'))
                          : context.tr("{0} to go", {'0': formatter.format((widget.pointsNeeded - widget.points).clamp(0, widget.pointsNeeded))}),
                      style: const TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 12,
                        color: HeyLaneColors.textMutedOnDark,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      ),
    );
  }
}

/// CustomPainter for the Konark Wheel on PassCard:
/// Centre at (268, 118) relative to 343×216 card.
/// Outer rim radius 70, inner rim radius 62.
/// 24 spokes from r24 to r58, strokeWidth 3, StrokeCap.round.
/// Hub r20 with gold edge, centre dot r5.
class _KonarkWheelPainter extends CustomPainter {
  final int litSpokes;
  final bool isActive;

  _KonarkWheelPainter({
    required this.litSpokes,
    required this.isActive,
  });

  @override
  void paint(Canvas canvas, Size size) {
    const double cx = 268.0;
    const double cy = 118.0;
    const double rOuter = 70.0;
    const double rInner = 62.0;
    const double rHub = 20.0;
    const double rDot = 5.0;
    const double r1 = 24.0;
    const double r2 = 58.0;
    const int n = 24;

    final rimPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..color = isActive
          ? const Color(0x8CF5B321) // rgba(245, 179, 33, 0.55)
          : const Color(0x29F4F3EE); // rgba(244, 243, 238, 0.16)

    // Outer & inner rim
    canvas.drawCircle(const Offset(cx, cy), rOuter, rimPaint);
    canvas.drawCircle(
      const Offset(cx, cy),
      rInner,
      rimPaint..strokeWidth = 1.0,
    );

    // Spokes (r24 to r58, 3pt round caps)
    final litPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.0
      ..strokeCap = StrokeCap.round
      ..color = HeyLaneColors.gold;

    final dimPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.0
      ..strokeCap = StrokeCap.round
      ..color = const Color(0x24F4F3EE); // rgba(244, 243, 238, 0.14)

    for (int i = 0; i < n; i++) {
      final angle = (-90 + i * (360.0 / n)) * math.pi / 180.0;
      final x1 = cx + r1 * math.cos(angle);
      final y1 = cy + r1 * math.sin(angle);
      final x2 = cx + r2 * math.cos(angle);
      final y2 = cy + r2 * math.sin(angle);

      final p = i < litSpokes ? litPaint : dimPaint;
      canvas.drawLine(Offset(x1, y1), Offset(x2, y2), p);
    }

    // Hub (radius 20, gold edge)
    final hubFillPaint = Paint()
      ..style = PaintingStyle.fill
      ..color = isActive ? HeyLaneColors.night : HeyLaneColors.nightDeep;
    canvas.drawCircle(const Offset(cx, cy), rHub, hubFillPaint);

    final hubStrokePaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..color = HeyLaneColors.gold;
    canvas.drawCircle(const Offset(cx, cy), rHub, hubStrokePaint);

    // Centre dot (radius 5, gold)
    final dotPaint = Paint()
      ..style = PaintingStyle.fill
      ..color = HeyLaneColors.gold;
    canvas.drawCircle(const Offset(cx, cy), rDot, dotPaint);
  }

  @override
  bool shouldRepaint(covariant _KonarkWheelPainter oldDelegate) {
    return oldDelegate.litSpokes != litSpokes || oldDelegate.isActive != isActive;
  }
}
