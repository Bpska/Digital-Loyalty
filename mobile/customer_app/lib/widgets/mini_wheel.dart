import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// MiniWheel widget:
/// Sizes: 56 (passes lists) or 30 (chat header), on a night disc.
/// Exactly follows the Konark wheel 24-spoke logic scaled proportionally.
class MiniWheel extends StatelessWidget {
  final double size;
  final int points;
  final int pointsNeeded;
  final bool isActive;

  const MiniWheel({
    super.key,
    this.size = 56.0,
    required this.points,
    required this.pointsNeeded,
    this.isActive = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: isActive ? HeyLaneColors.nightSurface : HeyLaneColors.night,
        shape: BoxShape.circle,
        border: Border.all(
          color: isActive ? HeyLaneColors.gold : const Color(0x29F4F3EE),
          width: 1.0,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x29000000),
            offset: Offset(0, 2),
            blurRadius: 4,
          ),
        ],
      ),
      child: CustomPaint(
        size: Size(size, size),
        painter: _MiniWheelPainter(
          points: points,
          pointsNeeded: pointsNeeded,
          isActive: isActive,
        ),
      ),
    );
  }
}

class _MiniWheelPainter extends CustomPainter {
  final int points;
  final int pointsNeeded;
  final bool isActive;

  _MiniWheelPainter({
    required this.points,
    required this.pointsNeeded,
    required this.isActive,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    final scale = size.width / 56.0;

    const int n = 24;
    final int lit = isActive
        ? n
        : (pointsNeeded > 0 ? ((points / pointsNeeded) * n).round().clamp(0, n) : 0);

    final rOuter = 24.0 * scale;
    final rInner = 21.0 * scale;
    final rHub = 7.0 * scale;
    final rDot = 2.0 * scale;
    final r1 = 8.5 * scale;
    final r2 = 20.0 * scale;
    final strokeW = 1.8 * scale;

    final rimPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0 * scale
      ..color = isActive
          ? const Color(0x8CF5B321) // rgba(245,179,33,0.55)
          : const Color(0x29F4F3EE); // rgba(244,243,238,0.16)

    // Outer and inner rim
    canvas.drawCircle(Offset(cx, cy), rOuter, rimPaint);
    canvas.drawCircle(Offset(cx, cy), rInner, rimPaint);

    // Spokes
    final litPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeW
      ..strokeCap = StrokeCap.round
      ..color = HeyLaneColors.gold;

    final dimPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeW
      ..strokeCap = StrokeCap.round
      ..color = const Color(0x24F4F3EE); // rgba(244,243,238,0.14)

    for (int i = 0; i < n; i++) {
      final angle = (-90 + i * (360.0 / n)) * math.pi / 180.0;
      final x1 = cx + r1 * math.cos(angle);
      final y1 = cy + r1 * math.sin(angle);
      final x2 = cx + r2 * math.cos(angle);
      final y2 = cy + r2 * math.sin(angle);

      final p = i < lit ? litPaint : dimPaint;
      canvas.drawLine(Offset(x1, y1), Offset(x2, y2), p);
    }

    // Hub
    final hubPaint = Paint()
      ..style = PaintingStyle.fill
      ..color = isActive ? HeyLaneColors.night : HeyLaneColors.nightDeep;
    canvas.drawCircle(Offset(cx, cy), rHub, hubPaint);

    final hubBorderPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2 * scale
      ..color = HeyLaneColors.gold;
    canvas.drawCircle(Offset(cx, cy), rHub, hubBorderPaint);

    // Center dot
    final dotPaint = Paint()
      ..style = PaintingStyle.fill
      ..color = HeyLaneColors.gold;
    canvas.drawCircle(Offset(cx, cy), rDot, dotPaint);
  }

  @override
  bool shouldRepaint(covariant _MiniWheelPainter oldDelegate) {
    return oldDelegate.points != points ||
        oldDelegate.pointsNeeded != pointsNeeded ||
        oldDelegate.isActive != isActive;
  }
}
