import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class StaysResultsScreen extends ConsumerWidget {
  const StaysResultsScreen({
    super.key,
    this.destination = '',
    this.dates = '',
    this.guests = '',
  });

  final String destination;
  final String dates;
  final String guests;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final results = ref.watch(publicHotelPropertiesProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(
          destination.isEmpty ? 'Available hotels' : 'Hotels in $destination',
        ),
      ),
      body: results.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Hotels could not be loaded.'),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => ref.invalidate(publicHotelPropertiesProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (hotels) {
          final filtered = destination.isEmpty
              ? hotels
              : hotels
                    .where(
                      (hotel) => hotel.city.toLowerCase().contains(
                        destination.toLowerCase(),
                      ),
                    )
                    .toList();
          if (filtered.isEmpty) {
            return const Center(child: Text('No available hotels found.'));
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: filtered.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final hotel = filtered[index];
              return Card(
                child: ListTile(
                  title: Text(hotel.name),
                  subtitle: Text(
                    [
                      hotel.address,
                      hotel.city,
                    ].where((part) => part.isNotEmpty).join(', '),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/hotel/room-select/${hotel.id}'),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
