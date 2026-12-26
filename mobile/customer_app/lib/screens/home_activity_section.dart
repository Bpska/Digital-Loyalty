import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class HomeActivitySection extends StatelessWidget {
  const HomeActivitySection({
    super.key,
    required this.activity,
    required this.places,
    required this.onViewAll,
    required this.onViewActivity,
    this.isLoading = false,
  });

  final List<Map<String, dynamic>> activity;
  final List<NearbyBranch> places;
  final VoidCallback onViewAll;
  final ValueChanged<Map<String, dynamic>> onViewActivity;
  final bool isLoading;

  NearbyBranch? _placeFor(Map<String, dynamic> item) {
    final branchId = _value(item['branchId']);
    if (branchId != null) {
      return places.where((place) => place.id == branchId).firstOrNull;
    }
    final businessId = _value(item['businessId']);
    return places
        .where(
          (place) => businessId == null
              ? place.businessName == item['businessName']
              : place.businessId == businessId,
        )
        .firstOrNull;
  }

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text(
            context.tr('Your Activity'),
            style: HeyLaneType.title3(color: appearance.text),
          ),
        ),
        if (activity.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Text(
              isLoading
                  ? context.tr('Loading...')
                  : context.tr(
                      'Your bookings, orders and visits will appear here.',
                    ),
              style: HeyLaneType.bodyS(color: appearance.muted),
            ),
          )
        else
          for (final item in activity.take(3))
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _ActivityCard(
                item: item,
                place: _placeFor(item),
                onTap: () => onViewActivity(item),
              ),
            ),
        if (!isLoading || activity.isNotEmpty)
          Align(
            alignment: AlignmentDirectional.centerEnd,
            child: TextButton.icon(
              onPressed: onViewAll,
              iconAlignment: IconAlignment.end,
              icon: const Icon(Icons.chevron_right_rounded, size: 18),
              label: Text(context.tr('All activity')),
            ),
          ),
      ],
    );
  }
}

class _ActivityCard extends StatelessWidget {
  const _ActivityCard({
    required this.item,
    required this.place,
    required this.onTap,
  });

  final Map<String, dynamic> item;
  final NearbyBranch? place;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final type = switch (item['type']) {
      'cafe' => (context.tr('Café Order'), HeyLaneIconName.catCafe),
      'hotel' => (context.tr('Hotel booking'), HeyLaneIconName.catStay),
      'salon' => (context.tr('Salon Booking'), HeyLaneIconName.catSalon),
      'visit' => (context.tr('Visit'), HeyLaneIconName.uiPlace),
      _ => (context.tr('Booking'), HeyLaneIconName.uiPlace),
    };
    final status = switch (item['status']) {
      'completed' => context.tr('Completed'),
      'confirmed' => context.tr('Confirmed'),
      'cancelled' => context.tr('Cancelled'),
      'pending' => context.tr('Pending'),
      _ => item['rawStatus']?.toString().replaceAll('_', ' '),
    };
    final photo =
        [
          item['imageUrl']?.toString(),
          place?.coverUrl,
          ...?place?.coverPhotos,
          place?.logoUrl,
        ].whereType<String>().firstWhere(
          (url) => url.trim().isNotEmpty,
          orElse: () => '',
        );
    final businessName = _value(item['businessName']) ?? context.tr('Booking');
    final branchName = _value(item['branchName']) ?? _value(place?.branchName);
    final serviceName = _value(item['serviceName']);
    final amount = num.tryParse(item['amount']?.toString() ?? '');
    final itemCount = num.tryParse(item['itemCount']?.toString() ?? '');
    final hours = num.tryParse(item['hourlyPackHours']?.toString() ?? '');
    final nights = num.tryParse(item['nightsCount']?.toString() ?? '');
    final reference =
        _value(item['orderNumber']) ?? _value(item['bookingNumber']);
    final isOrder = item['type'] == 'cafe';
    final date = _activityDate(context);
    final details = [
      if (isOrder && itemCount != null && itemCount > 0)
        (
          Icons.shopping_bag_outlined,
          context.tr(itemCount == 1 ? '{0} item' : '{0} items', {
            '0': NumberFormat('0.##').format(itemCount),
          }),
        ),
      if (hours != null && hours > 0)
        (
          Icons.schedule,
          context.tr('{0} hr stay', {'0': NumberFormat('0.##').format(hours)}),
        )
      else if (nights != null && nights > 0)
        (
          Icons.bed_outlined,
          context.tr(nights == 1 ? '{0} night' : '{0} nights', {
            '0': NumberFormat('0').format(nights),
          }),
        ),
      if (date != null) (Icons.calendar_today_outlined, date),
      if (reference != null && !_uuid.hasMatch(reference))
        (
          Icons.receipt_long_outlined,
          context.tr(isOrder ? 'Order {0}' : 'Booking {0}', {'0': reference}),
        ),
    ];
    final statusColor = switch (item['status']) {
      'completed' || 'confirmed' => appearance.accent,
      'cancelled' => Theme.of(context).colorScheme.error,
      _ => appearance.secondaryText,
    };
    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: appearance.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 148),
          child: Padding(
            padding: const EdgeInsets.all(13),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    HeyLaneNetworkImage(
                      url: photo,
                      width: 76,
                      height: 72,
                      borderRadius: BorderRadius.circular(12),
                      fallbackIcon: type.$2,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Wrap(
                            spacing: 8,
                            runSpacing: 4,
                            children: [
                              Text(
                                type.$1,
                                style: HeyLaneType.bodyS(
                                  color: appearance.muted,
                                ),
                              ),
                              if (status != null && status.trim().isNotEmpty)
                                Text(
                                  status,
                                  style: HeyLaneType.label(color: statusColor),
                                ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text(
                            businessName,
                            style: HeyLaneType.bodyL(
                              color: appearance.text,
                            ).copyWith(fontWeight: FontWeight.w700),
                          ),
                          if (branchName != null &&
                              branchName.toLowerCase() !=
                                  businessName.toLowerCase())
                            Text(
                              branchName,
                              style: HeyLaneType.bodyS(
                                color: appearance.secondaryText,
                              ),
                            ),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: appearance.muted),
                  ],
                ),
                if (serviceName != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    serviceName,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: HeyLaneType.bodyS(color: appearance.secondaryText),
                  ),
                ],
                if (details.isNotEmpty || amount != null) ...[
                  const SizedBox(height: 9),
                  Wrap(
                    spacing: 13,
                    runSpacing: 7,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      if (amount != null && amount.isFinite)
                        Text(
                          NumberFormat.currency(
                            locale: 'en_IN',
                            symbol: '₹',
                            decimalDigits: amount % 1 == 0 ? 0 : 2,
                          ).format(amount),
                          style: HeyLaneType.bodyL(
                            color: appearance.text,
                          ).copyWith(fontWeight: FontWeight.w700),
                        ),
                      for (final (icon, text) in details)
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(icon, size: 15, color: appearance.accent),
                            const SizedBox(width: 5),
                            Flexible(
                              child: Text(
                                text,
                                style: HeyLaneType.bodyS(
                                  color: appearance.secondaryText,
                                ),
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  String? _activityDate(BuildContext context) {
    final type = item['type'];
    if (type == 'hotel') {
      final checkIn = _dateOnly(item['checkIn']);
      final checkOut = _dateOnly(item['checkOut']);
      final arrival = _value(item['arrivalTime']);
      if (checkIn != null) {
        if (checkOut != null && checkOut != checkIn) {
          return '$checkIn → $checkOut';
        }
        return [checkIn, arrival].whereType<String>().join(', ');
      }
      final bookedDates = _value(item['date']);
      if (bookedDates != null) return bookedDates;
    }
    if (type == 'salon') {
      final date = _dateOnly(item['bookingDate']) ?? _value(item['date']);
      final appointment = [
        date,
        _value(item['timeSlot']),
      ].whereType<String>().join(', ');
      if (appointment.isNotEmpty) return appointment;
    }
    final time = DateTime.tryParse(_value(item['createdAt']) ?? '')?.toLocal();
    if (time == null) return _value(item['date']);
    return DateUtils.isSameDay(time, DateTime.now())
        ? '${context.tr('Today')}, ${MaterialLocalizations.of(context).formatTimeOfDay(TimeOfDay.fromDateTime(time))}'
        : DateFormat.MMMd().add_jm().format(time);
  }
}

String? _dateOnly(dynamic raw) {
  final date = DateTime.tryParse(_value(raw)?.split('T').first ?? '');
  return date == null ? null : DateFormat.MMMd().format(date);
}

String? _value(dynamic raw) {
  final text = raw?.toString().trim();
  return text == null || text.isEmpty ? null : text;
}

final _uuid = RegExp(
  r'^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$',
  caseSensitive: false,
);
