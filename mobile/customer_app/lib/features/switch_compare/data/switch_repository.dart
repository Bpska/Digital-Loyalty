import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';

class SwitchRepository {
  final ApiClient _api;
  SwitchRepository(this._api);

  Future<ProductSwitchResponse> fetchProductSwitch(
    String productId, {
    SwitchProduct? fallbackProduct,
  }) async {
    try {
      final res = await _api.dio.get<Map<String, dynamic>>('/products/$productId/switch');
      final body = res.data;
      if (body == null) {
        if (fallbackProduct != null) {
          return ProductSwitchResponse(product: fallbackProduct, degraded: true);
        }
        throw Exception('Empty Switch response');
      }
      final payload = body['data'] is Map ? Map<String, dynamic>.from(body['data'] as Map) : body;
      return ProductSwitchResponse.fromJson(payload);
    } catch (_) {
      // Degrade gracefully without crashing or leaving an empty dock when alternatives/story fail to load
      if (fallbackProduct != null) {
        return ProductSwitchResponse(
          product: fallbackProduct,
          switchStory: null,
          alternatives: const [],
          degraded: true,
        );
      }
      rethrow;
    }
  }

  Future<SwitchCategoryPage> fetchCategorySwitchItems(
    String categoryId, {
    int page = 1,
    int pageSize = 20,
  }) async {
    try {
      final safeCategory = categoryId.trim().isEmpty ? 'all' : categoryId.trim();
      final res = await _api.dio.get<Map<String, dynamic>>(
        '/categories/$safeCategory/switch-items',
        queryParameters: {'page': page, 'pageSize': pageSize},
      );
      final body = res.data ?? <String, dynamic>{};
      final payload = body['data'] is Map ? Map<String, dynamic>.from(body['data'] as Map) : body;
      return SwitchCategoryPage.fromJson(payload);
    } catch (_) {
      return SwitchCategoryPage(items: const [], page: page, pageSize: pageSize, total: 0, totalPages: 1);
    }
  }
}
