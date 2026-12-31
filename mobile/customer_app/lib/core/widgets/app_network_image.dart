import 'package:cached_network_image/cached_network_image.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/image/app_image_cache_config.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';

/// A high-performance image widget designed for zero layout-shift (CLS = 0),
/// automatic server thumbnail selection, and bounded memory caching.
class AppNetworkImage extends StatelessWidget {
  const AppNetworkImage({
    super.key,
    required this.imageUrl,
    this.category,
    this.aspectRatio,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.placeholder,
    this.errorWidget,
    this.fallbackIcon = Icons.image_outlined,
    this.cacheWidth,
    this.cacheHeight,
    this.fadeInDuration = const Duration(milliseconds: 180),
  });

  /// The raw image URL. Will be automatically optimized for thumbnail size.
  final String? imageUrl;

  /// Semantic category for thumbnail dimension resolution.
  final ImageCategory? category;

  /// Fixed aspect ratio to prevent layout jumps / Cumulative Layout Shift.
  final double? aspectRatio;

  /// Explicit logical display width.
  final double? width;

  /// Explicit logical display height.
  final double? height;

  /// BoxFit rendering mode.
  final BoxFit fit;

  /// Optional border radius clipping.
  final BorderRadiusGeometry? borderRadius;

  /// Custom builder for in-flight loading placeholder.
  final Widget Function(BuildContext context)? placeholder;

  /// Custom builder for error fallback.
  final Widget Function(BuildContext context)? errorWidget;

  /// Default icon to show if error/placeholder isn't customized.
  final IconData fallbackIcon;

  /// Explicit decode width override for raster cache.
  final int? cacheWidth;

  /// Explicit decode height override for raster cache.
  final int? cacheHeight;

  /// Smooth fade-in duration once decoded.
  final Duration fadeInDuration;

  @override
  Widget build(BuildContext context) {
    Widget content = LayoutBuilder(
      builder: (context, constraints) {
        final effectiveWidth = width ?? (constraints.hasBoundedWidth ? constraints.maxWidth : null);
        final effectiveHeight = height ?? (constraints.hasBoundedHeight ? constraints.maxHeight : null);

        // 1. Calculate bounded raster cache decode dimensions
        final (calculatedW, calculatedH) = AppImageCacheConfig.calculateDecodeDimensions(
          context: context,
          displayWidth: effectiveWidth,
          displayHeight: effectiveHeight,
          category: category,
        );

        final decodeW = cacheWidth ?? calculatedW;
        final decodeH = cacheHeight ?? calculatedH;

        // 2. Generate optimized server thumbnail URL
        final optimizedUrl = ImageUrlOptimizer.getThumbnailUrl(
          imageUrl,
          category: category,
          targetWidth: decodeW,
          targetHeight: decodeH,
        );

        if (optimizedUrl.isEmpty) {
          return _buildFallback(context);
        }

        return CachedNetworkImage(
          imageUrl: optimizedUrl,
          width: width,
          height: height,
          fit: fit,
          memCacheWidth: decodeW,
          memCacheHeight: decodeH,
          maxWidthDiskCache: 900,
          maxHeightDiskCache: 900,
          fadeInDuration: const Duration(milliseconds: 90),
          fadeOutDuration: Duration.zero,
          placeholder: (context, _) => _buildPlaceholder(context),
          errorWidget: (context, _, __) => _buildFallback(context),
        );
      },
    );

    // Enforce fixed aspect ratio if specified to guarantee zero layout shifts
    if (aspectRatio != null && aspectRatio! > 0) {
      content = AspectRatio(
        aspectRatio: aspectRatio!,
        child: content,
      );
    } else if (width != null && height != null) {
      content = SizedBox(
        width: width,
        height: height,
        child: content,
      );
    }

    if (borderRadius != null) {
      content = ClipRRect(
        borderRadius: borderRadius!,
        child: content,
      );
    }

    return content;
  }

  Widget _buildPlaceholder(BuildContext context) {
    if (placeholder != null) {
      return placeholder!(context);
    }
    return Container(
      width: width,
      height: height,
      color: AppColors.surfaceContainerLow,
      child: Center(
        child: Icon(
          fallbackIcon,
          size: _computeIconSize(),
          color: AppColors.outline.withValues(alpha: 0.4),
        ),
      ),
    );
  }

  Widget _buildFallback(BuildContext context) {
    if (errorWidget != null) {
      return errorWidget!(context);
    }
    return Container(
      width: width,
      height: height,
      color: AppColors.surfaceContainer,
      child: Center(
        child: Icon(
          fallbackIcon,
          size: _computeIconSize(),
          color: AppColors.outline,
        ),
      ),
    );
  }

  double _computeIconSize() {
    if (width != null && height != null) {
      final minDim = width! < height! ? width! : height!;
      return (minDim * 0.35).clamp(16.0, 48.0);
    }
    return 32.0;
  }
}
