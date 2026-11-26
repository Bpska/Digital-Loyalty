import 'dart:developer' as dev;

class SwitchAnalytics {
  static void logEvent(
    String name, {
    required String productId,
    required String businessId,
    Map<String, Object?> extra = const {},
  }) {
    final payload = <String, Object?>{
      'event': name,
      'product_id': productId,
      'business_id': businessId,
      ...extra,
    };
    dev.log('SwitchAnalytics: $payload', name: 'HeyLaneAnalytics');
  }

  static void trackCardViewed({required String productId, required String businessId}) {
    logEvent('switch_card_viewed', productId: productId, businessId: businessId);
  }

  static void trackDockItemTapped({
    required String productId,
    required String businessId,
    required String alternativeProductId,
  }) {
    logEvent(
      'switch_dock_item_tapped',
      productId: productId,
      businessId: businessId,
      extra: {'alternative_product_id': alternativeProductId},
    );
  }

  static void trackAddToCart({required String productId, required String businessId}) {
    logEvent('switch_add_to_cart', productId: productId, businessId: businessId);
  }
}
