import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

class TableScanPromptCard extends StatefulWidget {
  const TableScanPromptCard({
    super.key,
    required this.onScan,
    required this.onManualEntry,
  });
  final VoidCallback onScan;
  final VoidCallback onManualEntry;

  @override
  State<TableScanPromptCard> createState() => _TableScanPromptCardState();
}

class _TableScanPromptCardState extends State<TableScanPromptCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2400),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pulse.stop();
      _pulse.value = .5;
    } else if (!_pulse.isAnimating) {
      _pulse.repeat();
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(30),
      boxShadow: [
        BoxShadow(
          color: HeyLaneColors.emerald.withValues(alpha: .14),
          blurRadius: 26,
          offset: const Offset(0, 8),
        ),
      ],
    ),
    child: ClipRRect(
      borderRadius: BorderRadius.circular(30),
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              HeyLaneColors.emeraldTint,
              HeyLaneColors.white,
              HeyLaneColors.white,
              HeyLaneColors.emeraldTint,
            ],
            stops: [0, .25, .7, 1],
          ),
          borderRadius: BorderRadius.circular(30),
          border: Border.all(color: HeyLaneColors.white, width: 2),
        ),
        child: CustomPaint(
          painter: const _MintWaves(),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 22),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                RepaintBoundary(
                  child: CustomPaint(
                    foregroundPainter: _QrMotionPainter(_pulse),
                    child: Container(
                      width: 92,
                      height: 92,
                      padding: const EdgeInsets.all(13),
                      child: const DecoratedBox(
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: [
                              HeyLaneColors.white,
                              HeyLaneColors.emeraldTint,
                              HeyLaneColors.openGreen,
                            ],
                          ),
                        ),
                        child: Icon(
                          Icons.qr_code_scanner_rounded,
                          size: 44,
                          color: HeyLaneColors.emerald,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Scan Table QR to View Menu',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 23,
                    height: 1.2,
                    fontWeight: FontWeight.w800,
                    color: HeyLaneColors.ink,
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Please scan your table QR stand or enter your table number to unlock the live menu and order to your seat.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.4,
                    color: HeyLaneColors.ink3,
                  ),
                ),
                const SizedBox(height: 12),
                _action(
                  primary: true,
                  label: 'Scan Table QR Code',
                  icon: Icons.qr_code_scanner_rounded,
                  onTap: widget.onScan,
                ),
                const SizedBox(height: 12),
                _action(
                  primary: false,
                  label: 'Enter Table Number',
                  icon: Icons.table_restaurant_outlined,
                  onTap: widget.onManualEntry,
                ),
                const SizedBox(height: 4),
              ],
            ),
          ),
        ),
      ),
    ),
  );

  Widget _action({
    required bool primary,
    required String label,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    final color = primary ? HeyLaneColors.white : HeyLaneColors.night;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(40),
        boxShadow: primary
            ? [
                BoxShadow(
                  color: HeyLaneColors.emerald.withValues(alpha: .25),
                  blurRadius: 20,
                  offset: const Offset(0, 7),
                ),
              ]
            : [],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(40),
        clipBehavior: Clip.antiAlias,
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(40),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: primary
                  ? [
                      HeyLaneColors.openGreen,
                      HeyLaneColors.emerald,
                      HeyLaneColors.emeraldDark,
                    ]
                  : [HeyLaneColors.white, HeyLaneColors.emeraldTint],
              stops: primary ? [0, .3, 1] : null,
            ),
            border: Border.all(
              color: primary ? HeyLaneColors.openGreen : HeyLaneColors.emerald,
              width: 1.5,
            ),
          ),
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 17),
              child: Row(
                children: [
                  Icon(icon, color: color, size: primary ? 29 : 25),
                  Container(
                    width: 1.5,
                    height: 28,
                    margin: const EdgeInsets.symmetric(horizontal: 12),
                    color: color.withValues(alpha: .3),
                  ),
                  Expanded(
                    child: Text(
                      label,
                      style: TextStyle(
                        color: color,
                        fontSize: primary ? 16 : 14,
                        height: 1.25,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Icon(Icons.chevron_right_rounded, color: color, size: 26),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _QrMotionPainter extends CustomPainter {
  _QrMotionPainter(this.animation) : super(repaint: animation);
  final Animation<double> animation;

  @override
  void paint(Canvas canvas, Size size) {
    final ring = (Offset.zero & size).deflate(5);
    final angle = animation.value * math.pi * 2 - math.pi / 2;
    canvas.drawOval(
      ring,
      Paint()
        ..color = HeyLaneColors.openGreen.withValues(alpha: .18)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4,
    );
    for (var i = 0; i < 24; i++) {
      final opacity = (i + 1) / 24;
      final start = angle - 1.7 + i * 1.7 / 24;
      canvas.drawArc(
        ring,
        start,
        1.7 / 24 + .02,
        false,
        Paint()
          ..color = HeyLaneColors.openGreen.withValues(alpha: opacity * .4)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 8
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3),
      );
      canvas.drawArc(
        ring,
        start,
        1.7 / 24 + .02,
        false,
        Paint()
          ..color = HeyLaneColors.emerald.withValues(alpha: opacity)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3
          ..strokeCap = StrokeCap.round,
      );
    }
    // A sinusoidal sweep reverses smoothly at the top and bottom of the QR.
    final travel = (1 - math.cos(animation.value * math.pi * 2)) / 2;
    final y = size.height / 2 - 18 + travel * 36;
    final left = Offset(size.width / 2 - 21, y);
    final right = Offset(size.width / 2 + 21, y);
    canvas.drawLine(
      left,
      right,
      Paint()
        ..color = HeyLaneColors.openGreen.withValues(alpha: .65)
        ..strokeWidth = 6
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3),
    );
    canvas.drawLine(
      left,
      right,
      Paint()
        ..color = HeyLaneColors.emerald
        ..strokeWidth = 2
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_QrMotionPainter oldDelegate) =>
      oldDelegate.animation != animation;
}

class _MintWaves extends CustomPainter {
  const _MintWaves();
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = HeyLaneColors.openGreen.withValues(alpha: .13);
    canvas.drawCircle(
      const Offset(-22, -25),
      math.min(size.width * .45, 135),
      paint,
    );
    canvas.drawCircle(
      const Offset(-28, -30),
      math.min(size.width * .28, 85),
      paint,
    );
    final w = size.width, h = size.height;
    canvas.drawPath(
      Path()
        ..moveTo(w * .35, h)
        ..cubicTo(w * .65, h - 65, w * .8, h + 20, w, h - 80)
        ..lineTo(w, h)
        ..close(),
      paint,
    );
    canvas.drawPath(
      Path()
        ..moveTo(w * .65, h)
        ..quadraticBezierTo(w * .8, h - 55, w, h - 40)
        ..lineTo(w, h)
        ..close(),
      paint..color = HeyLaneColors.openGreen.withValues(alpha: .24),
    );
  }

  @override
  bool shouldRepaint(_MintWaves oldDelegate) => false;
}
