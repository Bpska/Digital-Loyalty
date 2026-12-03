import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

const _sections = [
  ('upcoming', 'Upcoming'),
  ('past', 'Past'),
  ('cancelled', 'Cancelled'),
];

class MyBookingsScreen extends ConsumerWidget {
  const MyBookingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(activityAccountProvider);
    final bookings = account == null
        ? const AsyncData<List<CustomerBookingItem>>([])
        : ref.watch(customerBookingsProvider(account));
    final colors = Theme.of(context).colorScheme;

    Future<void> refresh() async {
      if (account == null) return;
      try {
        final _ = await ref.refresh(customerBookingsProvider(account).future);
      } catch (_) {
        // The provider exposes the error for the retry state.
      }
    }

    return DefaultTabController(
      length: _sections.length,
      child: Scaffold(
        appBar: AppBar(
          title: Text(
            'My Bookings',
            style: HeyLaneType.title2(color: colors.onSurface),
          ),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(59),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                HeyLaneSpacing.screenMargin,
                2,
                HeyLaneSpacing.screenMargin,
                9,
              ),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: colors.surfaceContainerHighest,
                  borderRadius: HeyLaneRadius.borderM,
                ),
                child: Padding(
                  padding: const EdgeInsets.all(4),
                  child: TabBar(
                    padding: EdgeInsets.zero,
                    labelPadding: EdgeInsets.zero,
                    dividerHeight: 0,
                    indicatorSize: TabBarIndicatorSize.tab,
                    indicator: BoxDecoration(
                      color: colors.primary,
                      borderRadius: HeyLaneRadius.borderS,
                    ),
                    labelColor: colors.onPrimary,
                    unselectedLabelColor: colors.onSurfaceVariant,
                    labelStyle: HeyLaneType.label().copyWith(fontSize: 14),
                    tabs: [
                      for (final (_, label) in _sections)
                        Tab(
                          height: 40,
                          child: Text(
                            label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        body: bookings.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => _BookingMessage(
            icon: HeyLaneIconName.uiInfo,
            title: 'Could not load bookings',
            message: 'Check your connection and try again.',
            retry: refresh,
          ),
          data: (items) => TabBarView(
            children: [
              for (final (section, _) in _sections)
                _BookingList(
                  key: PageStorageKey(section),
                  section: section,
                  items: items
                      .where((item) => item.section == section)
                      .toList(),
                  refresh: refresh,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BookingList extends StatelessWidget {
  const _BookingList({
    super.key,
    required this.section,
    required this.items,
    required this.refresh,
  });

  final String section;
  final List<CustomerBookingItem> items;
  final Future<void> Function() refresh;

  @override
  Widget build(BuildContext context) {
    final featured = section == 'upcoming' && items.isNotEmpty;
    final colors = Theme.of(context).colorScheme;
    final count = items.length;
    return RefreshIndicator(
      onRefresh: refresh,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
        itemCount: items.isEmpty ? 1 : count + 1,
        separatorBuilder: (_, _) => const SizedBox(height: HeyLaneSpacing.s3),
        itemBuilder: (context, index) {
          if (items.isEmpty) {
            final (title, message) = switch (section) {
              'upcoming' => (
                'No upcoming bookings',
                'New appointments, stays, and active orders will appear here.',
              ),
              'cancelled' => (
                'No cancelled bookings',
                'Cancelled bookings will appear here.',
              ),
              _ => ('No past bookings', 'Completed bookings will appear here.'),
            };
            return _BookingMessage(
              icon: HeyLaneIconName.uiCalendar,
              title: title,
              message: message,
            );
          }

          if (index == 0) {
            return Text(
              '$count ${count == 1 ? 'booking' : 'bookings'}',
              style: HeyLaneType.label(color: colors.onSurfaceVariant),
            );
          }

          final item = items[index - 1];
          return _BookingTicket(
            item: item,
            featured: featured && index == 1,
            onTap: () => showModalBottomSheet<void>(
              context: context,
              useSafeArea: true,
              isScrollControlled: true,
              showDragHandle: true,
              builder: (context) => _BookingDetails(item: item),
            ),
          );
        },
      ),
    );
  }
}

class _BookingMessage extends StatelessWidget {
  const _BookingMessage({
    required this.icon,
    required this.title,
    required this.message,
    this.retry,
  });

  final HeyLaneIconName icon;
  final String title, message;
  final VoidCallback? retry;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: HeyLaneSpacing.s4,
        vertical: HeyLaneSpacing.s8,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          _TypeTile(icon: icon),
          const SizedBox(height: HeyLaneSpacing.s4),
          Text(
            title,
            textAlign: TextAlign.center,
            style: HeyLaneType.title2(color: colors.onSurface),
          ),
          const SizedBox(height: HeyLaneSpacing.s1),
          Text(
            message,
            textAlign: TextAlign.center,
            style: HeyLaneType.body(color: colors.onSurfaceVariant),
          ),
          if (retry != null) ...[
            const SizedBox(height: HeyLaneSpacing.s3),
            HeyLaneButton.secondary(
              label: 'Retry',
              onPressed: retry,
              fullWidth: false,
            ),
          ],
        ],
      ),
    );
  }
}

HeyLaneIconName _iconFor(CustomerBookingItem item) => switch (item.type) {
  'hotel' => HeyLaneIconName.catStay,
  'dining' => HeyLaneIconName.catRestaurant,
  _ => HeyLaneIconName.catSalon,
};

DateTime? _parseDate(CustomerBookingItem item, String value) {
  final date = DateTime.tryParse(value);
  return item.type == 'dining' ? date?.toLocal() : date;
}

String _dateFor(CustomerBookingItem item, BuildContext context) {
  final date = _parseDate(item, item.date);
  if (date == null) return '';
  final localizations = MaterialLocalizations.of(context);
  final end = _parseDate(item, item.endDate ?? '');
  final showYear =
      date.year != DateTime.now().year ||
      (end != null && end.year != date.year);
  final format = showYear
      ? localizations.formatShortDate
      : localizations.formatShortMonthDay;
  return end == null ? format(date) : '${format(date)} – ${format(end)}';
}

String _timeFor(CustomerBookingItem item, BuildContext context) {
  final clock = item.time;
  final date = clock != null
      ? DateFormat('HH:mm').tryParseStrict(clock)
      : item.type == 'dining'
      ? _parseDate(item, item.date)
      : null;
  return date == null ? '' : TimeOfDay.fromDateTime(date).format(context);
}

class _TypeTile extends StatelessWidget {
  const _TypeTile({required this.icon, this.featured = false});

  final HeyLaneIconName icon;
  final bool featured;

  @override
  Widget build(BuildContext context) => Container(
    height: 46,
    width: 46,
    decoration: BoxDecoration(
      color: featured ? HeyLaneColors.nightSoft : HeyLaneColors.emeraldTint,
      borderRadius: HeyLaneRadius.borderS,
    ),
    child: Center(
      child: HeyLaneIcon(
        icon,
        size: 24,
        color: featured ? HeyLaneColors.gold : HeyLaneColors.emeraldDark,
      ),
    ),
  );
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.item});

  final CustomerBookingItem item;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final label = item.statusLabel;
    final (background, foreground) = switch ((item.section, item.status)) {
      ('cancelled', _) => (colors.errorContainer, colors.onErrorContainer),
      (_, 'PENDING' || 'PENDING_PAYMENT') => (
        HeyLaneColors.goldTint,
        HeyLaneColors.goldInk,
      ),
      (
        _,
        'CONFIRMED' ||
            'APPROVED' ||
            'CHECKED_IN' ||
            'STARTED' ||
            'IN_PROGRESS' ||
            'DRAFT' ||
            'OPEN',
      ) =>
        (HeyLaneColors.emeraldTint, HeyLaneColors.emeraldDark),
      _ => (colors.surfaceContainerHighest, colors.onSurfaceVariant),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: background,
        borderRadius: HeyLaneRadius.borderFull,
      ),
      child: Text(
        label.isEmpty
            ? label
            : '${label[0].toUpperCase()}${label.substring(1)}',
        style: HeyLaneType.label(color: foreground),
      ),
    );
  }
}

class _BookingTicket extends StatelessWidget {
  const _BookingTicket({
    required this.item,
    required this.featured,
    required this.onTap,
  });

  final CustomerBookingItem item;
  final bool featured;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final foreground = featured ? HeyLaneColors.textOnDark : colors.onSurface;
    final secondary = featured
        ? HeyLaneColors.textSoftOnDark
        : colors.onSurfaceVariant;

    return Material(
      color: featured ? HeyLaneColors.night : colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: HeyLaneRadius.borderXl,
        side: featured
            ? BorderSide.none
            : BorderSide(color: colors.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(HeyLaneSpacing.s4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (featured) ...[
                Text(
                  item.type == 'dining' ? 'Active order' : 'Next booking',
                  style: HeyLaneType.label(color: HeyLaneColors.gold),
                ),
                const SizedBox(height: HeyLaneSpacing.s3),
              ],
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _TypeTile(icon: _iconFor(item), featured: featured),
                  const SizedBox(width: HeyLaneSpacing.s3),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.businessName,
                          style: HeyLaneType.title3(color: foreground),
                        ),
                        Text(
                          item.title,
                          style: HeyLaneType.bodyS(color: secondary),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: HeyLaneSpacing.s3),
              _StatusChip(item: item),
              const SizedBox(height: HeyLaneSpacing.s3),
              _Schedule(item: item, featured: featured),
              const SizedBox(height: HeyLaneSpacing.s3),
              Row(
                children: [
                  if (item.reference case final reference?
                      when reference.isNotEmpty)
                    Expanded(
                      child: Text(
                        reference,
                        style: HeyLaneType.caption(color: secondary),
                      ),
                    )
                  else
                    const Spacer(),
                  const SizedBox(width: HeyLaneSpacing.s2),
                  Text('Details', style: HeyLaneType.label(color: foreground)),
                  const SizedBox(width: HeyLaneSpacing.s1),
                  HeyLaneIcon(
                    HeyLaneIconName.uiChevronRight,
                    size: 16,
                    color: foreground,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Schedule extends StatelessWidget {
  const _Schedule({required this.item, this.featured = false});

  final CustomerBookingItem item;
  final bool featured;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final date = _dateFor(item, context);
    final time = _timeFor(item, context);
    if (date.isEmpty && time.isEmpty) return const SizedBox.shrink();
    final accent = featured ? HeyLaneColors.gold : colors.primary;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(HeyLaneSpacing.s3),
      decoration: BoxDecoration(
        color: featured ? HeyLaneColors.nightSoft : HeyLaneColors.paper,
        borderRadius: HeyLaneRadius.borderS,
      ),
      child: Row(
        children: [
          HeyLaneIcon(HeyLaneIconName.uiCalendar, size: 20, color: accent),
          const SizedBox(width: HeyLaneSpacing.s2),
          Expanded(
            child: Text(
              [
                if (date.isNotEmpty) date,
                if (time.isNotEmpty) time,
              ].join(' · '),
              style: HeyLaneType.bodyS(
                color: featured ? HeyLaneColors.textOnDark : colors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BookingDetails extends StatefulWidget {
  const _BookingDetails({required this.item});

  final CustomerBookingItem item;

  @override
  State<_BookingDetails> createState() => _BookingDetailsState();
}

class _BookingDetailsState extends State<_BookingDetails> {
  bool _copied = false;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final item = widget.item;
    final reference = item.reference;
    return SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(
          HeyLaneSpacing.screenMargin,
          0,
          HeyLaneSpacing.screenMargin,
          HeyLaneSpacing.s6,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _TypeTile(icon: _iconFor(item)),
            const SizedBox(height: HeyLaneSpacing.s3),
            Text(
              item.businessName,
              style: HeyLaneType.title1(color: colors.onSurface),
            ),
            Text(
              item.title,
              style: HeyLaneType.bodyL(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: HeyLaneSpacing.s3),
            _StatusChip(item: item),
            const SizedBox(height: HeyLaneSpacing.s4),
            _Schedule(item: item),
            if (reference != null && reference.isNotEmpty) ...[
              const SizedBox(height: HeyLaneSpacing.s4),
              Text(
                'Booking reference',
                style: HeyLaneType.caption(color: colors.onSurfaceVariant),
              ),
              Row(
                children: [
                  Expanded(
                    child: SelectableText(
                      reference,
                      style: HeyLaneType.bodyL(color: colors.onSurface),
                    ),
                  ),
                  TextButton(
                    onPressed: () async {
                      await Clipboard.setData(ClipboardData(text: reference));
                      if (mounted) setState(() => _copied = true);
                    },
                    child: Semantics(
                      liveRegion: true,
                      child: Text(_copied ? 'Copied' : 'Copy'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class CustomerBookingCard extends StatelessWidget {
  const CustomerBookingCard({super.key, required this.item, this.onTap});

  final CustomerBookingItem item;
  final VoidCallback? onTap;

  String _dateLabel(String value) {
    final date = DateTime.tryParse(value);
    if (date == null) return '';
    return DateFormat.MMMd().format(
      item.type == 'dining' ? date.toLocal() : date,
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final icon = _iconFor(item);
    final date = _dateLabel(item.date);
    final end = item.endDate;
    final timeText = item.time;
    final time = timeText == null
        ? null
        : DateFormat('HH:mm').tryParseStrict(timeText);
    return Material(
      color: colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: HeyLaneRadius.borderL,
        side: BorderSide(color: colors.outlineVariant),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: HeyLaneRadius.borderL,
        child: Padding(
          padding: const EdgeInsets.all(HeyLaneSpacing.s4),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.emeraldTint,
                  borderRadius: HeyLaneRadius.borderS,
                ),
                child: Center(
                  child: HeyLaneIcon(
                    icon,
                    size: 22,
                    color: HeyLaneColors.emeraldDark,
                  ),
                ),
              ),
              const SizedBox(width: HeyLaneSpacing.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.businessName,
                      style: HeyLaneType.title3(color: colors.onSurface),
                    ),
                    Text(
                      item.title,
                      style: HeyLaneType.bodyS(color: colors.onSurfaceVariant),
                    ),
                    const SizedBox(height: HeyLaneSpacing.s1),
                    Text(
                      [
                        if (end != null)
                          '$date – ${_dateLabel(end)}'
                        else if (date.isNotEmpty)
                          date,
                        if (time != null)
                          TimeOfDay.fromDateTime(time).format(context),
                        item.statusLabel,
                      ].join(' · '),
                      style: HeyLaneType.label(color: colors.onSurface),
                    ),
                    if (item.reference case final reference?
                        when reference.isNotEmpty)
                      Text(
                        reference,
                        style: HeyLaneType.caption(
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              if (onTap != null)
                HeyLaneIcon(
                  HeyLaneIconName.uiChevronRight,
                  size: 18,
                  color: colors.onSurfaceVariant,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
