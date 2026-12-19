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

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              context.tr('Your Activity'),
              style: HeyLaneType.title3(color: appearance.text),
            ),
            TextButton.icon(
              onPressed: onViewAll,
              iconAlignment: IconAlignment.end,
              icon: const Icon(Icons.chevron_right_rounded, size: 18),
              label: Text(context.tr('All activity')),
            ),
          ],
        ),
        if (activity.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Text(
              isLoading
                  ? context.tr('Loading...')
                  : context.tr('Your bookings, orders and visits will appear here.'),
              style: HeyLaneType.bodyS(color: appearance.muted),
            ),
          )
        else
          for (final item in activity.take(3))
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _ActivityCard(
                item: item,
                place: places
                    .where(
                      (place) =>
                          place.id == item['branchId'] ||
                          place.businessId == item['businessId'] ||
                          (item['businessId']?.toString().isNotEmpty != true &&
                              place.businessName == item['businessName']),
                    )
                    .firstOrNull,
                onTap: () => onViewActivity(item),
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
    final amount = num.tryParse(item['amount']?.toString() ?? '');
    final itemCount = num.tryParse(item['itemCount']?.toString() ?? '');
    final time = DateTime.tryParse(
      item['createdAt']?.toString() ?? '',
    )?.toLocal();
    final today = time != null && DateUtils.isSameDay(time, DateTime.now());
    final date = time == null
        ? item['date']?.toString()
        : today
        ? '${context.tr('Today')}, ${MaterialLocalizations.of(context).formatTimeOfDay(TimeOfDay.fromDateTime(time))}'
        : DateFormat.MMMd().add_jm().format(time);
    final details = [
      if (itemCount != null && itemCount > 0)
        context.tr(itemCount == 1 ? '{0} item' : '{0} items', {
          '0': NumberFormat('0.##').format(itemCount),
        })
      else if (item['serviceName']?.toString().isNotEmpty == true)
        item['serviceName'].toString(),
      if (amount != null)
        NumberFormat.currency(
          locale: 'en_IN',
          symbol: '₹',
          decimalDigits: amount % 1 == 0 ? 0 : 2,
        ).format(amount),
      if (item['type'] == 'hotel' &&
          item['date']?.toString().isNotEmpty == true)
        item['date'].toString()
      else if (date?.isNotEmpty == true)
        date!,
    ];
    final statusColor =
        item['status'] == 'completed' || item['status'] == 'confirmed'
        ? appearance.accent
        : appearance.secondaryText;
    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: appearance.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(9),
          child: Row(
            children: [
              HeyLaneNetworkImage(
                url: photo,
                width: 68,
                height: 52,
                borderRadius: BorderRadius.circular(9),
                fallbackIcon: type.$2,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      [
                        type.$1,
                        if (status?.isNotEmpty == true) status!,
                      ].join(' · '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.caption(
                        color: statusColor,
                      ).copyWith(fontWeight: FontWeight.w700),
                    ),
                    Text(
                      item['businessName']?.toString() ?? context.tr('Booking'),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.label(color: appearance.text),
                    ),
                    if (details.isNotEmpty)
                      Text(
                        details.join(' · '),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: HeyLaneType.caption(
                          color: appearance.secondaryText,
                        ),
                      ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: appearance.muted),
            ],
          ),
        ),
      ),
    );
  }
}
