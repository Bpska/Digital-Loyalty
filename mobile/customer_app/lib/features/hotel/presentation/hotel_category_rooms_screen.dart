import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class HotelCategoryRoomsScreen extends StatelessWidget {
  const HotelCategoryRoomsScreen({
    super.key,
    required this.hotelName,
    required this.category,
    required this.checkIn,
    required this.checkOut,
    required this.adults,
    required this.roomsCount,
  });
  final String hotelName;
  final Map<String, dynamic> category;
  final String checkIn, checkOut;
  final int adults, roomsCount;

  @override
  Widget build(BuildContext context) {
    final rooms = (category['rooms'] as List? ?? [])
        .whereType<Map>()
        .where((r) => r['roomTypeId'] == category['id'])
        .toList();
    final available = category['canBook'] == true && rooms.isNotEmpty;
    return Scaffold(
      appBar: AppBar(title: Text(category['name'].toString())),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(hotelName, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Text('$checkIn – $checkOut · $adults adults · $roomsCount rooms'),
          const SizedBox(height: 12),
          const Text(
            'Browse rooms in this category. The hotel assigns your numbered room; choosing a room below does not reserve that room number.',
          ),
          const SizedBox(height: 16),
          if (!available)
            const Text(
              'No rooms are available in this category for your selected dates and guests. Go back to choose another category or change your stay.',
            ),
          if (available)
            for (final room in rooms) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'Room ${room['number']}',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      if (room['floor'] != null) Text('Floor ${room['floor']}'),
                      Text(category['name'].toString()),
                      if (room['images'] is List &&
                          (room['images'] as List).isNotEmpty) ...[
                        const SizedBox(height: 10),
                        SizedBox(
                          height: 150,
                          child: HeyLaneNetworkImage(
                            url: (room['images'] as List).first.toString(),
                          ),
                        ),
                      ],
                      const SizedBox(height: 10),
                      FilledButton(
                        onPressed: () => Navigator.of(
                          context,
                        ).pop(Map<String, dynamic>.from(room)),
                        child: const Text('View category & continue'),
                      ),
                    ],
                  ),
                ),
              ),
            ],
        ],
      ),
    );
  }
}
