import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';

abstract interface class OrderingRepository {
  Future<List<RestaurantMenuItem>> getMenuItems({String? branchId, String? category});

  Future<RestaurantOrder> placeOrder({
    required String tableNumber,
    required List<OrderCartItem> items,
    String? instructions,
  });

  Future<RestaurantOrder> getOrder(String orderId);
}
