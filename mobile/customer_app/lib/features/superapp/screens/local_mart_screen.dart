import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class LocalMartScreen extends ConsumerStatefulWidget {
  const LocalMartScreen({super.key});

  @override
  ConsumerState<LocalMartScreen> createState() => _LocalMartScreenState();
}

class _LocalMartScreenState extends ConsumerState<LocalMartScreen> {
  final Map<String, int> _cart = {};

  final List<Map<String, dynamic>> _items = [
    {
      'name': 'Fresh Odisha Farm Chenna',
      'weight': '500g',
      'price': 120,
      'emoji': '🧀',
      'tag': 'Fresh Today',
    },
    {
      'name': 'OMFED Toned Fresh Milk',
      'weight': '1 Liter',
      'price': 52,
      'emoji': '🥛',
      'tag': 'Daily Essential',
    },
    {
      'name': 'Odia Traditional Poda Pitha',
      'weight': '250g Box',
      'price': 140,
      'emoji': '🥮',
      'tag': 'Local Sweet',
    },
    {
      'name': 'Fresh Tender Coconut Water',
      'weight': '1 Piece',
      'price': 45,
      'emoji': '🥥',
      'tag': 'Natural Drink',
    },
    {
      'name': 'Country Eggs (Brown)',
      'weight': 'Pack of 6',
      'price': 65,
      'emoji': '🥚',
      'tag': 'High Protein',
    },
    {
      'name': 'Crispy Mixture & Nimki',
      'weight': '200g Pack',
      'price': 40,
      'emoji': '🥨',
      'tag': 'Tea-time Snack',
    },
  ];

  @override
  Widget build(BuildContext context) {
    final totalCount = _cart.values.fold(0, (sum, c) => sum + c);

    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.darkHeaderGreen),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else {
              context.go('/');
            }
          },
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Local Mart Express', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
            const Text('⚡ 12-15 Min Delivery to Patia, Bhubaneswar', style: TextStyle(fontSize: 11, color: SuperAppTheme.darkHeaderGreen, fontWeight: FontWeight.w700)),
          ],
        ),
      ),
      body: Stack(
        children: [
          GridView.builder(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 100),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 0.78,
            ),
            itemCount: _items.length,
            itemBuilder: (context, index) {
              final item = _items[index];
              final name = item['name'] as String;
              final count = _cart[name] ?? 0;

              return Container(
                decoration: BoxDecoration(
                  color: SuperAppTheme.surfaceWhite,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: SuperAppTheme.dividerColor),
                  boxShadow: SuperAppTheme.softShadow,
                ),
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Stack(
                      children: [
                        Center(
                          child: Text(item['emoji'] as String, style: const TextStyle(fontSize: 48)),
                        ),
                        Positioned(
                          top: 0,
                          left: 0,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: SuperAppTheme.squircleMintTint,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              item['tag'] as String,
                              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: SuperAppTheme.darkHeaderGreen),
                            ),
                          ),
                        ),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(name, maxLines: 2, overflow: TextOverflow.ellipsis, style: SuperAppTheme.titleMedium.copyWith(fontSize: 12.5)),
                        const SizedBox(height: 1),
                        Text(item['weight'] as String, style: const TextStyle(fontSize: 10.5, color: SuperAppTheme.textMuted)),
                      ],
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('₹${item['price']}', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15, fontWeight: FontWeight.w800)),
                        if (count == 0)
                          ElevatedButton(
                            onPressed: () => setState(() => _cart[name] = 1),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: SuperAppTheme.squircleMintTint,
                              foregroundColor: SuperAppTheme.primaryEmerald,
                              shape: const StadiumBorder(),
                              elevation: 0,
                              side: const BorderSide(color: SuperAppTheme.primaryEmerald),
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 0),
                              minimumSize: const Size(0, 30),
                            ),
                            child: const Text('ADD', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11)),
                          )
                        else
                          Container(
                            decoration: BoxDecoration(
                              color: SuperAppTheme.primaryEmerald,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Row(
                              children: [
                                InkWell(
                                  onTap: () {
                                    setState(() {
                                      if (count > 1) {
                                        _cart[name] = count - 1;
                                      } else {
                                        _cart.remove(name);
                                      }
                                    });
                                  },
                                  child: const Padding(
                                    padding: EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                                    child: Icon(Icons.remove, size: 14, color: Colors.white),
                                  ),
                                ),
                                Text('$count', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 11.5)),
                                InkWell(
                                  onTap: () => setState(() => _cart[name] = count + 1),
                                  child: const Padding(
                                    padding: EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                                    child: Icon(Icons.add, size: 14, color: Colors.white),
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              );
            },
          ),

          if (totalCount > 0)
            Positioned(
              left: 16,
              right: 16,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: SuperAppTheme.primaryEmerald,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: SuperAppTheme.glowShadowEmerald,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '$totalCount items added • 15 min dispatch',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13),
                    ),
                    ElevatedButton(
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Order placed! Express delivery arriving in 14 mins.')),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: SuperAppTheme.darkHeaderGreen,
                        shape: const StadiumBorder(),
                      ),
                      child: const Text('Checkout', style: TextStyle(fontWeight: FontWeight.w800)),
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
