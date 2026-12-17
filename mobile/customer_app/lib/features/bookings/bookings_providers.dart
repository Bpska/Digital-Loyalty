import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

String _normalizeBookingStatus(dynamic raw) {
  final s = (raw ?? 'pending').toString().toLowerCase().trim();
  if (s == 'pending_payment' || s == 'awaiting_payment' || s == 'requested') {
    return 'pending';
  }
  if (s == 'in_progress' ||
      s == 'scheduled' ||
      s == 'checked_in' ||
      s == 'preparing' ||
      s == 'ready' ||
      s == 'placed' ||
      s == 'open' ||
      s == 'accepted') {
    return 'confirmed';
  }
  if (s == 'checked_out' || s == 'served' || s == 'paid' || s == 'finalized') {
    return 'completed';
  }
  if (s == 'void' || s == 'no_show' || s == 'rejected') {
    return 'cancelled';
  }
  return s;
}

double? _parseDouble(dynamic value) {
  if (value == null) return null;
  if (value is num) return value.toDouble();
  return double.tryParse(value.toString().trim());
}

String _extractRoomTypeName(Map<String, dynamic> m) {
  final direct = m['roomTypeName']?.toString().trim();
  if (direct != null && direct.isNotEmpty) return direct;
  final rooms = m['rooms'];
  if (rooms is List && rooms.isNotEmpty && rooms.first is Map) {
    final first = rooms.first as Map;
    final fromRoom = first['roomTypeName']?.toString().trim();
    if (fromRoom != null && fromRoom.isNotEmpty) return fromRoom;
    final assignment = first['assignment'];
    if (assignment is Map) {
      final room = assignment['room'];
      if (room is Map) {
        final roomType = room['roomType'];
        if (roomType is Map) {
          final fromAssigned = roomType['name']?.toString().trim();
          if (fromAssigned != null && fromAssigned.isNotEmpty) {
            return fromAssigned;
          }
        }
      }
    }
  }
  return 'Room';
}

final hotelBookingsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      final user = ref.watch(sessionControllerProvider).value?.user;
      if (user == null) return const [];
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/hotel/bookings',
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['items'] is List ? raw['items'] as List : const []);
      return list.whereType<Map>().map((e) {
        final m = Map<String, dynamic>.from(e);
        final property = m['property'] is Map
            ? Map<String, dynamic>.from(m['property'] as Map)
            : const <String, dynamic>{};
        final checkIn = (m['checkIn'] ?? '').toString().split('T').first;
        final checkOut = (m['checkOut'] ?? '').toString().split('T').first;
        final roomTypeName = _extractRoomTypeName(m);
        return <String, dynamic>{
          ...m,
          'id': (m['id'] ?? '').toString(),
          'type': 'hotel',
          'businessId': (m['businessId'] ?? property['businessId'] ?? '').toString(),
          'businessName': (property['name'] ?? m['propertyName'] ?? m['businessName'] ?? 'Hotel').toString(),
          'serviceName': roomTypeName,
          'date': checkIn.isNotEmpty && checkOut.isNotEmpty ? '$checkIn → $checkOut' : checkIn,
          'timeSlot': (m['bookingNumber'] ?? '').toString(),
          'rawStatus': (m['status'] ?? '').toString(),
          'status': _normalizeBookingStatus(m['status']),
          'amount': _parseDouble(m['totalAmount']) ?? _parseDouble(m['grandTotal']),
          'createdAt': (m['createdAt'] ?? '').toString(),
        };
      }).toList();
    });

final cafeOrdersProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      final user = ref.watch(sessionControllerProvider).value?.user;
      if (user == null) return const [];
      final res = await LaneChatApiClient.request('GET', '/customer/orders');
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['items'] is List ? raw['items'] as List : const []);
      return list.whereType<Map>().map((e) {
        final m = Map<String, dynamic>.from(e);
        final items = (m['items'] is List) ? (m['items'] as List) : const [];
        final summary = items
            .whereType<Map>()
            .take(3)
            .map((it) => '${it['qty'] ?? 1}× ${it['name'] ?? 'Item'}')
            .join(', ');
        final createdAt = (m['createdAt'] ?? '').toString();
        final dt = DateTime.tryParse(createdAt)?.toLocal();
        final dateStr = dt != null
            ? '${dt.day}/${dt.month}/${dt.year}'
            : createdAt.split('T').first;
        final timeStr = dt != null
            ? '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}'
            : '';
        return <String, dynamic>{
          ...m,
          'id': (m['id'] ?? '').toString(),
          'type': 'cafe',
          'businessName': (m['businessName'] ?? 'Café / Restaurant').toString(),
          'serviceName': summary.isNotEmpty ? summary : 'Order #${m['orderNumber'] ?? ''}',
          'date': dateStr,
          'timeSlot': timeStr,
          'rawStatus': (m['status'] ?? '').toString(),
          'status': _normalizeBookingStatus(m['status']),
          'amount': _parseDouble(m['grandTotal']),
          'createdAt': createdAt,
        };
      }).toList();
    });

final salonBookingsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      final user = ref.watch(sessionControllerProvider).value?.user;
      final phone = (user?.phone ?? '').trim();
      if (phone.isEmpty) return const [];
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/salon/bookings',
        queryParameters: {'phone': phone},
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['items'] is List ? raw['items'] as List : const []);
      return list.whereType<Map>().map((e) {
        final m = Map<String, dynamic>.from(e);
        return <String, dynamic>{
          ...m,
          'id': (m['id'] ?? '').toString(),
          'type': 'salon',
          'businessName': (m['businessName'] ?? 'Salon').toString(),
          'serviceName': (m['serviceName'] ?? '').toString(),
          'date': (m['bookingDate'] ?? '').toString(),
          'timeSlot': (m['bookingTime'] ?? '').toString(),
          'rawStatus': (m['status'] ?? '').toString(),
          'status': _normalizeBookingStatus(m['status']),
          'amount': _parseDouble(m['amount']),
          'createdAt': (m['createdAt'] ?? '').toString(),
        };
      }).toList();
    });

Future<void> cancelBookingOrOrder({
  required String type,
  required String id,
  String? reason,
}) async {
  switch (type) {
    case 'hotel':
      await LaneChatApiClient.request(
        'POST',
        '/customer/hotel/bookings/$id/cancel',
        data: {
          if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
        },
      );
    case 'cafe':
      await LaneChatApiClient.request(
        'POST',
        '/customer/orders/$id/cancel',
        data: {
          if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
        },
      );
    case 'salon':
    default:
      await LaneChatApiClient.request(
        'POST',
        '/customer/salon/bookings/$id/cancel',
      );
  }
}

Future<void> sendBookingRequest({
  required String businessId,
  required String message,
}) async {
  await LaneChatApiClient.request(
    'POST',
    '/customer/support',
    data: {
      'message': message.trim(),
      'category': 'BOOKING_REQUEST',
      if (businessId.trim().isNotEmpty) 'businessId': businessId.trim(),
    },
  );
}

List<Map<String, dynamic>> bookingCardsForThreads(
  List<Map<String, dynamic>> threads,
) {
  final bookings = <String, Map<String, dynamic>>{};
  for (final thread in threads) {
    final messages = thread['messages'];
    if (messages is! List) continue;
    for (final message in messages.whereType<Map>()) {
      if (message['type'] != 'booking_card' || message['metadata'] is! Map) {
        continue;
      }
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
      final hotelAsync = ref.watch(hotelBookingsProvider);
      final cafeAsync = ref.watch(cafeOrdersProvider);
      final salonAsync = ref.watch(salonBookingsProvider);

      final hasAnyData =
          chatAsync.hasValue ||
          hotelAsync.hasValue ||
          cafeAsync.hasValue ||
          salonAsync.hasValue;

      if (!hasAnyData &&
          (hotelAsync.isLoading ||
              cafeAsync.isLoading ||
              salonAsync.isLoading ||
              chatAsync.isLoading)) {
        return const AsyncLoading();
      }

      if (!hotelAsync.hasValue && !cafeAsync.hasValue && !salonAsync.hasValue) {
        final firstError = hotelAsync.asError ?? cafeAsync.asError ?? salonAsync.asError;
        if (firstError != null) {
          return AsyncError(firstError.error, firstError.stackTrace);
        }
      }

      final combined = <String, Map<String, dynamic>>{};
      for (final b in bookingCardsForThreads(chatAsync.value ?? const [])) {
        combined['chat_${b['id']}'] = b;
      }
      for (final b in hotelAsync.value ?? const <Map<String, dynamic>>[]) {
        combined['hotel_${b['id']}'] = b;
      }
      for (final b in cafeAsync.value ?? const <Map<String, dynamic>>[]) {
        combined['cafe_${b['id']}'] = b;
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
    });
