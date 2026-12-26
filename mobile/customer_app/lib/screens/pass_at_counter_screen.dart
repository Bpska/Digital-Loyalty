import 'package:flutter/services.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';

/// PassAtCounterScreen: Full-screen presentation (floating tab bar is hidden).
/// - Background: nightDeep #071E18
/// - Large Konark wheel rotates slowly behind the card (24s per turn, linear).
/// - "Live · hh:mm:ss" chip ticking every second.
/// - Active pass card at 1.04 scale.
/// - Facts row: visits count, minimum bill (₹), time left.
/// - "Message the place" primary action button + "Pass terms" text button.
/// - Reduce Motion: stops rotation and disables sheen.
class PassAtCounterScreen extends StatefulWidget {
  final String placeName;
  final String kind;
  final String memberName;
  final String benefit;
  final String validity;
  final int visitCount;
  final int minBill;
  final String? passNumber;
  final String? discountSummary;
  final String? nonTransferableNote;

  const PassAtCounterScreen({
    super.key,
    this.placeName = 'Pass',
    this.kind = 'PASS',
    this.memberName = 'Member',
    this.benefit = 'Member Benefit',
    this.validity = 'Active',
    this.visitCount = 0,
    this.minBill = 0,
    this.passNumber,
    this.discountSummary,
    this.nonTransferableNote,
  });

  @override
  State<PassAtCounterScreen> createState() => _PassAtCounterScreenState();
}

class _PassAtCounterScreenState extends State<PassAtCounterScreen>
    with SingleTickerProviderStateMixin {
  AnimationController? _rotationController;
  late Stream<DateTime> _clockStream;

  @override
  void initState() {
    super.initState();
    _rotationController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 24),
    )..repeat();

    _clockStream = Stream.periodic(
      const Duration(seconds: 1),
      (_) => DateTime.now(),
    );
  }

  @override
  void dispose() {
    _rotationController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bool disableAnimations = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      backgroundColor: HeyLaneColors.nightDeep,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        foregroundColor: HeyLaneColors.textOnDark,
        elevation: 0,
        leading: IconButton(
          icon: const HeyLaneIcon(
            HeyLaneIconName.uiClose,
            size: 22,
            color: HeyLaneColors.textOnDark,
          ),
          onPressed: () => Navigator.of(context).pop(),
        ),
        centerTitle: true,
        title: Text(
          context.tr('Show at Counter'),
          style: HeyLaneType.title3(color: HeyLaneColors.textOnDark),
        ),
      ),
      body: Stack(
        fit: StackFit.expand,
        children: [
          // 1. Slow Rotating Big Konark Wheel behind card (24s / turn)
          Center(
            child: (!disableAnimations && _rotationController != null)
                ? RotationTransition(
                    turns: _rotationController!,
                    child: const _GiantWheelBackground(),
                  )
                : const _GiantWheelBackground(),
          ),

          // 2. Foreground Content
          SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(
                horizontal: HeyLaneSpacing.screenMargin,
                vertical: HeyLaneSpacing.s3,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  const SizedBox(height: 10),

                  // "Live · hh:mm:ss" anti-screenshot verification chip
                  StreamBuilder<DateTime>(
                    stream: _clockStream,
                    builder: (context, snapshot) {
                      final now = snapshot.data ?? DateTime.now();
                      final timeStr = DateFormat('HH:mm:ss').format(now);

                      return Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0x33007F5F), // emerald tint
                          borderRadius: HeyLaneRadius.borderFull,
                          border: Border.all(
                            color: HeyLaneColors.openGreen,
                            width: 1.0,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: HeyLaneColors.openGreen,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              context.tr("Live · {0}", {'0': timeStr}),
                              style: const TextStyle(
                                fontFamily: 'Geist',
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: HeyLaneColors.openGreen,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),

                  const SizedBox(height: 24),

                  // Active Card at 1.04 Scale
                  Transform.scale(
                    scale: 1.04,
                    child: PassCard(
                      placeName: widget.placeName,
                      kind: widget.kind,
                      memberName: widget.memberName,
                      benefit: widget.benefit,
                      validity: widget.validity,
                      isActive: true,
                    ),
                  ),

                  const SizedBox(height: 24),

                  if (widget.passNumber != null && widget.passNumber!.isNotEmpty) ...[
                    GestureDetector(
                      onTap: () {
                        Clipboard.setData(ClipboardData(text: widget.passNumber!));
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Pass number ${widget.passNumber} copied')),
                        );
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.nightSurface,
                          borderRadius: HeyLaneRadius.borderL,
                          border: Border.all(color: const Color(0x66F59E0B), width: 1.2),
                        ),
                        child: Column(
                          children: [
                            Text(
                              'OFFICIAL VIP PASS NUMBER',
                              style: HeyLaneType.caption(color: const Color(0xFFFCD34D))
                                  .copyWith(fontWeight: FontWeight.w700, letterSpacing: 1.1),
                            ),
                            const SizedBox(height: 6),
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  widget.passNumber!,
                                  style: const TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 22,
                                    fontWeight: FontWeight.w900,
                                    color: Colors.white,
                                    letterSpacing: 1.4,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                const Icon(Icons.copy_rounded, size: 16, color: Color(0xFFFCD34D)),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              widget.nonTransferableNote ??
                                  'Non-transferable · Original holder OTP/ID verified at desk',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  Text(
                    context.tr('Show this screen at billing'),
                    style: HeyLaneType.title3(color: HeyLaneColors.textOnDark),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.passNumber != null
                        ? context.tr('Front desk will verify your Pass # and original holder OTP/ID')
                        : context.tr('Cashier will note your active member benefit'),
                    textAlign: TextAlign.center,
                    style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
                  ),

                  const SizedBox(height: 24),

                  // Pass Facts Card (Visits, Min Bill, Validity)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.nightSurface,
                      borderRadius: HeyLaneRadius.borderL,
                      border: Border.all(color: HeyLaneColors.hairlineOnDark),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _PassFact(
                          label: context.tr('VISITS'),
                          value: '${widget.visitCount}',
                          unit: 'visits',
                        ),
                        Container(
                          width: 1,
                          height: 32,
                          color: HeyLaneColors.hairlineOnDark,
                        ),
                        _PassFact(
                          label: context.tr('MIN BILL'),
                          value: '₹${widget.minBill}',
                          unit: context.tr('per visit'),
                        ),
                        if (widget.discountSummary != null &&
                            widget.discountSummary!.isNotEmpty) ...[
                          Container(
                            width: 1,
                            height: 32,
                            color: HeyLaneColors.hairlineOnDark,
                          ),
                          _PassFact(
                            label: context.tr('DISCOUNT'),
                            value: widget.discountSummary!,
                            unit: context.tr('per visit'),
                          ),
                        ],
                      ],
                    ),
                  ),

                  const SizedBox(height: 32),

                  // Close Counter View
                  HeyLaneButton.emerald(
                    label: context.tr('Done'),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PassFact extends StatelessWidget {
  final String label;
  final String value;
  final String unit;

  const _PassFact({
    required this.label,
    required this.value,
    required this.unit,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          label,
          style: const TextStyle(
            fontFamily: 'Geist',
            fontSize: 10,
            fontWeight: FontWeight.w600,
            letterSpacing: 1.0,
            color: HeyLaneColors.textMutedOnDark,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: HeyLaneType.title3(color: HeyLaneColors.white),
        ),
        Text(
          unit,
          style: HeyLaneType.caption(color: HeyLaneColors.textSoftOnDark)
              .copyWith(fontSize: 10),
        ),
      ],
    );
  }
}

/// Giant subtle background wheel for pass-at-counter screen
class _GiantWheelBackground extends StatelessWidget {
  const _GiantWheelBackground();

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: const Size(440, 440),
      painter: _GiantWheelPainter(),
    );
  }
}

class _GiantWheelPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    const rOuter = 210.0;
    const rInner = 186.0;
    const r1 = 60.0;
    const r2 = 180.0;
    const n = 24;

    final rimPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..color = const Color(0x14F5B321); // subtle gold

    canvas.drawCircle(Offset(cx, cy), rOuter, rimPaint);
    canvas.drawCircle(Offset(cx, cy), rInner, rimPaint);

    final spokePaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.0
      ..strokeCap = StrokeCap.round
      ..color = const Color(0x12F5B321);

    for (int i = 0; i < n; i++) {
      final angle = i * (360.0 / n) * math.pi / 180.0;
      final x1 = cx + r1 * math.cos(angle);
      final y1 = cy + r1 * math.sin(angle);
      final x2 = cx + r2 * math.cos(angle);
      final y2 = cy + r2 * math.sin(angle);
      canvas.drawLine(Offset(x1, y1), Offset(x2, y2), spokePaint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
