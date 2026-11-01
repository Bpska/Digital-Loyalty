import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class SelectRoomScreen extends ConsumerWidget {
  const SelectRoomScreen({super.key, this.hotelId = ''});
  final String hotelId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Select a room')),
      body: FutureBuilder<Map<String, dynamic>>(
        future: ref.read(hotelRepositoryProvider) is NestHotelRepository
            ? (ref.read(hotelRepositoryProvider) as NestHotelRepository)
                  .getRoomOptions(hotelId)
            : Future.value({'roomTypes': <dynamic>[]}),
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return const Center(
              child: Text(
                'Room options could not be loaded. Please try again.',
              ),
            );
          }
          if (!snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final roomTypes = snapshot.data!['roomTypes'] as List<dynamic>? ?? [];
          if (roomTypes.isEmpty) {
            return const Center(
              child: Text('No rooms are available for this hotel.'),
            );
          }
          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: roomTypes.length,
            itemBuilder: (context, index) {
              final room = roomTypes[index];
              if (room is! Map<String, dynamic>) return const SizedBox.shrink();
              final plans = room['ratePlans'] as List<dynamic>? ?? [];
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        room['name']?.toString() ?? 'Room',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      Text(room['description']?.toString() ?? ''),
                      const SizedBox(height: 8),
                      if (plans.isEmpty)
                        const Text('No rate plan is available.'),
                      for (final entry in plans)
                        if (entry is Map<String, dynamic> &&
                            entry['ratePlan'] is Map<String, dynamic>)
                          ListTile(
                            title: Text(
                              (entry['ratePlan']
                                          as Map<String, dynamic>)['name']
                                      ?.toString() ??
                                  'Rate plan',
                            ),
                            trailing: const Icon(Icons.arrow_forward),
                            onTap: () {
                              final plan =
                                  entry['ratePlan'] as Map<String, dynamic>;
                              context.push(
                                '/hotel/book/${hotelId}_${room['id']}_${plan['id']}',
                              );
                            },
                          ),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
