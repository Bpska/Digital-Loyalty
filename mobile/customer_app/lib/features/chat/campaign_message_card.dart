import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

class CampaignMessageCard extends StatelessWidget {
  final Map<String, dynamic> data;

  const CampaignMessageCard({super.key, required this.data});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 4),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HeyLaneColors.emerald.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (data['imageUrl'] != null && (data['imageUrl'] as String).isNotEmpty)
            ClipRRect(
              borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
              child: CachedNetworkImage(
                imageUrl: data['imageUrl'] as String,
                width: double.infinity,
                height: 160,
                fit: BoxFit.cover,
                placeholder: (_, __) => Container(height: 160, color: context.heyLane.surfaceMuted),
                errorWidget: (_, __, ___) => Container(height: 160, color: context.heyLane.surfaceMuted),
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: HeyLaneColors.emerald.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    'CAMPAIGN',
                    style: TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      color: context.heyLane.accent,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  data['title'] as String? ?? '',
                  style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 16),
                ),
                if (data['description'] != null && (data['description'] as String).isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    data['description'] as String,
                    style: HeyLaneType.body(color: context.heyLane.secondaryText),
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
                if (data['validTill'] != null && (data['validTill'] as String).isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Valid till: ${data['validTill']}',
                    style: const TextStyle(fontFamily: 'Geist', fontSize: 12, color: HeyLaneColors.gold),
                  ),
                ],
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => _handleCTA(context),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HeyLaneColors.emerald,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      elevation: 0,
                    ),
                    child: Text(data['ctaText'] as String? ?? 'Learn More'),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _handleCTA(BuildContext context) {
    final action = data['ctaAction'] as String? ?? 'open_chat';
    switch (action) {
      case 'open_booking':
        Navigator.pushNamed(context, '/booking', arguments: data);
      case 'open_map':
        Navigator.pushNamed(context, '/map', arguments: data);
      default:
        break;
    }
  }
}
