import 'package:flutter/material.dart';

/// High-fidelity CustomPainter vector art illustrating a modern city skyline,
/// cab, delivery bike, and highway in Grab-inspired emerald hues.
class CitySkylineIllustration extends StatelessWidget {
  const CitySkylineIllustration({super.key});

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: const Size(double.infinity, 220),
      painter: _CityVectorPainter(),
    );
  }
}

class _CityVectorPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    // 1. Soft glowing sky backdrop circles
    final skyGlowPaint = Paint()
      ..color = Colors.white.withOpacity(0.08)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 30);
    canvas.drawCircle(Offset(w * 0.75, h * 0.35), 70, skyGlowPaint);
    canvas.drawCircle(Offset(w * 0.25, h * 0.45), 50, skyGlowPaint);

    // 2. Far background skyline silhouettes
    final farBuildingPaint = Paint()
      ..color = const Color(0xFF00893D).withOpacity(0.4)
      ..style = PaintingStyle.fill;

    // Distant towers
    canvas.drawRect(Rect.fromLTWH(w * 0.05, h * 0.35, w * 0.12, h * 0.50), farBuildingPaint);
    canvas.drawRect(Rect.fromLTWH(w * 0.20, h * 0.25, w * 0.14, h * 0.60), farBuildingPaint);
    canvas.drawRect(Rect.fromLTWH(w * 0.40, h * 0.30, w * 0.15, h * 0.55), farBuildingPaint);
    canvas.drawRect(Rect.fromLTWH(w * 0.60, h * 0.20, w * 0.16, h * 0.65), farBuildingPaint);
    canvas.drawRect(Rect.fromLTWH(w * 0.80, h * 0.32, w * 0.14, h * 0.53), farBuildingPaint);

    // 3. Midground modern skyline
    final midBuildingPaint = Paint()
      ..color = const Color(0xFF007A35).withOpacity(0.7)
      ..style = PaintingStyle.fill;

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.12, h * 0.40, w * 0.16, h * 0.45),
        const Radius.circular(6),
      ),
      midBuildingPaint,
    );

    // Spire tower
    final spirePath = Path();
    spirePath.moveTo(w * 0.35, h * 0.22);
    spirePath.lineTo(w * 0.34, h * 0.32);
    spirePath.lineTo(w * 0.38, h * 0.32);
    spirePath.close();
    canvas.drawPath(spirePath, midBuildingPaint);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.31, h * 0.32, w * 0.15, h * 0.53),
        const Radius.circular(6),
      ),
      midBuildingPaint,
    );

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.52, h * 0.36, w * 0.18, h * 0.49),
        const Radius.circular(6),
      ),
      midBuildingPaint,
    );

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.72, h * 0.28, w * 0.17, h * 0.57),
        const Radius.circular(6),
      ),
      midBuildingPaint,
    );

    // 4. Glowing building window dots
    final windowPaint = Paint()..color = Colors.white.withOpacity(0.45);
    for (double y = h * 0.36; y < h * 0.78; y += 14) {
      canvas.drawCircle(Offset(w * 0.16, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.22, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.35, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.41, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.57, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.63, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.77, y), 1.8, windowPaint);
      canvas.drawCircle(Offset(w * 0.83, y), 1.8, windowPaint);
    }

    // 5. Road & Highway curved horizon
    final roadPaint = Paint()
      ..color = const Color(0xFF005429)
      ..style = PaintingStyle.fill;

    final roadPath = Path()
      ..moveTo(0, h * 0.82)
      ..quadraticBezierTo(w * 0.5, h * 0.78, w, h * 0.82)
      ..lineTo(w, h)
      ..lineTo(0, h)
      ..close();
    canvas.drawPath(roadPath, roadPaint);

    // Road dashed lane stripes
    final dashPaint = Paint()
      ..color = Colors.white.withOpacity(0.35)
      ..strokeWidth = 2.5
      ..style = PaintingStyle.stroke;

    for (double x = 10; x < w; x += 32) {
      canvas.drawLine(Offset(x, h * 0.92), Offset(x + 18, h * 0.92), dashPaint);
    }

    // 6. Stylized Vector Cab (Left side on road)
    _drawCab(canvas, Offset(w * 0.16, h * 0.74));

    // 7. Stylized Delivery Bike with food delivery bag (Right side on road)
    _drawDeliveryBike(canvas, Offset(w * 0.66, h * 0.73));
  }

  void _drawCab(Canvas canvas, Offset pos) {
    final cabPaint = Paint()..color = Colors.white;
    final glassPaint = Paint()..color = const Color(0xFF00B14F);
    final wheelPaint = Paint()..color = const Color(0xFF1E293B);
    final rimPaint = Paint()..color = const Color(0xFFFFD600);
    final shadowPaint = Paint()..color = Colors.black.withOpacity(0.25);

    // Shadow
    canvas.drawOval(
      Rect.fromCenter(center: Offset(pos.dx + 42, pos.dy + 38), width: 90, height: 10),
      shadowPaint,
    );

    // Body
    final bodyPath = Path()
      ..moveTo(pos.dx, pos.dy + 26)
      ..lineTo(pos.dx + 8, pos.dy + 12)
      ..lineTo(pos.dx + 26, pos.dy + 6)
      ..lineTo(pos.dx + 56, pos.dy + 6)
      ..lineTo(pos.dx + 74, pos.dy + 14)
      ..lineTo(pos.dx + 84, pos.dy + 26)
      ..lineTo(pos.dx + 84, pos.dy + 32)
      ..lineTo(pos.dx, pos.dy + 32)
      ..close();
    canvas.drawPath(bodyPath, cabPaint);

    // Cab roof top light ("TAXI")
    final taxiLightPaint = Paint()..color = const Color(0xFFFFD600);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(pos.dx + 35, pos.dy + 1, 14, 5),
        const Radius.circular(2),
      ),
      taxiLightPaint,
    );

    // Windows
    final winPath = Path()
      ..moveTo(pos.dx + 27, pos.dy + 8)
      ..lineTo(pos.dx + 40, pos.dy + 8)
      ..lineTo(pos.dx + 40, pos.dy + 20)
      ..lineTo(pos.dx + 16, pos.dy + 20)
      ..close();
    canvas.drawPath(winPath, glassPaint);

    final winPath2 = Path()
      ..moveTo(pos.dx + 44, pos.dy + 8)
      ..lineTo(pos.dx + 56, pos.dy + 8)
      ..lineTo(pos.dx + 68, pos.dy + 20)
      ..lineTo(pos.dx + 44, pos.dy + 20)
      ..close();
    canvas.drawPath(winPath2, glassPaint);

    // Wheels
    canvas.drawCircle(Offset(pos.dx + 18, pos.dy + 32), 8, wheelPaint);
    canvas.drawCircle(Offset(pos.dx + 18, pos.dy + 32), 4, rimPaint);

    canvas.drawCircle(Offset(pos.dx + 66, pos.dy + 32), 8, wheelPaint);
    canvas.drawCircle(Offset(pos.dx + 66, pos.dy + 32), 4, rimPaint);

    // Headlight glow
    final glowPaint = Paint()
      ..color = const Color(0xFFFFD600).withOpacity(0.5)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);
    canvas.drawCircle(Offset(pos.dx + 85, pos.dy + 24), 5, glowPaint);
  }

  void _drawDeliveryBike(Canvas canvas, Offset pos) {
    final bikePaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 3.5
      ..style = PaintingStyle.stroke;
    final boxPaint = Paint()..color = const Color(0xFFFF5722);
    final riderPaint = Paint()..color = Colors.white;
    final wheelPaint = Paint()..color = const Color(0xFF1E293B);
    final rimPaint = Paint()..color = const Color(0xFFFFD600);
    final shadowPaint = Paint()..color = Colors.black.withOpacity(0.25);

    // Shadow
    canvas.drawOval(
      Rect.fromCenter(center: Offset(pos.dx + 30, pos.dy + 40), width: 75, height: 8),
      shadowPaint,
    );

    // Wheels
    canvas.drawCircle(Offset(pos.dx + 6, pos.dy + 34), 8, wheelPaint);
    canvas.drawCircle(Offset(pos.dx + 6, pos.dy + 34), 3.5, rimPaint);

    canvas.drawCircle(Offset(pos.dx + 54, pos.dy + 34), 8, wheelPaint);
    canvas.drawCircle(Offset(pos.dx + 54, pos.dy + 34), 3.5, rimPaint);

    // Frame
    final framePath = Path()
      ..moveTo(pos.dx + 6, pos.dy + 34)
      ..lineTo(pos.dx + 26, pos.dy + 34)
      ..lineTo(pos.dx + 42, pos.dy + 18)
      ..lineTo(pos.dx + 54, pos.dy + 34)
      ..moveTo(pos.dx + 26, pos.dy + 34)
      ..lineTo(pos.dx + 22, pos.dy + 18)
      ..lineTo(pos.dx + 38, pos.dy + 18)
      ..moveTo(pos.dx + 42, pos.dy + 18)
      ..lineTo(pos.dx + 46, pos.dy + 10); // Handlebar
    canvas.drawPath(framePath, bikePaint);

    // Food Delivery Thermal Box (Warm Orange)
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(pos.dx + 6, pos.dy + 8, 16, 16),
        const Radius.circular(3),
      ),
      boxPaint,
    );

    // Delivery Box cross strap
    final strapPaint = Paint()
      ..color = Colors.white.withOpacity(0.9)
      ..strokeWidth = 1.5;
    canvas.drawLine(
      Offset(pos.dx + 14, pos.dy + 8),
      Offset(pos.dx + 14, pos.dy + 24),
      strapPaint,
    );

    // Rider silhouette
    // Helmet
    canvas.drawCircle(Offset(pos.dx + 34, pos.dy + 2), 6, riderPaint);
    // Torso leaning forward
    final riderBodyPath = Path()
      ..moveTo(pos.dx + 32, pos.dy + 8)
      ..lineTo(pos.dx + 25, pos.dy + 18)
      ..lineTo(pos.dx + 38, pos.dy + 16)
      ..close();
    canvas.drawPath(riderBodyPath, Paint()..color = Colors.white);

    // Headlight glow forward
    final headlightGlow = Paint()
      ..color = const Color(0xFFFFD600).withOpacity(0.6)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);
    canvas.drawCircle(Offset(pos.dx + 58, pos.dy + 20), 5, headlightGlow);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
