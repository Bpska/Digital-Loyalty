import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

String _normalizeBookingStatus(dynamic raw) {
  final s = (raw ?? 'pending').toString().toLowerCase().trim();
  if (s == 'in_progress' || s == 'scheduled') return 'confirmed';
  return s;
}

final salonBookingsProvider = FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final user = ref.watch(sessionControllerProvider).value?.user;
  final phone = (user?.phone ?? '').trim();
  if (phone.isEmpty) return const [];
  try {
    final res = await LaneChatApiClient.request(
      'GET',
      '/customer/salon/bookings',
      queryParameters: {'phone': phone},
    );
    final raw = res.data;
    if (raw is! List) return const [];
    return raw.whereType<Map>().map((e) {
      final m = Map<String, dynamic>.from(e);
      return <String, dynamic>{
        ...m,
        'id': (m['id'] ?? '').toString(),
        'type': 'salon',
        'businessName': (m['businessName'] ?? 'Salon').toString(),
        'serviceName': (m['serviceName'] ?? '').toString(),
        'date': (m['bookingDate'] ?? '').toString(),
        'timeSlot': (m['bookingTime'] ?? '').toString(),
        'status': _normalizeBookingStatus(m['status']),
        'createdAt': (m['createdAt'] ?? '').toString(),
      };
    }).toList();
  } catch (_) {
    return const [];
  }
});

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
        'status': _normalizeBookingStatus(data['status']),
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
      final chatAsync = ref.watch(chatListStreamProvider);
      final salonAsync = ref.watch(salonBookingsProvider);

      return chatAsync.when(
        loading: () {
          final salonList = salonAsync.value;
          if (salonList != null) {
            return AsyncData(
              salonList.where((b) => statuses.contains(b['status'])).toList(),
            );
          }
          return const AsyncLoading();
        },
        error: (err, st) {
          final salonList = salonAsync.value;
          if (salonList != null) {
            return AsyncData(
              salonList.where((b) => statuses.contains(b['status'])).toList(),
            );
          }
          return AsyncError(err, st);
        },
        data: (threads) {
          final combined = <String, Map<String, dynamic>>{};
          for (final b in bookingCardsForThreads(threads)) {
            combined['chat_${b['id']}'] = b;
          }
          for (final b in salonAsync.value ?? const <Map<String, dynamic>>[]) {
            combined['salon_${b['id']}'] = b;
          }
          final merged = combined.values
              .where((b) => statuses.contains(b['status']))
              .toList();
          merged.sort(
            (a, b) => (b['createdAt']?.toString() ?? '').compareTo(
              a['createdAt']?.toString() ?? '',
            ),
          );
          return AsyncData(merged);
        },
      );
    });
