import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';

/// Configures and manages bounded image memory caching across the application.
///
/// Prevents out-of-memory (OOM) crashes and frame jank during fast scrolling
/// by capping the cache capacity and computing precise raster decode sizes.
final class AppImageCacheConfig {
  AppImageCacheConfig._();

  /// Default maximum number of decoded images cached in memory (default Flutter is 1000).
  static const int defaultMaxImageCount = 150;

  /// Default maximum cache size in bytes (50 MB vs Flutter default 100 MB).
  static const int defaultMaxCacheSizeBytes = 50 * 1024 * 1024;

  /// Initializes bounded image caching on the Flutter engine.
  static void configureBoundedImageCache({
    int maxCount = defaultMaxImageCount,
    int maxSizeBytes = defaultMaxCacheSizeBytes,
  }) {
    final imageCache = PaintingBinding.instance.imageCache;
    imageCache.maximumSize = maxCount;
    imageCache.maximumSizeBytes = maxSizeBytes;
  }

  /// Clears the image memory cache. Useful on memory pressure or logout.
  static void clearMemoryCache() {
    PaintingBinding.instance.imageCache.clear();
    PaintingBinding.instance.imageCache.clearLiveImages();
  }

  /// Current memory usage in bytes.
  static int get currentSizeBytes => PaintingBinding.instance.imageCache.currentSizeBytes;

  /// Current number of cached images.
  static int get currentCount => PaintingBinding.instance.imageCache.currentSize;

  /// Calculates bounded decode dimensions (cacheWidth and cacheHeight)
  /// based on displayed logical dimensions and device pixel ratio (capped at [maxPixelRatio]).
  static (int? cacheWidth, int? cacheHeight) calculateDecodeDimensions({
    required BuildContext context,
    double? displayWidth,
    double? displayHeight,
    ImageCategory? category,
    double maxPixelRatio = 2.5,
  }) {
    final pixelRatio = math.min(
      MediaQuery.maybeDevicePixelRatioOf(context) ?? 2.0,
      maxPixelRatio,
    );

    int? targetW;
    int? targetH;

    if (displayWidth != null && displayWidth > 0 && !displayWidth.isInfinite) {
      targetW = (displayWidth * pixelRatio).round();
    } else if (category != null) {
      targetW = (category.width * (pixelRatio / 2.0)).round();
    }

    if (displayHeight != null && displayHeight > 0 && !displayHeight.isInfinite) {
      targetH = (displayHeight * pixelRatio).round();
    } else if (category != null) {
      targetH = (category.height * (pixelRatio / 2.0)).round();
    }

    return (targetW, targetH);
  }
}
