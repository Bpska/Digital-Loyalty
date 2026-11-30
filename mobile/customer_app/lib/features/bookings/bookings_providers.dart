import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

List<Map<String, dynamic>> bookingCardsForThreads(
  List<Map<String, dynamic>> threads,
) {
  final bookings = <String, Map<String, dynamic>>{};
  for (final thread in threads) {
    final messages = thread['messages'];
    if (messages is! List) continue;
    for (final message in messages.whereType<Map>()) {
      if (message['type'] != 'booking_card' || message['metadata'] is! Map)
        continue;
      final data = Map<String, dynamic>.from(message['metadata'] as Map);
      final id = (data['bookingId'] ?? message['id'])?.toString();
      if (id == null) continue;
      bookings[id] = {
        ...?bookings[id],
        ...data,
        'id': id,
        'businessName': thread['businessName'],
        'chatId': thread['id'],
        'createdAt': message['createdAt'],
        'status': (data['status'] ?? 'pending').toString().toLowerCase(),
      };
    }
  }
  final items = bookings.values.toList();
  items.sort(
    (a, b) => (b['createdAt']?.toString() ?? '').compareTo(
      a['createdAt']?.toString() ?? '',
    ),
  );
  return items;
}

final bookingsStreamProvider = Provider.autoDispose
    .family<AsyncValue<List<Map<String, dynamic>>>, List<String>>((
      ref,
      statuses,
    ) {
      return ref
          .watch(chatListStreamProvider)
          .whenData(
            (threads) => bookingCardsForThreads(
              threads,
            ).where((booking) => statuses.contains(booking['status'])).toList(),
          );
    });
