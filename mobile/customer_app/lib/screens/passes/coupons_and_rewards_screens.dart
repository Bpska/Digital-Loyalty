import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

class _TicketPalette {
  final Color bg;
  final Color fg;
  final Color subFg;
  final Color divider;
  const _TicketPalette({
    required this.bg,
    required this.fg,
    required this.subFg,
    required this.divider,
  });
}

const _couponPalettes = <_TicketPalette>[
  _TicketPalette(
    bg: Color(0xFFF5B321), // Warm Gold
    fg: Color(0xFF1A160B),
    subFg: Color(0xFF4F4014),
    divider: Color(0x667A5F12),
  ),
  _TicketPalette(
    bg: Color(0xFF0E5A44), // Deep Emerald
    fg: Color(0xFFFFFFFF),
    subFg: Color(0xFFD1FAE5),
    divider: Color(0x66A7F3D0),
  ),
  _TicketPalette(
    bg: Color(0xFFD95338), // Terracotta Coral
    fg: Color(0xFFFFFFFF),
    subFg: Color(0xFFFFE4DE),
    divider: Color(0x66FECACA),
  ),
  _TicketPalette(
    bg: Color(0xFF233B6E), // Royal Indigo
    fg: Color(0xFFFFFFFF),
    subFg: Color(0xFFDBEAFE),
    divider: Color(0x66BFDBFE),
  ),
  _TicketPalette(
    bg: Color(0xFF6B2D5C), // Plum Berry
    fg: Color(0xFFFFFFFF),
    subFg: Color(0xFFFCE7F3),
    divider: Color(0x66FBCFE8),
  ),
  _TicketPalette(
    bg: Color(0xFF0E7480), // Ocean Teal
    fg: Color(0xFFFFFFFF),
    subFg: Color(0xFFCFFAFE),
    divider: Color(0x66A5F3FC),
  ),
];

/// Perforated ticket-stub coupon card inspired by the physical HeyLane Offer Ticket,
/// with distinct rotating color palettes per coupon.
class CouponTicketCard extends StatefulWidget {
  final CustomerCoupon coupon;
  final int paletteIndex;

  const CouponTicketCard({
    super.key,
    required this.coupon,
    this.paletteIndex = 0,
  });

  @override
  State<CouponTicketCard> createState() => _CouponTicketCardState();
}

class _CouponTicketCardState extends State<CouponTicketCard> {
  bool _pressed = false;

  void _copyCode() {
    final code = (widget.coupon.code ?? '').trim();
    if (code.isEmpty) return;
    HapticFeedback.selectionClick();
    Clipboard.setData(ClipboardData(text: code));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(context.tr('Coupon "{0}" copied!', {'0': code})),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final palette = _couponPalettes[widget.paletteIndex % _couponPalettes.length];
    final code = (widget.coupon.code ?? '').trim();
    final expiry = widget.coupon.expiresAt != null
        ? DateFormat('d MMM').format(widget.coupon.expiresAt!.toLocal())
        : null;

    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) {
        setState(() => _pressed = false);
        _copyCode();
      },
      onTapCancel: () => setState(() => _pressed = false),
      child: AnimatedScale(
        scale: _pressed ? 0.98 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: Container(
          margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
          decoration: BoxDecoration(
            boxShadow: [
              BoxShadow(
                color: palette.bg.withValues(alpha: 0.28),
                blurRadius: 16,
                offset: const Offset(0, 7),
              ),
            ],
          ),
          child: ClipPath(
            clipper: const _TicketStubClipper(notchXFraction: 0.30, notchRadius: 8),
            child: Container(
              constraints: const BoxConstraints(minHeight: 96),
              decoration: BoxDecoration(
                color: palette.bg,
                borderRadius: BorderRadius.circular(18),
              ),
              child: IntrinsicHeight(
                child: Row(
                  children: [
                    // Left Stub: Code / Offer label
                    Expanded(
                      flex: 30,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              code.isNotEmpty ? code : context.tr('OFFER'),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontFamily: 'Geist',
                                fontSize: code.length > 8 ? 13 : 16,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.6,
                                color: palette.fg,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                              decoration: BoxDecoration(
                                color: palette.fg.withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    code.isNotEmpty
                                        ? Icons.copy_rounded
                                        : Icons.local_offer_rounded,
                                    size: 10,
                                    color: palette.fg,
                                  ),
                                  const SizedBox(width: 3),
                                  Text(
                                    code.isNotEmpty
                                        ? context.tr('TAP COPY')
                                        : context.tr('COUPON'),
                                    style: TextStyle(
                                      fontSize: 9,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.5,
                                      color: palette.fg,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    // Vertical dashed tear line
                    SizedBox(
                      width: 2,
                      child: CustomPaint(
                        painter: _VerticalDashedLinePainter(color: palette.divider),
                      ),
                    ),
                    // Right Ticket Body: Business, Title, Description, Expiry
                    Expanded(
                      flex: 70,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(14, 14, 16, 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    widget.coupon.businessName.toUpperCase(),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.8,
                                      color: palette.subFg,
                                    ),
                                  ),
                                ),
                                if (expiry != null)
                                  Text(
                                    context.tr('Till {0}', {'0': expiry}),
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                      color: palette.subFg,
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Text(
                              widget.coupon.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontFamily: 'Geist',
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: palette.fg,
                              ),
                            ),
                            if (widget.coupon.description.isNotEmpty) ...[
                              const SizedBox(height: 3),
                              Text(
                                widget.coupon.description,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  height: 1.3,
                                  color: palette.subFg,
                                ),
                              ),
                            ],
                          ],
                        ),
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
  }
}

class _TicketStubClipper extends CustomClipper<Path> {
  final double notchXFraction;
  final double notchRadius;

  const _TicketStubClipper({
    this.notchXFraction = 0.30,
    this.notchRadius = 8,
  });

  @override
  Path getClip(Size size) {
    final notchX = size.width * notchXFraction;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          Offset.zero & size,
          const Radius.circular(18),
        ),
      );
    final topNotch = Path()
      ..addOval(Rect.fromCircle(center: Offset(notchX, 0), radius: notchRadius));
    final bottomNotch = Path()
      ..addOval(Rect.fromCircle(center: Offset(notchX, size.height), radius: notchRadius));
    return Path.combine(
      PathOperation.difference,
      Path.combine(PathOperation.difference, path, topNotch),
      bottomNotch,
    );
  }

  @override
  bool shouldReclip(covariant _TicketStubClipper oldClipper) =>
      oldClipper.notchXFraction != notchXFraction ||
      oldClipper.notchRadius != notchRadius;
}

class _VerticalDashedLinePainter extends CustomPainter {
  final Color color;
  const _VerticalDashedLinePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    const dash = 4.0;
    const gap = 4.0;
    double y = 12;
    while (y < size.height - 12) {
      canvas.drawLine(Offset(size.width / 2, y), Offset(size.width / 2, y + dash), paint);
      y += dash + gap;
    }
  }

  @override
  bool shouldRepaint(covariant _VerticalDashedLinePainter oldDelegate) =>
      oldDelegate.color != color;
}

class _SerratedRewardTicketClipper extends CustomClipper<Path> {
  final int teethCount;

  const _SerratedRewardTicketClipper({this.teethCount = 22});

  @override
  Path getClip(Size size) {
    const double toothHeight = 4.5;
    const double notchRadius = 7.5;
    final path = Path();
    final toothW = size.width / teethCount;
    path.moveTo(0, toothHeight);
    for (int i = 0; i < teethCount; i++) {
      final midX = (i + 0.5) * toothW;
      final nextX = (i + 1) * toothW;
      path.lineTo(midX, 0);
      path.lineTo(nextX, toothHeight);
    }
    final notchY = size.height * 0.56;
    path.lineTo(size.width, notchY - notchRadius);
    path.arcToPoint(
      Offset(size.width, notchY + notchRadius),
      radius: const Radius.circular(notchRadius),
      clockwise: false,
    );
    path.lineTo(size.width, size.height - 14);
    path.quadraticBezierTo(size.width, size.height, size.width - 14, size.height);
    path.lineTo(14, size.height);
    path.quadraticBezierTo(0, size.height, 0, size.height - 14);
    path.lineTo(0, notchY + notchRadius);
    path.arcToPoint(
      Offset(0, notchY - notchRadius),
      radius: const Radius.circular(notchRadius),
      clockwise: false,
    );
    path.close();
    return path;
  }

  @override
  bool shouldReclip(covariant _SerratedRewardTicketClipper oldClipper) =>
      oldClipper.teethCount != teethCount;
}

/// Handcrafted physical boutique reward voucher matching HeyLane's warm paper,
/// deep forest ink, and brass-gold typography.
class LoyaltyRewardVoucherCard extends StatefulWidget {
  final CustomerReward reward;
  final int colorIndex;

  const LoyaltyRewardVoucherCard({
    super.key,
    required this.reward,
    this.colorIndex = 0,
  });

  @override
  State<LoyaltyRewardVoucherCard> createState() =>
      _LoyaltyRewardVoucherCardState();
}

class _LoyaltyRewardVoucherCardState extends State<LoyaltyRewardVoucherCard> {
  bool _pressed = false;

  void _openSpotlight() {
    HapticFeedback.selectionClick();
    showDialog<void>(
      context: context,
      barrierColor: Colors.black54,
      builder: (ctx) => _RewardSpotlightDialog(reward: widget.reward),
    );
  }

  @override
  Widget build(BuildContext context) {
    final unlocked = widget.reward.status.toLowerCase() == 'unlocked';
    final code = (widget.reward.code ?? '').trim();
    final isDark = context.heyLane.isDark;
    final inkCol = isDark ? const Color(0xFFF4F1EA) : const Color(0xFF0E211B);
    final mutedCol = isDark ? const Color(0xFFA3B2AC) : const Color(0xFF5D6A64);
    final expiry = widget.reward.expiresAt != null
        ? DateFormat('d MMM').format(widget.reward.expiresAt!.toLocal())
        : null;

    final cardGradient = unlocked
        ? LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: isDark
                ? const [Color(0xFF162822), Color(0xFF0F1E19)]
                : const [Color(0xFFFFFFFF), Color(0xFFF6FBF8)],
          )
        : LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: isDark
                ? const [Color(0xFF181E1C), Color(0xFF131816)]
                : const [Color(0xFFFFFFFF), Color(0xFFF7F5F0)],
          );

    final borderCol = unlocked
        ? (isDark
            ? const Color(0xFF2CC896).withValues(alpha: 0.30)
            : const Color(0xFF006B57).withValues(alpha: 0.22))
        : (isDark
            ? Colors.white.withValues(alpha: 0.10)
            : Colors.black.withValues(alpha: 0.07));

    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) {
        setState(() => _pressed = false);
        _openSpotlight();
      },
      onTapCancel: () => setState(() => _pressed = false),
      child: AnimatedScale(
        scale: _pressed ? 0.985 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: Container(
          margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
          decoration: BoxDecoration(
            gradient: cardGradient,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: borderCol, width: 1.1),
            boxShadow: [
              BoxShadow(
                color: unlocked
                    ? const Color(0xFF006B57)
                        .withValues(alpha: isDark ? 0.16 : 0.08)
                    : Colors.black.withValues(alpha: isDark ? 0.22 : 0.045),
                blurRadius: 18,
                offset: const Offset(0, 7),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(19),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Left vertical accent ribbon
                  Container(
                    width: 4.5,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: unlocked
                            ? const [Color(0xFF0E7C5D), Color(0xFFF5B321)]
                            : [
                                mutedCol.withValues(alpha: 0.35),
                                mutedCol.withValues(alpha: 0.12),
                              ],
                      ),
                    ),
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
                      child: Row(
                        children: [
                          // Rounded-square medallion icon
                          Container(
                            width: 48,
                            height: 48,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(14),
                              gradient: unlocked
                                  ? const LinearGradient(
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                      colors: [
                                        Color(0xFF0A5C47),
                                        Color(0xFF063A2C),
                                      ],
                                    )
                                  : null,
                              color: unlocked
                                  ? null
                                  : (isDark
                                      ? Colors.white.withValues(alpha: 0.06)
                                      : const Color(0xFFEEECE5)),
                              border: Border.all(
                                color: unlocked
                                    ? const Color(0xFFF5B321)
                                        .withValues(alpha: 0.45)
                                    : borderCol,
                              ),
                            ),
                            child: Icon(
                              unlocked
                                  ? Icons.card_giftcard_rounded
                                  : Icons.lock_outline_rounded,
                              size: 22,
                              color: unlocked
                                  ? const Color(0xFFFCD34D)
                                  : mutedCol,
                            ),
                          ),
                          const SizedBox(width: 13),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Row(
                                  children: [
                                    Flexible(
                                      child: Text(
                                        widget.reward.businessName.toUpperCase(),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontFamily: 'Geist',
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w700,
                                          letterSpacing: 0.9,
                                          color: unlocked
                                              ? (isDark
                                                  ? const Color(0xFF5EEAD4)
                                                  : const Color(0xFF006B57))
                                              : mutedCol,
                                        ),
                                      ),
                                    ),
                                    if (unlocked) ...[
                                      const SizedBox(width: 6),
                                      Container(
                                        width: 5,
                                        height: 5,
                                        decoration: const BoxDecoration(
                                          color: Color(0xFF16A34A),
                                          shape: BoxShape.circle,
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  widget.reward.title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 15.5,
                                    fontWeight: FontWeight.w800,
                                    height: 1.22,
                                    letterSpacing: -0.2,
                                    color: inkCol,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Row(
                                  children: [
                                    Icon(
                                      unlocked
                                          ? Icons.verified_rounded
                                          : Icons.timelapse_rounded,
                                      size: 13,
                                      color: unlocked
                                          ? const Color(0xFF0E7C5D)
                                          : mutedCol,
                                    ),
                                    const SizedBox(width: 4),
                                    Flexible(
                                      child: Text(
                                        expiry != null
                                            ? context.tr(
                                                'Valid till {0}',
                                                {'0': expiry},
                                              )
                                            : (unlocked
                                                ? context.tr('Ready to redeem')
                                                : context.tr('Keep visiting to unlock')),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontFamily: 'Geist',
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w500,
                                          color: mutedCol,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 10),
                          // Right CTA / Status pill
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              gradient: unlocked
                                  ? const LinearGradient(
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                      colors: [
                                        Color(0xFF0A634C),
                                        Color(0xFF063D2F),
                                      ],
                                    )
                                  : null,
                              color: unlocked
                                  ? null
                                  : (isDark
                                      ? Colors.white.withValues(alpha: 0.07)
                                      : Colors.black.withValues(alpha: 0.05)),
                              borderRadius: BorderRadius.circular(999),
                              boxShadow: unlocked
                                  ? [
                                      BoxShadow(
                                        color: const Color(0xFF006B57)
                                            .withValues(alpha: 0.28),
                                        blurRadius: 10,
                                        offset: const Offset(0, 3),
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  unlocked
                                      ? (code.isNotEmpty
                                          ? code
                                          : context.tr('Claim'))
                                      : widget.reward.status,
                                  style: TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.2,
                                    color: unlocked ? Colors.white : mutedCol,
                                  ),
                                ),
                                if (unlocked) ...[
                                  const SizedBox(width: 2),
                                  const Icon(
                                    Icons.chevron_right_rounded,
                                    size: 15,
                                    color: Colors.white,
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RewardSpotlightDialog extends StatelessWidget {
  final CustomerReward reward;

  const _RewardSpotlightDialog({required this.reward});

  @override
  Widget build(BuildContext context) {
    final unlocked = reward.status.toLowerCase() == 'unlocked';
    final code = (reward.code ?? '').trim();

    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
      child: Container(
        padding: const EdgeInsets.fromLTRB(22, 18, 22, 22),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          color: const Color(0xFF0B2E23),
          border: Border.all(color: const Color(0x4DE8B547), width: 1.1),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.40),
              blurRadius: 28,
              offset: const Offset(0, 14),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Text(
                  reward.businessName.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                    color: Color(0xFFE8B547),
                  ),
                ),
                const Spacer(),
                GestureDetector(
                  onTap: () => Navigator.of(context).pop(),
                  child: Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.10),
                    ),
                    child: const Icon(Icons.close_rounded, color: Colors.white, size: 17),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            ClipPath(
              clipper: const _SerratedRewardTicketClipper(teethCount: 16),
              child: Container(
                width: double.infinity,
                color: const Color(0xFFFBF7EE),
                padding: const EdgeInsets.fromLTRB(18, 22, 18, 20),
                child: Column(
                  children: [
                    Container(
                      width: 60,
                      height: 60,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: unlocked
                            ? const Color(0x22D4A137)
                            : const Color(0x14000000),
                        border: Border.all(
                          color: unlocked
                              ? const Color(0xFFD4A137)
                              : const Color(0xFFBEB7A6),
                          width: 1.5,
                        ),
                      ),
                      child: Icon(
                        unlocked
                            ? Icons.card_giftcard_rounded
                            : Icons.lock_outline_rounded,
                        size: 28,
                        color: unlocked
                            ? const Color(0xFF9E6E0B)
                            : const Color(0xFF6B6A64),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      reward.title,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 19,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF12261F),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      unlocked
                          ? context.tr('Show or copy this voucher at {0}.', {'0': reward.businessName})
                          : context.tr('Keep visiting {0} to unlock this perk.', {'0': reward.businessName}),
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 12.5,
                        height: 1.4,
                        color: Color(0xFF5D665F),
                      ),
                    ),
                    if (unlocked && code.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 7,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFF0E5A44).withValues(alpha: 0.10),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: const Color(0xFF0E5A44).withValues(alpha: 0.35),
                          ),
                        ),
                        child: Text(
                          code,
                          style: const TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.2,
                            color: Color(0xFF0B3D2E),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
            SizedBox(
              width: double.infinity,
              height: 46,
              child: FilledButton(
                onPressed: () {
                  if (unlocked && code.isNotEmpty) {
                    Clipboard.setData(ClipboardData(text: code));
                    Navigator.of(context).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(context.tr('Reward code "{0}" copied!', {'0': code})),
                      ),
                    );
                  } else {
                    Navigator.of(context).pop();
                  }
                },
                style: FilledButton.styleFrom(
                  backgroundColor: unlocked
                      ? const Color(0xFFE8B547)
                      : Colors.white.withValues(alpha: 0.14),
                  foregroundColor: unlocked
                      ? const Color(0xFF141E19)
                      : Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: Text(
                  unlocked
                      ? (code.isNotEmpty ? context.tr('Copy Code') : context.tr('Claim'))
                      : context.tr('Close'),
                  style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Separate page displaying all Coupon Codes with ticket-stub styling.
class AllCouponsScreen extends StatelessWidget {
  final List<CustomerCoupon> coupons;

  const AllCouponsScreen({super.key, required this.coupons});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Text(
          context.tr('All Coupon Codes'),
          style: HeyLaneType.title2(color: context.heyLane.text),
        ),
      ),
      body: coupons.isEmpty
          ? Center(
              child: Text(
                context.tr('No coupons available right now'),
                style: HeyLaneType.body(color: context.heyLane.muted),
              ),
            )
          : ListView.builder(
              padding: const EdgeInsets.fromLTRB(
                HeyLaneSpacing.screenMargin,
                8,
                HeyLaneSpacing.screenMargin,
                32,
              ),
              itemCount: coupons.length,
              itemBuilder: (_, idx) => CouponTicketCard(
                coupon: coupons[idx],
                paletteIndex: idx,
              ),
            ),
    );
  }
}

class MyRewardsScreen extends StatelessWidget {
  const MyRewardsScreen({super.key, required this.rewards, required this.coupons});

  final List<CustomerReward> rewards;
  final List<CustomerCoupon> coupons;

  @override
  Widget build(BuildContext context) {
    final claimed = coupons.where((coupon) => coupon.claimed).toList();
    final used = rewards.where((reward) => ['claimed', 'redeemed'].contains(reward.status.toLowerCase()));
    final appearance = context.heyLane;
    return Scaffold(
      backgroundColor: appearance.background,
      appBar: AppBar(title: Text(context.tr('My Rewards'))),
      body: ListView(
        padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
        children: [
          Text(context.tr('Claimed gifts and offers'), style: HeyLaneType.title3(color: appearance.text)),
          const SizedBox(height: 8),
          if (claimed.isEmpty && used.isEmpty)
            Text(context.tr('No claimed gifts or offers yet.'), style: HeyLaneType.bodyS(color: appearance.secondaryText)),
          for (final reward in used)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(Icons.card_giftcard_outlined, color: appearance.accent),
              title: Text(reward.title),
              subtitle: Text(reward.businessName),
              trailing: Text(context.tr(reward.status.toLowerCase() == 'redeemed' ? 'Redeemed' : 'Claimed')),
            ),
          for (final coupon in claimed)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(Icons.local_offer_outlined, color: appearance.accent),
              title: Text(coupon.title),
              subtitle: Text(coupon.businessName),
              trailing: Text(context.tr('Claimed')),
            ),
          const SizedBox(height: 16),
          OutlinedButton(
            onPressed: () => Navigator.of(context).push<void>(MaterialPageRoute(
              builder: (_) => AllRewardsScreen(rewards: rewards),
            )),
            child: Text(context.tr('View loyalty rewards')),
          ),
          OutlinedButton(
            onPressed: () => Navigator.of(context).push<void>(MaterialPageRoute(
              builder: (_) => AllCouponsScreen(coupons: coupons),
            )),
            child: Text(context.tr('View coupon codes')),
          ),
        ],
      ),
    );
  }
}

/// Separate panel/page displaying all Loyalty Rewards with warm HeyLane styling.
class AllRewardsScreen extends StatefulWidget {
  final List<CustomerReward> rewards;

  const AllRewardsScreen({super.key, required this.rewards});

  @override
  State<AllRewardsScreen> createState() => _AllRewardsScreenState();
}

class _AllRewardsScreenState extends State<AllRewardsScreen> {
  int _filter = 0; // 0 = All, 1 = Unlocked, 2 = In Progress

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final unlockedCount = widget.rewards
        .where((r) => r.status.toLowerCase() == 'unlocked')
        .length;
    final filtered = widget.rewards.where((r) {
      final unlocked = r.status.toLowerCase() == 'unlocked';
      if (_filter == 1) return unlocked;
      if (_filter == 2) return !unlocked;
      return true;
    }).toList();

    final tabs = [
      context.tr('All'),
      context.tr('Unlocked'),
      context.tr('In progress'),
    ];

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Text(
          context.tr('Loyalty Rewards'),
          style: HeyLaneType.title2(color: context.heyLane.text)
              .copyWith(fontWeight: FontWeight.w800),
        ),
      ),
      body: Column(
        children: [
          // Clean summary banner
          Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              4,
              HeyLaneSpacing.screenMargin,
              12,
            ),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF083E30), Color(0xFF0E644D)],
                ),
                borderRadius: BorderRadius.circular(18),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF006B57).withValues(alpha: 0.22),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.card_giftcard_rounded,
                      color: Color(0xFFFCD34D),
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.tr('{0} Ready to Claim', {'0': unlockedCount}),
                          style: const TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          context.tr(
                            '{0} total partner perks available in your wallet',
                            {'0': widget.rewards.length},
                          ),
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 12,
                            color: Colors.white.withValues(alpha: 0.80),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Smooth gliding segmented filter bar
          Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              0,
              HeyLaneSpacing.screenMargin,
              14,
            ),
            child: Container(
              height: 44,
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF1C2321)
                    : Colors.white.withValues(alpha: 0.90),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(
                  color: isDark
                      ? Colors.white.withValues(alpha: 0.12)
                      : Colors.black.withValues(alpha: 0.08),
                ),
              ),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final segW = constraints.maxWidth / tabs.length;
                  return Stack(
                    children: [
                      AnimatedPositioned(
                        duration: const Duration(milliseconds: 280),
                        curve: Curves.easeOutQuart,
                        left: _filter * segW,
                        top: 0,
                        bottom: 0,
                        width: segW,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(999),
                            gradient: const LinearGradient(
                              colors: [Color(0xFF0A634C), Color(0xFF063D2F)],
                            ),
                          ),
                        ),
                      ),
                      Row(
                        children: List.generate(tabs.length, (i) {
                          final selected = _filter == i;
                          return Expanded(
                            child: GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onTap: () {
                                HapticFeedback.selectionClick();
                                setState(() => _filter = i);
                              },
                              child: Center(
                                child: AnimatedDefaultTextStyle(
                                  duration: const Duration(milliseconds: 220),
                                  style: TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 12.5,
                                    fontWeight: selected
                                        ? FontWeight.w800
                                        : FontWeight.w600,
                                    color: selected
                                        ? Colors.white
                                        : context.heyLane.text,
                                  ),
                                  child: Text(tabs[i]),
                                ),
                              ),
                            ),
                          );
                        }),
                      ),
                    ],
                  );
                },
              ),
            ),
          ),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.card_giftcard_outlined,
                          size: 40,
                          color: context.heyLane.muted.withValues(alpha: 0.5),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          context.tr('No matching rewards'),
                          style: HeyLaneType.body(color: context.heyLane.muted),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(
                      HeyLaneSpacing.screenMargin,
                      4,
                      HeyLaneSpacing.screenMargin,
                      32,
                    ),
                    itemCount: filtered.length,
                    itemBuilder: (_, idx) => LoyaltyRewardVoucherCard(
                      reward: filtered[idx],
                      colorIndex: idx,
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
