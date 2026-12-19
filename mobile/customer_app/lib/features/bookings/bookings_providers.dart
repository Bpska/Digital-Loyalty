import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';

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
  if (['checked_out', 'closed', 'served', 'paid', 'finalized', 'completed'].contains(s)) {
    return 'completed';
  }
  if (['void', 'no_show', 'rejected', 'expired', 'canceled', 'refunded'].contains(s)) {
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
          'branchId': property['branchId'],
          'imageUrl': (property['mediaAssets'] as List?)?.whereType<Map>().firstOrNull?['url'] ?? m['imageUrl'],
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

const _cafeOrdersPageSize = 50;

Future<List<dynamic>> _fetchCafeOrders({String? afterId}) async {
  final response = await LaneChatApiClient.request(
    'GET',
    '/customer/orders',
    queryParameters: {if (afterId != null) 'afterId': afterId},
  );
  final raw = response.data;
  if (raw is List) return raw;
  if (raw is Map && raw['items'] is List) return raw['items'] as List;
  return const [];
}

final recentCafeOrdersProvider =
    FutureProvider.autoDispose<({List<Map<String, dynamic>> orders, bool hasMore})>((ref) async {
      final user = ref.watch(sessionControllerProvider).value?.user;
      if (user == null) {
        return (orders: const <Map<String, dynamic>>[], hasMore: false);
      }
      final page = await _fetchCafeOrders();
      return (
        orders: _newCafeOrders(page, <String>{}),
        hasMore: page.length >= _cafeOrdersPageSize,
      );
    });

final cafeOrdersProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      var disposed = false;
      ref.onDispose(() => disposed = true);
      final firstPage = await ref.watch(recentCafeOrdersProvider.future);
      var fresh = firstPage.orders;
      var hasMore = firstPage.hasMore;
      final orders = [...fresh];
      final ids = orders.map((order) => order['id'] as String).toSet();

      while (!disposed && hasMore && fresh.isNotEmpty) {
        final page = await _fetchCafeOrders(afterId: fresh.last['id'] as String);
        fresh = _newCafeOrders(page, ids);
        orders.addAll(fresh);
        hasMore = page.length >= _cafeOrdersPageSize;
      }
      return orders;
    });

List<Map<String, dynamic>> _newCafeOrders(List<dynamic> page, Set<String> ids) {
  return [
    for (final entry in page.whereType<Map>())
      if (entry['id'] != null &&
          entry['id'].toString().isNotEmpty &&
          ids.add(entry['id'].toString()))
        _normalizeCafeOrder(Map<String, dynamic>.from(entry)),
  ];
}

Map<String, dynamic> _normalizeCafeOrder(Map<String, dynamic> m) {
  final items = (m['items'] is List) ? (m['items'] as List) : const [];
  final itemCount = items.whereType<Map>().fold<num>(0, (count, item) => count + (_parseDouble(item['qty'] ?? item['quantity']) ?? 1));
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
    'itemCount': itemCount,
    'date': dateStr,
    'timeSlot': timeStr,
    'rawStatus': (m['status'] ?? '').toString(),
    'status': _normalizeBookingStatus(m['status']),
    'amount': _parseDouble(m['grandTotal']),
    'createdAt': createdAt,
  };
}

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
    .family<AsyncValue<List<Map<String, dynamic>>>, List<String>>(
      (ref, statuses) => _watchBookings(ref, statuses, ref.watch(cafeOrdersProvider)),
    );

final recentBookingsStreamProvider = Provider.autoDispose(
  (ref) => _watchBookings(
    ref,
    const [],
    ref.watch(recentCafeOrdersProvider).whenData((page) => page.orders),
    waitForActivity: true,
  ),
);

AsyncValue<List<Map<String, dynamic>>> _watchBookings(
  Ref ref,
  List<String> statuses,
  AsyncValue<List<Map<String, dynamic>>> cafeAsync, {
  bool waitForActivity = false,
}) {
  final chatAsync = ref.watch(chatListStreamProvider);
  final hotelAsync = ref.watch(hotelBookingsProvider);
  final salonAsync = ref.watch(salonBookingsProvider);

  final hasAnyData =
      chatAsync.hasValue ||
      hotelAsync.hasValue ||
      cafeAsync.hasValue ||
      salonAsync.hasValue;

  final isLoading = hotelAsync.isLoading ||
      cafeAsync.isLoading ||
      salonAsync.isLoading ||
      chatAsync.isLoading;
  if (!hasAnyData && isLoading) {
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

  final persistedIds = <Object?>{
    for (final booking in combined.entries)
      if (!booking.key.startsWith('chat_')) booking.value['id'],
  };
  final merged = combined.entries
      .where((entry) => !entry.key.startsWith('chat_') || !persistedIds.contains(entry.value['id']))
      .map((entry) => entry.value)
      .where((b) => statuses.isEmpty || statuses.contains(b['status']))
      .toList();
  merged.sort(
    (a, b) => (b['createdAt']?.toString() ?? '').compareTo(
      a['createdAt']?.toString() ?? '',
    ),
  );
  if (waitForActivity && merged.isEmpty && isLoading) {
    return const AsyncLoading();
  }
  return AsyncData(merged);
}

List<Map<String, dynamic>> mergeCustomerActivity(
  List<Map<String, dynamic>> bookings,
  List<RecentVisit> visits,
) {
  final bookingIds = bookings.map((item) => item['id']).toSet();
  final activity = [
    ...bookings,
    for (final visit in visits)
      if (!bookingIds.contains(visit.id))
        <String, dynamic>{
          'id': visit.id,
          'type': 'visit',
          'status': 'completed',
          'businessId': visit.businessId,
          'businessName': visit.businessName,
          'branchName': visit.branchName,
          'amount': visit.amount,
          'serviceName': visit.summary,
          'createdAt': visit.occurredAt.toIso8601String(),
        },
  ];
  DateTime occurredAt(Map<String, dynamic> item) =>
      DateTime.tryParse(item['createdAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0);
  return activity..sort((a, b) => occurredAt(b).compareTo(occurredAt(a)));
}
