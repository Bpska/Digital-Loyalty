import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';

final activityAccountProvider = Provider<String?>(
  (ref) => ref.watch(
    sessionControllerProvider.select((session) => session.value?.user.id),
  ),
);

final customerBookingsProvider = FutureProvider.autoDispose
    .family<List<CustomerBookingItem>, String>((ref, accountId) async {
      final response = await ref
          .watch(diningApiProvider)
          .dio
          .get<Map<String, dynamic>>('/customer/bookings');
      final items = (response.data?['items'] as List? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(CustomerBookingItem.fromJson)
          .toList();
      items.sort((a, b) {
        final aUpcoming = a.section == 'upcoming';
        final bUpcoming = b.section == 'upcoming';
        if (aUpcoming != bUpcoming) return aUpcoming ? -1 : 1;
        final aDate = '${a.date} ${a.time ?? ''}';
        final bDate = '${b.date} ${b.time ?? ''}';
        return aUpcoming ? aDate.compareTo(bDate) : bDate.compareTo(aDate);
      });
      return items;
    });

final customerOffersProvider = FutureProvider.autoDispose
    .family<List<CustomerOffer>, String>((ref, accountId) async {
      final response = await ref
          .watch(diningApiProvider)
          .dio
          .get<Map<String, dynamic>>('/customer/offers');
      return (response.data?['items'] as List? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(CustomerOffer.fromJson)
          .toList();
    });

final class CustomerBookingItem {
  CustomerBookingItem.fromJson(Map<String, dynamic> json)
    : id = json['id'] as String,
      businessName = json['businessName'] as String,
      title = json['title'] as String,
      type = json['type'] as String,
      status = json['status'] as String,
      section = json['section'] as String,
      date = json['date'] as String,
      endDate = json['endDate'] as String?,
      time = json['time'] as String?,
      reference = json['reference'] as String?;

  final String id, businessName, title, type, status, section, date;
  final String? endDate, time, reference;

  String get statusLabel => switch (status) {
    'PENDING' => 'Awaiting confirmation',
    'PENDING_PAYMENT' => 'Payment pending',
    'APPROVED' || 'CONFIRMED' => 'Confirmed',
    'IN_PROGRESS' || 'STARTED' => 'In progress',
    'CHECKED_IN' => 'Checked in',
    'CHECKED_OUT' => 'Checked out',
    'DRAFT' || 'OPEN' => 'Order active',
    _ => status.toLowerCase().replaceAll('_', ' '),
  };
}

final class CustomerOffer {
  CustomerOffer.fromJson(Map<String, dynamic> json)
    : id = json['id'] as String,
      title = json['title'] as String,
      businessName = json['businessName'] as String,
      businessId = json['businessId'] as String,
      description = json['description'] as String,
      type = json['type'] as String,
      claimed = json['status'] == 'claimed',
      code = json['redemptionCode'] as String?,
      validTo = DateTime.tryParse(json['validTo']?.toString() ?? '');

  final String id, title, businessName, businessId, description, type;
  final bool claimed;
  final String? code;
  final DateTime? validTo;
}
