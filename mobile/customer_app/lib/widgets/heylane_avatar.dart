import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// The signed-in customer's photo, shared by every account entry point.
class CurrentUserAvatar extends ConsumerWidget {
  const CurrentUserAvatar({
    super.key,
    required this.size,
    this.fallbackName = '',
    this.borderRadius,
  });

  final double size;
  final String fallbackName;
  final double? borderRadius;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(
      sessionControllerProvider.select((session) => session.value?.user),
    );
    final profile = user == null
        ? null
        : ref.watch(profileControllerProvider).asData?.value;
    return HeyLaneAvatar(
      name: profile?.name ?? user?.name ?? fallbackName,
      imageUrl: profile?.avatarUrl,
      size: size,
      borderRadius: borderRadius,
    );
  }
}

enum HeyLaneAvatarRing {
  none,
  pointsProgress, // Conic emerald arc (turns full gold when pass active)
  newVibe, // Gold-to-emerald sweep (grey if seen)
}

/// HeyLane Avatar:
/// - Initials: Uses avatar palette from tokens (5 colours, picked by hash of name).
/// - Points ring: Conic emerald arc showing progress; full gold when pass is active.
/// - New-vibe ring: Gold-to-emerald sweep; seen = grey ring.
class HeyLaneAvatar extends StatelessWidget {
  final String name;
  final double size;
  final Widget? image;
  final String? imageUrl;
  final HeyLaneAvatarRing ring;
  final double progress; // 0.0 to 1.0
  final bool isPassActive;
  final bool isVibeSeen;
  final double? borderRadius;
  final VoidCallback? onTap;

  const HeyLaneAvatar({
    super.key,
    required this.name,
    this.size = 40.0,
    this.image,
    this.imageUrl,
    this.ring = HeyLaneAvatarRing.none,
    this.progress = 0.0,
    this.isPassActive = false,
    this.isVibeSeen = false,
    this.borderRadius,
    this.onTap,
  });

  Color _pickPaletteColor(String str) {
    if (str.isEmpty) return HeyLaneColors.avatar[0];
    final int hash = str.codeUnits.fold(0, (prev, elem) => prev + elem);
    return HeyLaneColors.avatar[hash % HeyLaneColors.avatar.length];
  }

  String _getInitials(String str) {
    if (str.trim().isEmpty) return '?';
    final parts = str.trim().split(RegExp(r'\s+'));
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final bgColor = _pickPaletteColor(name);
    final initials = Center(
      child: Text(
        _getInitials(name),
        style: TextStyle(
          fontFamily: 'Geist',
          fontSize: size * 0.38,
          fontWeight: FontWeight.w600,
          color: HeyLaneColors.white,
        ),
      ),
    );
    final url = imageUrl?.trim();
    final content =
        image ??
        (url == null || url.isEmpty
            ? initials
            : HeyLaneNetworkImage(
                url: url,
                width: size,
                height: size,
                fallback: initials,
              ));
    final radius = borderRadius;
    final avatarCore = Container(
      width: size,
      height: size,
      decoration: radius != null
          ? BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(radius),
            )
          : BoxDecoration(color: bgColor, shape: BoxShape.circle),
      child: radius != null
          ? ClipRRect(
              borderRadius: BorderRadius.circular(radius),
              child: content,
            )
          : ClipOval(child: content),
    );

    if (ring == HeyLaneAvatarRing.none) {
      return GestureDetector(onTap: onTap, child: avatarCore);
    }

    // Wrap with custom painted ring
    return GestureDetector(
      onTap: onTap,
      child: CustomPaint(
        painter: _AvatarRingPainter(
          ringType: ring,
          progress: progress,
          isPassActive: isPassActive,
          isVibeSeen: isVibeSeen,
        ),
        child: Padding(padding: const EdgeInsets.all(3.5), child: avatarCore),
      ),
    );
  }
}

class _AvatarRingPainter extends CustomPainter {
  final HeyLaneAvatarRing ringType;
  final double progress;
  final bool isPassActive;
  final bool isVibeSeen;

  _AvatarRingPainter({
    required this.ringType,
    required this.progress,
    required this.isPassActive,
    required this.isVibeSeen,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width / 2) - 1.5;

    final basePaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..color = HeyLaneColors.track;

    canvas.drawCircle(center, radius, basePaint);

    if (ringType == HeyLaneAvatarRing.pointsProgress) {
      final activeColor = isPassActive
          ? HeyLaneColors.gold
          : HeyLaneColors.emerald;
      final sweepAngle =
          (isPassActive ? 1.0 : progress.clamp(0.0, 1.0)) * 2 * math.pi;

      final progressPaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..strokeCap = StrokeCap.round
        ..color = activeColor;

      canvas.drawArc(
        Rect.fromCircle(center: center, radius: radius),
        -math.pi / 2,
        sweepAngle,
        false,
        progressPaint,
      );
    } else if (ringType == HeyLaneAvatarRing.newVibe) {
      if (isVibeSeen) {
        final seenPaint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5
          ..color = HeyLaneColors.ink4.withValues(alpha: 0.4);
        canvas.drawCircle(center, radius, seenPaint);
      } else {
        final gradient = SweepGradient(
          colors: const [HeyLaneColors.gold, HeyLaneColors.emerald],
          transform: const GradientRotation(-math.pi / 2),
        );
        final rect = Rect.fromCircle(center: center, radius: radius);
        final vibePaint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5
          ..shader = gradient.createShader(rect);

        canvas.drawCircle(center, radius, vibePaint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _AvatarRingPainter oldDelegate) {
    return oldDelegate.ringType != ringType ||
        oldDelegate.progress != progress ||
        oldDelegate.isPassActive != isPassActive ||
        oldDelegate.isVibeSeen != isVibeSeen;
  }
}

/// Stacked avatars: overlap by -6 to -8 with 2px background ring
class HeyLaneStackedAvatars extends StatelessWidget {
  final List<String> names;
  final double size;
  final double overlap;
  final Color backgroundRingColor;

  const HeyLaneStackedAvatars({
    super.key,
    required this.names,
    this.size = 28.0,
    this.overlap = 8.0,
    this.backgroundRingColor = HeyLaneColors.white,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: size,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: List.generate(names.length, (index) {
          return Transform.translate(
            offset: Offset(-index * overlap, 0),
            child: Container(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: backgroundRingColor, width: 2.0),
              ),
              child: HeyLaneAvatar(name: names[index], size: size),
            ),
          );
        }),
      ),
    );
  }
}
