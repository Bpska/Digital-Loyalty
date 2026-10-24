import 'dart:async';

import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/ordering/data/drift_ordering_cache.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_repository.dart';

final class NestOrderingRepository implements OrderingRepository {
  NestOrderingRepository(
    this._api,
    this._cache, {
    ConcurrentRequestDeduplicator? deduplicator,
    ScopedContextTracker? scopeTracker,
  })  : _deduplicator = deduplicator ?? ConcurrentRequestDeduplicator(),
        _scopeTracker = scopeTracker ?? ScopedContextTracker();

  final ApiClient _api;
  final DriftOrderingCache _cache;
  final ConcurrentRequestDeduplicator _deduplicator;
  final ScopedContextTracker _scopeTracker;

  static const List<RestaurantMenuItem> _fallbackItems = [
    RestaurantMenuItem(
      id: 'menu-nest-01',
      name: 'Paneer Butter Masala',
      description: 'Cottage cheese simmered in a rich tomato, butter, and cashew gravy.',
      price: 340.0,
      category: 'Main Course',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80',
    ),
    RestaurantMenuItem(
      id: 'menu-nest-02',
      name: 'Dal Makhani Special',
      description: 'Slow-cooked black lentils simmered overnight with cream and aromatic spices.',
      price: 280.0,
      category: 'Main Course',
      isVeg: true,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
    ),
  ];

  @override
  Future<List<RestaurantMenuItem>> getMenuItems({
    String? branchId,
    String? category,
    bool forceRefresh = false,
  }) async {
    final activeBranch = branchId ?? _scopeTracker.currentBranchId ?? 'default';

    if (!forceRefresh) {
      final cached = await _cache.read(branchId: activeBranch, category: category);
      if (cached != null && cached.status == ResourceStatus.fresh && cached.data != null) {
        return cached.data!;
      }
    }

    try {
      final key = 'branch:$activeBranch:menu${category != null ? ":$category" : ""}';
      final fresh = await _deduplicator.run(key, () async {
        final response = await _api.dio.get<List<dynamic>>(
          '/business/catalogue/items',
          queryParameters: {
            if (branchId != null) 'branchId': branchId,
            if (category != null && category != 'All') 'category': category,
          },
        );
        final raw = response.data ?? [];
        final items = raw.map((item) {
          final map = item as Map<String, dynamic>;
          return RestaurantMenuItem(
            id: map['id']?.toString() ?? '',
            name: map['name']?.toString() ?? 'Special Dish',
            description: map['description']?.toString() ?? '',
            price: double.tryParse(map['retailPrice']?.toString() ?? '250') ?? 250.0,
            category: map['category']?.toString() ?? 'Main Course',
          );
        }).toList();

        final toSave = items.isNotEmpty ? items : _fallbackItems;
        if (_scopeTracker.isScopeValid(expectedBranch: branchId)) {
          await _cache.write(
            branchId: activeBranch,
            category: category,
            items: toSave,
          );
        }
        return toSave;
      });
      return fresh;
    } catch (_) {
      final cached = await _cache.read(branchId: activeBranch, category: category);
      if (cached != null && cached.data != null) {
        return cached.data!;
      }
      return _fallbackItems;
    }
  }

  @override
  Stream<ResourceState<List<RestaurantMenuItem>>> watchMenuItems({
    String? branchId,
    String? category,
    bool forceRefresh = false,
  }) async* {
    final activeBranch = branchId ?? _scopeTracker.currentBranchId ?? 'default';
    final cached = await _cache.read(branchId: activeBranch, category: category);

    if (cached != null && cached.hasData) {
      yield cached;
      if (!forceRefresh && cached.status == ResourceStatus.fresh) {
        return;
      }
      yield cached.copyWith(status: ResourceStatus.refreshing);
    } else {
      yield const ResourceState(status: ResourceStatus.loading);
    }

    try {
      final key = 'branch:$activeBranch:menu${category != null ? ":$category" : ""}';
      final fresh = await _deduplicator.run(key, () async {
        final response = await _api.dio.get<List<dynamic>>(
          '/business/catalogue/items',
          queryParameters: {
            if (branchId != null) 'branchId': branchId,
            if (category != null && category != 'All') 'category': category,
          },
        );
        final raw = response.data ?? [];
        final items = raw.map((item) {
          final map = item as Map<String, dynamic>;
          return RestaurantMenuItem(
            id: map['id']?.toString() ?? '',
            name: map['name']?.toString() ?? 'Special Dish',
            description: map['description']?.toString() ?? '',
            price: double.tryParse(map['retailPrice']?.toString() ?? '250') ?? 250.0,
            category: map['category']?.toString() ?? 'Main Course',
          );
        }).toList();

        final toSave = items.isNotEmpty ? items : _fallbackItems;
        if (_scopeTracker.isScopeValid(expectedBranch: branchId)) {
          await _cache.write(
            branchId: activeBranch,
            category: category,
            items: toSave,
          );
        }
        return toSave;
      });

      if (!_scopeTracker.isScopeValid(expectedBranch: branchId)) {
        return;
      }

      yield ResourceState(
        data: fresh,
        status: ResourceStatus.fresh,
        lastUpdated: DateTime.now(),
        isFromCache: false,
      );
    } catch (e) {
      if (cached != null && cached.hasData) {
        yield cached.copyWith(
          status: ResourceStatus.offline,
          errorMessage: e.toString(),
        );
      } else {
        yield ResourceState(
          data: _fallbackItems,
          status: ResourceStatus.offline,
          lastUpdated: DateTime.now(),
          isFromCache: true,
          errorMessage: e.toString(),
        );
      }
    }
  }

  @override
  Future<RestaurantOrder> placeOrder({
    required String tableNumber,
    required List<OrderCartItem> items,
    String? instructions,
    String? operationId,
  }) async {
    final subtotal = items.fold<double>(0.0, (sum, i) => sum + i.totalPrice);
    final tax = subtotal * 0.05;
    final grandTotal = subtotal + tax;

    final response = await _api.dio.post<Map<String, dynamic>>(
        '/business/orders/create',
        data: {
          'tableNumber': tableNumber,
          'instructions': instructions,
          'items': items.map((i) => {
            'menuItemId': i.menuItem.id,
            'quantity': i.quantity,
            'notes': i.instructions,
          }).toList(),
          'subtotal': subtotal,
          'tax': tax,
          'total': grandTotal,
        },
        options: operationId == null
            ? null
            : Options(headers: {'Idempotency-Key': operationId}),
    );
    final map = response.data ?? const <String, dynamic>{};
    final id = map['id']?.toString();
    final orderNumber = map['orderNumber']?.toString();
    if (id == null || id.isEmpty || orderNumber == null || orderNumber.isEmpty) {
      throw const FormatException('Order confirmation was missing its authoritative identity.');
    }
    return RestaurantOrder(
        id: id,
        orderNumber: orderNumber,
        tableNumber: tableNumber,
        items: items,
        subtotal: subtotal,
        tax: tax,
        grandTotal: grandTotal,
        status: map['status']?.toString() ?? 'SENT_TO_KITCHEN',
        createdAt: DateTime.now(),
    );
  }

  @override
  Future<RestaurantOrder> getOrder(String orderId) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/customer/orders/$orderId',
    );
    return RestaurantOrder.fromJson(response.data ?? const {});
  }

  @override
  Stream<RestaurantOrder> watchOrder(String orderId) async* {
    RestaurantOrder? previous;
    var failures = 0;
    while (true) {
      try {
        final snapshot = await getOrder(orderId);
        failures = 0;
        if (previous == null || snapshot.version > previous.version || snapshot.status != previous.status) {
          previous = snapshot;
          yield snapshot;
        }
        await Future<void>.delayed(const Duration(seconds: 3));
      } catch (_) {
        failures++;
        final exponent = (failures - 1).clamp(0, 5).toInt();
        final seconds = (1 << exponent).clamp(1, 30).toInt();
        await Future<void>.delayed(Duration(seconds: seconds));
      }
    }
  }
}
