import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:uuid/uuid.dart';

class FoodDiscoverScreen extends ConsumerStatefulWidget {
  const FoodDiscoverScreen({super.key});

  @override
  ConsumerState<FoodDiscoverScreen> createState() => _FoodDiscoverScreenState();
}

class _FoodDiscoverScreenState extends ConsumerState<FoodDiscoverScreen> {
  int _selectedCategory = 0;
  final List<String> _categories = [
    'All Spots',
    '🍛 Odia Thali',
    '☕ Cafés & Bakes',
    '🍗 Biryani',
    '🦐 Chilika Seafood',
    '🍔 Burgers',
  ];

  final Map<String, int> _cart = {
    'Signature Cold Brew': 2,
    'Odia Chenna Poda Slice': 1,
  };

  final List<Map<String, dynamic>> _dishes = [
    {
      'name': 'Signature Cold Brew',
      'restaurant': 'Bocca Café (Master Canteen)',
      'price': 180,
      'rating': 4.9,
      'isVeg': true,
      'emoji': '☕',
      'desc': 'Single-origin Coorg beans brewed for 18 hours, served over ice.',
      'badge': 'Bestseller',
    },
    {
      'name': 'Odia Chenna Poda Slice',
      'restaurant': 'Bocca Café (Master Canteen)',
      'price': 140,
      'rating': 4.8,
      'isVeg': true,
      'emoji': '🍰',
      'desc': 'Traditional caramelized cottage cheese cake infused with cardamom.',
      'badge': 'Chef Special',
    },
    {
      'name': 'Authentic Claypot Dalma',
      'restaurant': 'Dalma Authentic Cuisine',
      'price': 160,
      'rating': 4.9,
      'isVeg': true,
      'emoji': '🍲',
      'desc': 'Slow-cooked yellow lentils with pumpkin, raw banana, and cumin ghee temper.',
      'badge': 'Traditional',
    },
    {
      'name': 'Chilika Prawn Malai Curry',
      'restaurant': 'Chilika Fresh Seafood',
      'price': 340,
      'rating': 4.7,
      'isVeg': false,
      'emoji': '🦐',
      'desc': 'Fresh freshwater prawns cooked in rich coconut milk and whole spices.',
      'badge': '15% OFF',
    },
    {
      'name': 'Crispy Chicken Zinger Burger',
      'restaurant': 'Biggies Burger (KIIT Road)',
      'price': 210,
      'rating': 4.5,
      'isVeg': false,
      'emoji': '🍔',
      'desc': 'Double-fried crispy patty with house chili mayo and iceberg lettuce.',
      'badge': 'BOGO Deal',
    },
    {
      'name': 'Bhubaneswar Mutton Kassa',
      'restaurant': 'Dalma Authentic Cuisine',
      'price': 380,
      'rating': 4.9,
      'isVeg': false,
      'emoji': '🍖',
      'desc': 'Slow braised tender goat meat cooked with potato wedges and mustard oil.',
      'badge': 'Top Rated',
    },
  ];

  int get _cartTotalCount => _cart.values.fold(0, (sum, count) => sum + count);
  double get _cartTotalPrice {
    double total = 0;
    _cart.forEach((dishName, count) {
      final dish = _dishes.firstWhere((d) => d['name'] == dishName, orElse: () => _dishes.first);
      total += (dish['price'] as int) * count;
    });
    return total;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.darkHeaderGreen),
          onPressed: () {
            ref.read(navModeProvider.notifier).state = NavMode.superHome;
            ref.read(bottomNavIndexProvider.notifier).state = 0;
          },
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Food, Cafés & Dine-In', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
            const Text('Patia & Master Canteen, Bhubaneswar', style: TextStyle(fontSize: 11, color: SuperAppTheme.textMuted)),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Filter options: Pure Veg, Top Rated, Express Delivery')),
              );
            },
            icon: const Icon(Icons.tune_rounded, color: SuperAppTheme.darkHeaderGreen),
          ),
        ],
      ),
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 110),
            physics: const BouncingScrollPhysics(),
            children: [
              // Table Dine-In Active Ribbon
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: SuperAppTheme.squircleMintTint,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: SuperAppTheme.primaryEmerald, width: 1.2),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.table_restaurant_rounded, color: SuperAppTheme.darkHeaderGreen, size: 22),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Table #04 Dine-In Active', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: SuperAppTheme.darkHeaderGreen)),
                          Text('Bocca Café • Items added go straight to Kitchen Order Ticket (KOT)', style: SuperAppTheme.bodySmall.copyWith(fontSize: 10.5)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: SuperAppTheme.primaryEmerald,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Text('Live KOT', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 14),

              // Categories Horizontal List
              SizedBox(
                height: 38,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _categories.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (context, index) {
                    final isSelected = _selectedCategory == index;
                    return GestureDetector(
                      onTap: () => setState(() => _selectedCategory = index),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                        decoration: BoxDecoration(
                          color: isSelected ? SuperAppTheme.primaryEmerald : SuperAppTheme.surfaceWhite,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: isSelected ? SuperAppTheme.primaryEmerald : SuperAppTheme.dividerColor,
                          ),
                          boxShadow: isSelected ? SuperAppTheme.softShadow : null,
                        ),
                        child: Center(
                          child: Text(
                            _categories[index],
                            style: TextStyle(
                              color: isSelected ? Colors.white : SuperAppTheme.textDark,
                              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),

              const SizedBox(height: 16),

              Text('Popular Dishes in Bhubaneswar', style: SuperAppTheme.titleLarge.copyWith(fontSize: 16)),
              const SizedBox(height: 10),

              // Dishes List with Interactive Add / Counter
              ..._dishes.map((dish) {
                final name = dish['name'] as String;
                final count = _cart[name] ?? 0;

                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: SuperAppTheme.surfaceWhite,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: SuperAppTheme.dividerColor),
                    boxShadow: SuperAppTheme.softShadow,
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Dish Emoji container
                      Container(
                        width: 70,
                        height: 70,
                        decoration: BoxDecoration(
                          color: SuperAppTheme.squircleMintTint,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Center(
                          child: Text(dish['emoji'] as String, style: const TextStyle(fontSize: 34)),
                        ),
                      ),
                      const SizedBox(width: 12),

                      // Dish details
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  Icons.circle,
                                  color: dish['isVeg'] == true ? Colors.green : Colors.red,
                                  size: 10,
                                ),
                                const SizedBox(width: 4),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFFFF3E0),
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    dish['badge'] as String,
                                    style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: Color(0xFFE65100)),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              name,
                              style: SuperAppTheme.titleMedium.copyWith(fontSize: 14, fontWeight: FontWeight.w700),
                            ),
                            Text(
                              dish['restaurant'] as String,
                              style: const TextStyle(fontSize: 11, color: SuperAppTheme.textMuted),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              dish['desc'] as String,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: SuperAppTheme.bodySmall.copyWith(fontSize: 11),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '₹${dish['price']}',
                                  style: SuperAppTheme.titleLarge.copyWith(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: SuperAppTheme.textDark,
                                  ),
                                ),
                                if (count == 0)
                                  ElevatedButton(
                                    onPressed: () {
                                      setState(() {
                                        _cart[name] = 1;
                                      });
                                    },
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: SuperAppTheme.squircleMintTint,
                                      foregroundColor: SuperAppTheme.primaryEmerald,
                                      elevation: 0,
                                      side: const BorderSide(color: SuperAppTheme.primaryEmerald),
                                      shape: const StadiumBorder(),
                                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 0),
                                      minimumSize: const Size(0, 32),
                                    ),
                                    child: const Text('ADD +', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11)),
                                  )
                                else
                                  Container(
                                    decoration: BoxDecoration(
                                      color: SuperAppTheme.primaryEmerald,
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: Row(
                                      children: [
                                        IconButton(
                                          onPressed: () {
                                            setState(() {
                                              if (count > 1) {
                                                _cart[name] = count - 1;
                                              } else {
                                                _cart.remove(name);
                                              }
                                            });
                                          },
                                          icon: const Icon(Icons.remove, size: 14, color: Colors.white),
                                          constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
                                          padding: EdgeInsets.zero,
                                        ),
                                        Text(
                                          '$count',
                                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12),
                                        ),
                                        IconButton(
                                          onPressed: () {
                                            setState(() {
                                              _cart[name] = count + 1;
                                            });
                                          },
                                          icon: const Icon(Icons.add, size: 14, color: Colors.white),
                                          constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
                                          padding: EdgeInsets.zero,
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }),
            ],
          ),

          // Floating Cart Bar (if items added)
          if (_cartTotalCount > 0)
            Positioned(
              left: 16,
              right: 16,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: SuperAppTheme.darkHeaderGreen,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: SuperAppTheme.glowShadowEmerald,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '$_cartTotalCount items added • Table #04',
                          style: const TextStyle(color: Colors.white70, fontSize: 11),
                        ),
                        Text(
                          '₹${_cartTotalPrice.toStringAsFixed(2)}',
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 16),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: () async {
                        final count = _cartTotalCount;
                        final orderItems = _cart.entries.where((e) => e.value > 0).map((e) {
                          final dish = _dishes.firstWhere((d) => d['name'] == e.key, orElse: () => {
                            'name': e.key,
                            'price': 150,
                          });
                          return OrderCartItem(
                            menuItem: RestaurantMenuItem(
                              id: 'dish-${e.key.hashCode.abs()}',
                              name: e.key,
                              description: dish['desc']?.toString() ?? '',
                              price: (dish['price'] as num?)?.toDouble() ?? 150.0,
                              category: 'Main Course',
                              isVeg: dish['isVeg'] == true,
                            ),
                            quantity: e.value,
                          );
                        }).toList();

                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Dispatched $count items to Bocca Café Kitchen (KOT #14)!'),
                            backgroundColor: SuperAppTheme.primaryEmerald,
                          ),
                        );

                        try {
                          final orderingRepo = ref.read(orderingRepositoryProvider);
                          await orderingRepo.placeOrder(
                            tableNumber: 'T-04',
                            items: orderItems,
                            instructions: 'Table Dine-In Order from Odisha SuperApp',
                            operationId: const Uuid().v4(),
                          );
                          debugPrint('KOT Order placed successfully in database');
                        } catch (e) {
                          debugPrint('KOT backend dispatch note: $e (local mode logged)');
                        }
                      },
                      icon: const Icon(Icons.check_circle_outline_rounded, size: 16),
                      label: const Text('Send to KOT'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: SuperAppTheme.primaryEmerald,
                        foregroundColor: Colors.white,
                        shape: const StadiumBorder(),
                        elevation: 0,
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
