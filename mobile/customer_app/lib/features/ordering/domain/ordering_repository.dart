import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';

abstract interface class OrderingRepository {
  Future<List<RestaurantMenuItem>> getMenuItems({String? branchId, String? category});

  Stream<ResourceState<List<RestaurantMenuItem>>> watchMenuItems({
    String? branchId,
    String? category,
    bool forceRefresh = false,
  });

  Future<RestaurantOrder> placeOrder({
    required String tableNumber,
    required List<OrderCartItem> items,
    String? instructions,
    String? operationId,
  });

  Future<RestaurantOrder> getOrder(String orderId);
  Stream<RestaurantOrder> watchOrder(String orderId);
}
