import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';

enum HeyLanePinType {
  dot,
  badge,
  selectedPill,
  cluster,
  youPuck,
}

/// HeyLane Map Marker View:
/// Rendered as native widget markers to support smooth 60fps animations.
/// - Dot (zoom <= 13): 12pt emerald or gold if user has points/pass, with 2pt white edge.
/// - Badge pin (zoom 14-16): 40pt white rounded square radius 14, category icon 24, short tail, ground shadow.
/// - Has points/pass variant: gold 2.5pt ring, gold tail, night medallion with gold star.
/// - Friends-went variant: 22pt avatar bottom-left. Max 2 extra marks per pin.
/// - Selected: grows into night pill (photo 36 with gold ring, name 14/600, "650 m · Open").
/// - Cluster: 48pt night circle, gold number, 4pt white ring.
/// - "You" puck: gold-ringed night puck with heading cone (never Google's blue dot).
class HeyLaneMapPinWidget extends StatelessWidget {
  final HeyLanePinType type;
  final String categoryKey; // e.g. "cafe", "grocery", "pharmacy", "restaurant", "salon", "stay", "clinic", "ride"
  final bool hasPointsOrPass;
  final String? friendName;
  final String placeName;
  final String metaText;
  final int clusterCount;
  final bool isNight;
  final VoidCallback? onTap;

  const HeyLaneMapPinWidget({
    super.key,
    this.type = HeyLanePinType.badge,
    required this.categoryKey,
    this.hasPointsOrPass = false,
    this.friendName,
    this.placeName = '',
    this.metaText = '',
    this.clusterCount = 8,
    this.isNight = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    Widget content;

    switch (type) {
      case HeyLanePinType.dot:
        content = _buildDot();
        break;
      case HeyLanePinType.badge:
        content = _buildBadge();
        break;
      case HeyLanePinType.selectedPill:
        content = _buildSelectedPill();
        break;
      case HeyLanePinType.cluster:
        content = _buildCluster();
        break;
      case HeyLanePinType.youPuck:
        content = _buildYouPuck();
        break;
    }

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: content,
    );
  }

  // 1. Dot Pin (12pt, 2pt white edge, emerald or gold if points)
  Widget _buildDot() {
    final color = hasPointsOrPass ? HeyLaneColors.gold : HeyLaneColors.emerald;

    return Container(
      width: 16,
      height: 16,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: HeyLaneColors.white, width: 2.0),
        boxShadow: const [
          BoxShadow(
            color: Color(0x33000000),
            blurRadius: 4,
            offset: Offset(0, 2),
          ),
        ],
      ),
    );
  }

  // 2. Badge Pin (40pt white rounded square radius 14, category icon, tail, shadow)
  Widget _buildBadge() {
    final assetName = hasPointsOrPass
        ? 'pin-$categoryKey-points.svg'
        : 'pin-$categoryKey.svg';

    return SizedBox(
      width: 44,
      height: 52,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.topCenter,
        children: [
          // SVG badge pin with tail
          SvgPicture.asset(
            'assets/pins/$assetName',
            width: 44,
            height: 50,
          ),

          // Friend avatar badge bottom-left (if friends went)
          if (friendName != null)
            Positioned(
              left: -4,
              bottom: 4,
              child: Container(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: HeyLaneColors.white, width: 1.5),
                ),
                child: HeyLaneAvatar(
                  name: friendName!,
                  size: 20,
                ),
              ),
            ),
        ],
      ),
    );
  }

  // 3. Selected Night Pill (Photo 36 with gold ring, name 14/600, "650 m · Open")
  Widget _buildSelectedPill() {
    return Container(
      padding: const EdgeInsets.fromLTRB(6, 6, 16, 6),
      decoration: BoxDecoration(
        color: HeyLaneColors.night,
        borderRadius: HeyLaneRadius.borderFull,
        border: Border.all(color: HeyLaneColors.gold, width: 1.5),
        boxShadow: const [
          BoxShadow(
            color: Color(0x590B3328), // 0 14px 32px rgba(11,51,40,0.35)
            offset: Offset(0, 10),
            blurRadius: 24,
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Photo circle with gold ring
          Container(
            padding: const EdgeInsets.all(2.0),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: HeyLaneColors.gold, width: 1.5),
            ),
            child: HeyLaneAvatar(
              name: placeName,
              size: 32,
            ),
          ),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                placeName,
                style: const TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: HeyLaneColors.white,
                ),
              ),
              Text(
                metaText.isNotEmpty ? metaText : '650 m · Open now',
                style: const TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 11,
                  color: HeyLaneColors.textSoftOnDark,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // 4. Cluster Pin (48pt night circle, gold number, 4pt white ring)
  Widget _buildCluster() {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: HeyLaneColors.night,
        shape: BoxShape.circle,
        border: Border.all(color: HeyLaneColors.white, width: 3.5),
        boxShadow: const [
          BoxShadow(
            color: Color(0x400B3328),
            offset: Offset(0, 4),
            blurRadius: 12,
          ),
        ],
      ),
      alignment: Alignment.center,
      child: Text(
        clusterCount.toString(),
        style: const TextStyle(
          fontFamily: 'Bricolage Grotesque',
          fontSize: 18,
          fontWeight: FontWeight.w700,
          color: HeyLaneColors.gold,
        ),
      ),
    );
  }

  // 5. "You" Puck (Gold-ringed night puck with heading cone)
  Widget _buildYouPuck() {
    final assetName = isNight ? 'you-puck-night.svg' : 'you-puck-day.svg';

    return SvgPicture.asset(
      'assets/pins/$assetName',
      width: 44,
      height: 44,
    );
  }
}
