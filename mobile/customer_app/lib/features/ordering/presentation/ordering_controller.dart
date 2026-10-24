import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_repository.dart';

final orderingRepositoryProvider = Provider<OrderingRepository>((ref) {
  throw UnimplementedError('Overridden in bootstrap.');
});

final menuItemsProvider = FutureProvider.autoDispose.family<List<RestaurantMenuItem>, String?>((ref, category) async {
  final repo = ref.watch(orderingRepositoryProvider);
  return repo.getMenuItems(category: category);
});

final menuItemsResourceProvider = StreamProvider.autoDispose.family<ResourceState<List<RestaurantMenuItem>>, String?>((ref, category) {
  final repo = ref.watch(orderingRepositoryProvider);
  return repo.watchMenuItems(category: category);
});

final class CartState {
  const CartState({
    this.tableNumber = 'Table 4',
    this.items = const [],
    this.isPlacingOrder = false,
    this.lastOrder,
    this.errorMessage,
  });

  final String tableNumber;
  final List<OrderCartItem> items;
  final bool isPlacingOrder;
  final RestaurantOrder? lastOrder;
  final String? errorMessage;

  double get subtotal => items.fold<double>(0.0, (sum, i) => sum + i.totalPrice);
  double get tax => subtotal * 0.05;
  double get total => subtotal + tax;
  int get itemCount => items.fold<int>(0, (sum, i) => sum + i.quantity);

  CartState copyWith({
    String? tableNumber,
    List<OrderCartItem>? items,
    bool? isPlacingOrder,
    RestaurantOrder? lastOrder,
    String? errorMessage,
    bool clearError = false,
  }) {
    return CartState(
      tableNumber: tableNumber ?? this.tableNumber,
      items: items ?? this.items,
      isPlacingOrder: isPlacingOrder ?? this.isPlacingOrder,
      lastOrder: lastOrder ?? this.lastOrder,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

final class OrderingController extends Notifier<CartState> {
  @override
  CartState build() {
    return const CartState();
  }

  OrderingRepository get _repository => ref.read(orderingRepositoryProvider);

  void setTableNumber(String table) {
    state = state.copyWith(tableNumber: table);
  }

  void addItem(RestaurantMenuItem item) {
    final existingIndex = state.items.indexWhere((i) => i.menuItem.id == item.id);
    if (existingIndex >= 0) {
      final updated = List<OrderCartItem>.from(state.items);
      updated[existingIndex] = updated[existingIndex].copyWith(
        quantity: updated[existingIndex].quantity + 1,
      );
      state = state.copyWith(items: updated);
    } else {
      state = state.copyWith(items: [...state.items, OrderCartItem(menuItem: item, quantity: 1)]);
    }
  }

  void removeItem(RestaurantMenuItem item) {
    final existingIndex = state.items.indexWhere((i) => i.menuItem.id == item.id);
    if (existingIndex >= 0) {
      final updated = List<OrderCartItem>.from(state.items);
      if (updated[existingIndex].quantity > 1) {
        updated[existingIndex] = updated[existingIndex].copyWith(
          quantity: updated[existingIndex].quantity - 1,
        );
        state = state.copyWith(items: updated);
      } else {
        updated.removeAt(existingIndex);
        state = state.copyWith(items: updated);
      }
    }
  }

  void clearCart() {
    state = state.copyWith(items: []);
  }

  Future<RestaurantOrder?> placeOrder({String? instructions}) async {
    if (state.items.isEmpty) return null;
    state = state.copyWith(isPlacingOrder: true, clearError: true);
    try {
      final order = await _repository.placeOrder(
        tableNumber: state.tableNumber,
        items: state.items,
        instructions: instructions,
      );
      state = state.copyWith(isPlacingOrder: false, lastOrder: order, items: []);
      return order;
    } catch (e) {
      state = state.copyWith(isPlacingOrder: false, errorMessage: e.toString());
      return null;
    }
  }
}

final orderingControllerProvider =
    NotifierProvider<OrderingController, CartState>(
  OrderingController.new,
);
