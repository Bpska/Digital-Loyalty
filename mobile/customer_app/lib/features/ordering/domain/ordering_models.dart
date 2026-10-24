final class RestaurantMenuItem {
  const RestaurantMenuItem({
    required this.id,
    required this.name,
    required this.description,
    required this.price,
    this.category = 'Main Course',
    this.isVeg = true,
    this.isAvailable = true,
    this.imageUrl = 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80',
    this.rating = 4.8,
  });

  final String id;
  final String name;
  final String description;
  final double price;
  final String category;
  final bool isVeg;
  final bool isAvailable;
  final String imageUrl;
  final double rating;

  factory RestaurantMenuItem.fromJson(Map<String, dynamic> json) {
    return RestaurantMenuItem(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? 'Special Delicacy',
      description: json['description'] as String? ?? '',
      price: double.tryParse(json['price']?.toString() ?? '0') ?? 250.0,
      category: json['category'] as String? ?? 'Specialties',
      isVeg: json['isVeg'] as bool? ?? true,
      isAvailable: json['isAvailable'] as bool? ?? true,
      imageUrl: json['imageUrl'] as String? ??
          'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80',
      rating: (json['rating'] as num?)?.toDouble() ?? 4.8,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'description': description,
    'price': price,
    'category': category,
    'isVeg': isVeg,
    'isAvailable': isAvailable,
    'imageUrl': imageUrl,
    'rating': rating,
  };
}

final class OrderCartItem {
  const OrderCartItem({
    required this.menuItem,
    this.quantity = 1,
    this.instructions = '',
  });

  final RestaurantMenuItem menuItem;
  final int quantity;
  final String instructions;

  double get totalPrice => menuItem.price * quantity;

  OrderCartItem copyWith({
    RestaurantMenuItem? menuItem,
    int? quantity,
    String? instructions,
  }) {
    return OrderCartItem(
      menuItem: menuItem ?? this.menuItem,
      quantity: quantity ?? this.quantity,
      instructions: instructions ?? this.instructions,
    );
  }

  Map<String, dynamic> toJson() => {
    'itemId': menuItem.id,
    'name': menuItem.name,
    'quantity': quantity,
    'unitPrice': menuItem.price,
    'instructions': instructions,
  };
}

final class RestaurantOrder {
  const RestaurantOrder({
    required this.id,
    required this.orderNumber,
    required this.tableNumber,
    required this.items,
    required this.subtotal,
    required this.tax,
    required this.grandTotal,
    this.status = 'SENT_TO_KITCHEN',
    this.createdAt,
    this.version = 0,
  });

  final String id;
  final String orderNumber;
  final String tableNumber;
  final List<OrderCartItem> items;
  final double subtotal;
  final double tax;
  final double grandTotal;
  final String status;
  final DateTime? createdAt;
  final int version;

  factory RestaurantOrder.fromJson(Map<String, dynamic> json) {
    return RestaurantOrder(
      id: json['id'] as String? ?? '',
      orderNumber: json['orderNumber'] as String? ?? 'ORD-101',
      tableNumber: json['tableNumber'] as String? ?? 'T-04',
      items: const [],
      subtotal: double.tryParse(json['subtotal']?.toString() ?? '0') ?? 0.0,
      tax: double.tryParse(json['tax']?.toString() ?? '0') ?? 0.0,
      grandTotal: double.tryParse(json['grandTotal']?.toString() ?? '0') ?? 0.0,
      status: json['status'] as String? ?? 'SENT_TO_KITCHEN',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : DateTime.now(),
      version: (json['version'] as num?)?.toInt() ?? 0,
    );
  }
}
