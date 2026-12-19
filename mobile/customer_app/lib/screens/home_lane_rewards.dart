import 'dart:math' as math;

import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

class HomeLaneRewards extends StatelessWidget {
  const HomeLaneRewards({super.key, required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final dark = appearance.isDark;
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final radius = BorderRadius.circular((width * .06).clamp(18, 34));
        final medalWidth = (width * .145).clamp(45.0, 100.0);
        final arrowWidth = (width * .1).clamp(36.0, 62.0);
        final gap = (width * .035).clamp(8.0, 22.0);
        final copyColor = dark ? appearance.text : const Color(0xFF092E1C);
        return DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: radius,
            boxShadow: [
              BoxShadow(
                color: const Color(
                  0xFF1A613C,
                ).withValues(alpha: dark ? .12 : .15),
                blurRadius: 20,
                offset: const Offset(0, 9),
              ),
            ],
          ),
          child: Material(
            type: MaterialType.transparency,
            shape: RoundedRectangleBorder(borderRadius: radius),
            clipBehavior: Clip.antiAlias,
            child: Ink(
              decoration: BoxDecoration(
                borderRadius: radius,
                border: Border.all(
                  color: dark ? appearance.border : Colors.white,
                  width: 1.5,
                ),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: dark
                      ? const [Color(0xFF173226), Color(0xFF204A31)]
                      : const [
                          Color(0xFFF4FAF4),
                          Color(0xFFE8F9ED),
                          Color(0xFFC9F3D6),
                        ],
                ),
              ),
              child: InkWell(
                onTap: onTap,
                child: CustomPaint(
                  painter: _RewardsWaves(dark),
                  child: Padding(
                    padding: EdgeInsets.symmetric(
                      horizontal: (width * .045).clamp(12.0, 32.0),
                      vertical: (width * .044).clamp(14.0, 32.0),
                    ),
                    child: Row(
                      children: [
                        SizedBox(
                          width: medalWidth,
                          height: medalWidth * 1.15,
                          child: const CustomPaint(painter: _RewardsMedal()),
                        ),
                        SizedBox(width: gap),
                        Container(
                          width: 1.5,
                          height: medalWidth * .72,
                          decoration: BoxDecoration(
                            color: dark
                                ? appearance.border
                                : const Color(0xFFAFE5BE),
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                        SizedBox(width: gap),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                context.tr('Lane Rewards'),
                                style: HeyLaneType.bodyL(color: copyColor)
                                    .copyWith(
                                      fontSize: (width * .058).clamp(
                                        20.0,
                                        40.0,
                                      ),
                                      fontWeight: FontWeight.w800,
                                      height: 1.13,
                                    ),
                              ),
                              const SizedBox(height: 5),
                              Text(
                                context.tr(
                                  'Earn points at participating places and collect passes.',
                                ),
                                style:
                                    HeyLaneType.bodyS(
                                      color: dark
                                          ? appearance.secondaryText
                                          : const Color(0xFF303A40),
                                    ).copyWith(
                                      fontSize: (width * .034).clamp(
                                        14.0,
                                        24.0,
                                      ),
                                      height: 1.25,
                                    ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(width: gap),
                        Container(
                          width: arrowWidth,
                          height: arrowWidth,
                          decoration: BoxDecoration(
                            color: dark ? appearance.surface : Colors.white,
                            shape: BoxShape.circle,
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x220F6940),
                                blurRadius: 12,
                                offset: Offset(0, 5),
                              ),
                            ],
                          ),
                          child: Icon(
                            Icons.arrow_forward_rounded,
                            size: arrowWidth * .58,
                            color: dark
                                ? appearance.accent
                                : const Color(0xFF069B47),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _RewardsWaves extends CustomPainter {
  const _RewardsWaves(this.dark);

  final bool dark;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final paint = Paint()
      ..color = dark ? const Color(0x287DC695) : const Color(0x3377D999);
    canvas.drawPath(
      Path()
        ..moveTo(w * .76, h * .41)
        ..cubicTo(w * .85, h * .36, w * .83, 0, w * .93, 0)
        ..lineTo(w, 0)
        ..lineTo(w, h)
        ..cubicTo(w * .89, h, w * .85, h * .12, w * .76, h * .41)
        ..close(),
      paint,
    );
    canvas.drawPath(
      Path()
        ..moveTo(w * .71, h)
        ..quadraticBezierTo(w * .79, h * .60, w * .93, h * .64)
        ..lineTo(w, h * .63)
        ..lineTo(w, h)
        ..close(),
      paint,
    );
  }

  @override
  bool shouldRepaint(_RewardsWaves oldDelegate) => dark != oldDelegate.dark;
}

class _RewardsMedal extends CustomPainter {
  const _RewardsMedal();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 86, size.height / 99);
    final greenRibbon = Path()
      ..moveTo(20, 59)
      ..lineTo(43, 70)
      ..lineTo(26, 97)
      ..quadraticBezierTo(24, 100, 22, 96)
      ..lineTo(17, 88)
      ..lineTo(6, 90)
      ..quadraticBezierTo(2, 91, 4, 87)
      ..close();
    final redRibbon = Path()
      ..moveTo(40, 69)
      ..lineTo(61, 59)
      ..lineTo(75, 86)
      ..quadraticBezierTo(77, 91, 73, 90)
      ..lineTo(62, 88)
      ..lineTo(56, 97)
      ..quadraticBezierTo(54, 100, 52, 97)
      ..close();
    canvas.drawPath(greenRibbon, Paint()..color = const Color(0xFF00A548));
    canvas.drawPath(redRibbon, Paint()..color = const Color(0xFFFF3835));

    const center = Offset(40, 47);
    canvas.drawCircle(
      center.translate(1, 4),
      34,
      Paint()..color = const Color(0x30076335),
    );
    canvas.drawCircle(center, 34, Paint()..color = const Color(0xFFFFD11B));
    canvas.drawCircle(
      center,
      28,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFFFFB609), Color(0xFFFFC500)],
        ).createShader(Rect.fromCircle(center: center, radius: 28)),
    );

    final star = Path();
    for (var point = 0; point < 10; point++) {
      final angle = -math.pi / 2 + point * math.pi / 5;
      final radius = point.isEven ? 16.0 : 7.5;
      final x = center.dx + math.cos(angle) * radius;
      final y = center.dy + math.sin(angle) * radius;
      if (point == 0) {
        star.moveTo(x, y);
      } else {
        star.lineTo(x, y);
      }
    }
    star.close();
    canvas.drawPath(star, Paint()..color = Colors.white);
    canvas.drawPath(
      star,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.5
        ..strokeJoin = StrokeJoin.round,
    );

    final shine = Paint()
      ..color = const Color(0xFFFFBC08)
      ..strokeWidth = 4.5
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(const Offset(63, 11), const Offset(66, 3), shine);
    canvas.drawLine(const Offset(71, 16), const Offset(77, 9), shine);
    canvas.drawLine(const Offset(77, 23), const Offset(84, 20), shine);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_RewardsMedal oldDelegate) => false;
}
