import 'package:flutter/foundation.dart';

/// Categories of images displayed across the application with optimized dimensions.
enum ImageCategory {
  /// Merchant logos, brand icons, user avatars (compact, square or circular)
  logo(width: 120, height: 120),

  /// Food & beverage menu item cards
  menuItem(width: 240, height: 200),

  /// Explore merchant cards and business tiles
  merchantCard(width: 480, height: 270),

  /// Hotel search results and stay cards
  hotelResult(width: 600, height: 360),

  /// Full-width property hero headers and room banners
  heroBanner(width: 900, height: 500);

  const ImageCategory({required this.width, required this.height});

  final int width;
  final int height;
}

/// Optimizes remote image URLs to request appropriately sized server thumbnails,
/// drastically reducing network bandwidth and memory footprint.
final class ImageUrlOptimizer {
  ImageUrlOptimizer._();

  /// Rewrites [url] to request an appropriately sized server thumbnail for [category],
  /// or explicit [targetWidth] and [targetHeight] where supported.
  static String getThumbnailUrl(
    String? url, {
    ImageCategory? category,
    int? targetWidth,
    int? targetHeight,
    int quality = 80,
  }) {
    if (url == null || url.isEmpty) return '';

    final width = targetWidth ?? category?.width;
    final height = targetHeight ?? category?.height;

    // If neither width nor height is defined, leave URL untouched
    if (width == null && height == null) return url;

    try {
      final uri = Uri.parse(url);

      // 1. Unsplash CDN (images.unsplash.com)
      if (uri.host.contains('unsplash.com')) {
        return _optimizeUnsplash(uri, width: width, height: height, quality: quality);
      }

      // 2. Google User Content CDN (lh3.googleusercontent.com)
      if (uri.host.contains('googleusercontent.com')) {
        return _optimizeGoogleUserContent(url, width: width, height: height);
      }

      // 3. Cloudinary CDN (res.cloudinary.com)
      if (uri.host.contains('cloudinary.com') && uri.path.contains('/upload/')) {
        return _optimizeCloudinary(url, width: width, height: height);
      }

      // 4. ScanLoyal / Generic image server supporting w, h query params
      if (uri.scheme.startsWith('http')) {
        return _optimizeGenericServer(uri, width: width, height: height);
      }

      return url;
    } catch (e) {
      debugPrint('Error optimizing image URL ($url): $e');
      return url;
    }
  }

  static String _optimizeUnsplash(
    Uri uri, {
    int? width,
    int? height,
    required int quality,
  }) {
    final queryParams = Map<String, String>.from(uri.queryParameters);
    if (width != null) queryParams['w'] = width.toString();
    if (height != null) queryParams['h'] = height.toString();
    queryParams['q'] = quality.toString();
    queryParams['auto'] = 'format';
    queryParams['fit'] = 'crop';

    return uri.replace(queryParameters: queryParams).toString();
  }

  static String _optimizeGoogleUserContent(
    String url, {
    int? width,
    int? height,
  }) {
    // Google user content URLs typically append =sXXX or =wXXX-hXXX
    final match = RegExp(r'(=[swh]\d+.*)$').firstMatch(url);
    final sizeSpec = (width != null && height != null)
        ? '=w$width-h$height-c'
        : (width != null)
            ? '=w$width-c'
            : '=h$height-c';

    if (match != null) {
      return url.substring(0, match.start) + sizeSpec;
    } else {
      return '$url$sizeSpec';
    }
  }

  static String _optimizeCloudinary(
    String url, {
    int? width,
    int? height,
  }) {
    final uploadIndex = url.indexOf('/upload/');
    if (uploadIndex == -1) return url;

    final before = url.substring(0, uploadIndex + '/upload/'.length);
    final after = url.substring(uploadIndex + '/upload/'.length);

    final transform = StringBuffer('c_fill');
    if (width != null) transform.write(',w_$width');
    if (height != null) transform.write(',h_$height');
    transform.write(',f_auto,q_auto/');

    // If transformation is already present in after, replace it
    if (after.startsWith('c_') || after.startsWith('w_')) {
      final nextSlash = after.indexOf('/');
      if (nextSlash != -1) {
        return '$before$transform${after.substring(nextSlash + 1)}';
      }
    }

    return '$before$transform$after';
  }

  static String _optimizeGenericServer(
    Uri uri, {
    int? width,
    int? height,
  }) {
    // Only append if server already appears to support image queries or if w/h isn't set
    final queryParams = Map<String, String>.from(uri.queryParameters);
    var modified = false;

    if (width != null && (!queryParams.containsKey('w') && !queryParams.containsKey('width'))) {
      queryParams['w'] = width.toString();
      modified = true;
    }
    if (height != null && (!queryParams.containsKey('h') && !queryParams.containsKey('height'))) {
      queryParams['h'] = height.toString();
      modified = true;
    }

    if (modified) {
      return uri.replace(queryParameters: queryParams).toString();
    }
    return uri.toString();
  }
}
