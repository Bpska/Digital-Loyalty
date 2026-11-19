import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// HeyLaneNetworkImage
/// A fail-safe image loader for HeyLane.
/// Guaranteed to never crash or throw unhandled exceptions on invalid, empty, or non-HTTP URIs.
class HeyLaneNetworkImage extends StatelessWidget {
  final String? url;
  final double? width;
  final double? height;
  final BoxFit fit;
  final BorderRadius? borderRadius;
  final HeyLaneIconName fallbackIcon;

  const HeyLaneNetworkImage({
    super.key,
    required this.url,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.fallbackIcon = HeyLaneIconName.uiPlace,
  });

  bool _isValidHttpUrl(String? u) {
    if (u == null) return false;
    final trimmed = u.trim();
    if (trimmed.isEmpty) return false;
    final uri = Uri.tryParse(trimmed);
    if (uri == null) return false;
    return uri.hasScheme && (uri.scheme == 'http' || uri.scheme == 'https') && uri.host.isNotEmpty;
  }

  Widget _buildFallback(BuildContext context) {
    return Container(
      width: width,
      height: height,
      color: HeyLaneColors.paper2,
      child: Center(
        child: HeyLaneIcon(fallbackIcon, size: 24, color: HeyLaneColors.ink3),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    Widget content;
    if (!_isValidHttpUrl(url)) {
      content = _buildFallback(context);
    } else {
      content = Image.network(
        url!.trim(),
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (context, error, stackTrace) => _buildFallback(context),
      );
    }

    if (borderRadius != null) {
      return ClipRRect(
        borderRadius: borderRadius!,
        child: content,
      );
    }
    return content;
  }
}
