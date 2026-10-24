import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_repository.dart';
import 'package:uuid/uuid.dart';

final class FakeOrderingRepository implements OrderingRepository {
  final List<RestaurantMenuItem> _menuItems = const [
    RestaurantMenuItem(
      id: 'menu-01',
      name: 'Paneer Butter Masala',
      description: 'Cottage cheese simmered in a rich tomato, butter, and cashew gravy.',
      price: 340.0,
      category: 'Main Course',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80',
      rating: 4.9,
    ),
    RestaurantMenuItem(
      id: 'menu-02',
      name: 'Dal Makhani Special',
      description: 'Slow-cooked black lentils simmered overnight with cream and aromatic spices.',
      price: 280.0,
      category: 'Main Course',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
      rating: 4.8,
    ),
    RestaurantMenuItem(
      id: 'menu-03',
      name: 'Garlic Butter Naan',
      description: 'Clay-oven baked flatbread infused with freshly minced garlic and melted butter.',
      price: 65.0,
      category: 'Breads',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80',
      rating: 4.7,
    ),
    RestaurantMenuItem(
      id: 'menu-04',
      name: 'Hyderabadi Dum Biryani',
      description: 'Long-grain basmati rice cooked on slow dum with royal spices and saffron.',
      price: 390.0,
      category: 'Rice & Biryani',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
      rating: 4.9,
    ),
    RestaurantMenuItem(
      id: 'menu-05',
      name: 'Gulab Jamun with Rabdi',
      description: 'Warm melt-in-mouth milk dumplings served with rich saffron-pistachio rabdi.',
      price: 160.0,
      category: 'Desserts',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=400&q=80',
      rating: 4.9,
    ),
  ];

  @override
  Future<List<RestaurantMenuItem>> getMenuItems({String? branchId, String? category}) async {
    await Future.delayed(const Duration(milliseconds: 200));
    if (category == null || category == 'All') return _menuItems;
    return _menuItems.where((i) => i.category.toLowerCase() == category.toLowerCase()).toList();
  }

  @override
  Stream<ResourceState<List<RestaurantMenuItem>>> watchMenuItems({
    String? branchId,
    String? category,
    bool forceRefresh = false,
  }) async* {
    yield const ResourceState(status: ResourceStatus.loading);
    final items = await getMenuItems(branchId: branchId, category: category);
    yield ResourceState(
      data: items,
      status: ResourceStatus.fresh,
      lastUpdated: DateTime.now(),
    );
  }

  @override
  Future<RestaurantOrder> placeOrder({
    required String tableNumber,
    required List<OrderCartItem> items,
    String? instructions,
    String? operationId,
  }) async {
    await Future.delayed(const Duration(milliseconds: 400));
    final subtotal = items.fold<double>(0.0, (sum, i) => sum + i.totalPrice);
    final tax = subtotal * 0.05;
    final grandTotal = subtotal + tax;

    return RestaurantOrder(
      id: const Uuid().v4(),
      orderNumber: 'ORD-${const Uuid().v4().substring(0, 6).toUpperCase()}',
      tableNumber: tableNumber,
      items: items,
      subtotal: subtotal,
      tax: tax,
      grandTotal: grandTotal,
      status: 'SENT_TO_KITCHEN',
      createdAt: DateTime.now(),
    );
  }

  @override
  Future<RestaurantOrder> getOrder(String orderId) async {
    await Future.delayed(const Duration(milliseconds: 200));
    return RestaurantOrder(
      id: orderId,
      orderNumber: 'ORD-72918',
      tableNumber: 'Table 4',
      items: const [],
      subtotal: 685.0,
      tax: 34.25,
      grandTotal: 719.25,
      status: 'PREPARING',
      createdAt: DateTime.now().subtract(const Duration(minutes: 5)),
    );
  }

  @override
  Stream<RestaurantOrder> watchOrder(String orderId) async* {
    yield await getOrder(orderId);
  }
}
