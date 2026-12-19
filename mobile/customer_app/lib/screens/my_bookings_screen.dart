// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_order_details_screen.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class MyBookingsScreen extends StatelessWidget {
  const MyBookingsScreen({
    super.key,
    this.showAllFirst = false,
    this.visits = const [],
    this.focusedActivityId,
    this.stayFinder,
  });

  final bool showAllFirst;
  final List<RecentVisit> visits;
  final String? focusedActivityId;
  final WidgetBuilder? stayFinder;

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 4,
      initialIndex: showAllFirst ? 0 : 1,
      child: Scaffold(
        backgroundColor: context.heyLane.background,
        appBar: AppBar(
          backgroundColor: context.heyLane.background,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          leading: IconButton(
            tooltip: MaterialLocalizations.of(context).backButtonTooltip,
            icon: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: context.heyLane.text),
            onPressed: () => Navigator.of(context).maybePop(),
          ),
          title: Text(
            context.tr('Bookings & Orders'),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: HeyLaneType.title2(color: context.heyLane.text),
          ),
          actions: [
            if (stayFinder != null)
              TextButton.icon(
                icon: const Icon(Icons.add_rounded, size: 16),
                label: Text(context.tr('Find a Stay')),
                onPressed: () => Navigator.of(context).push<void>(MaterialPageRoute(builder: stayFinder!)),
              ),
          ],
          bottom: TabBar(
            indicatorColor: HeyLaneColors.emerald,
            indicatorWeight: 2.5,
            labelColor: context.heyLane.text,
            unselectedLabelColor: context.heyLane.muted,
            labelStyle: const TextStyle(fontFamily: 'Geist', fontSize: 14, fontWeight: FontWeight.w600),
            unselectedLabelStyle: const TextStyle(fontFamily: 'Geist', fontSize: 14, fontWeight: FontWeight.w500),
            tabs: [
              Tab(text: context.tr('All')),
              Tab(text: context.tr('Upcoming')),
              Tab(text: context.tr('Past')),
              Tab(text: context.tr('Cancelled')),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            _BookingList(statuses: const [], visits: visits, focusedActivityId: focusedActivityId),
            const _BookingList(statuses: ['pending', 'confirmed']),
            _BookingList(statuses: const ['completed'], visits: visits),
            const _BookingList(statuses: ['cancelled']),
          ],
        ),
      ),
    );
  }
}

class _BookingList extends ConsumerWidget {
  final List<String> statuses;
  final List<RecentVisit> visits;
  final String? focusedActivityId;

  const _BookingList({required this.statuses, this.visits = const [], this.focusedActivityId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bookingsAsync = ref.watch(bookingsStreamProvider(const []));

    return bookingsAsync.when(
      loading: () => _buildSkeletons(),
      error: (_, __) => Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 36, color: HeyLaneColors.sos),
            const SizedBox(height: 12),
            Text(context.tr('Could not load bookings'), style: HeyLaneType.title3(color: context.heyLane.text)),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: () {
                ref.invalidate(chatFeedStreamProvider);
                ref.invalidate(hotelBookingsProvider);
                ref.invalidate(recentCafeOrdersProvider);
                ref.invalidate(salonBookingsProvider);
              },
              child: Text(context.tr('Retry')),
            ),
          ],
        ),
      ),
      data: (bookings) {
        final activity = mergeCustomerActivity(bookings, visits);
        final docs = activity.where((entry) => statuses.isEmpty || statuses.contains(entry['status'])).toList();
        final focused = docs.indexWhere((entry) => focusedActivityId != null && entry['id'] == focusedActivityId);
        if (focused > 0) docs.insert(0, docs.removeAt(focused));
        if (docs.isEmpty) return _buildEmpty(context);
        return RefreshIndicator(
          color: HeyLaneColors.emerald,
          onRefresh: () async {
            ref.invalidate(chatFeedStreamProvider);
            ref.invalidate(hotelBookingsProvider);
            ref.invalidate(recentCafeOrdersProvider);
            ref.invalidate(salonBookingsProvider);
            await Future.wait<void>([
              ref.read(hotelBookingsProvider.future).then((_) {}, onError: (_) {}),
              ref.read(cafeOrdersProvider.future).then((_) {}, onError: (_) {}),
              ref.read(salonBookingsProvider.future).then((_) {}, onError: (_) {}),
            ]);
          },
          child: ListView.builder(
            padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
            itemCount: docs.length,
            itemBuilder: (context, index) => _BookingCard(doc: docs[index]),
          ),
        );
      },
    );
  }

  Widget _buildEmpty(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: const BoxDecoration(color: HeyLaneColors.paper2, shape: BoxShape.circle),
            child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 28, color: HeyLaneColors.ink3)),
          ),
          const SizedBox(height: 16),
          Text(context.tr('No bookings or orders yet'), style: HeyLaneType.title3(color: context.heyLane.text)),
        ],
      ),
    );
  }

  Widget _buildSkeletons() {
    return Padding(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      child: Column(
        children: List.generate(
          3,
          (_) => Container(
            margin: const EdgeInsets.only(bottom: 16),
            height: 100,
            decoration: BoxDecoration(color: HeyLaneColors.white, borderRadius: BorderRadius.circular(20)),
          ),
        ),
      ),
    );
  }
}

class _BookingCard extends ConsumerStatefulWidget {
  final Map<String, dynamic> doc;

  const _BookingCard({required this.doc});

  @override
  ConsumerState<_BookingCard> createState() => _BookingCardState();
}

class _BookingCardState extends ConsumerState<_BookingCard> {
  bool _busy = false;

  Future<void> _handleCancel(String type, String id, String businessName) async {
    final reasonCtrl = TextEditingController();
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          type == 'hotel'
              ? context.tr('Cancel Room Booking?')
              : type == 'cafe'
                  ? context.tr('Cancel Order?')
                  : context.tr('Cancel Booking?'),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(context.tr('Are you sure you want to cancel your booking at {0}?', {'0': businessName})),
            const SizedBox(height: 12),
            TextField(
              controller: reasonCtrl,
              decoration: InputDecoration(
                hintText: context.tr('Reason (optional)'),
                border: const OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(context.tr('Keep'))),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HeyLaneColors.sos, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(context.tr('Confirm Cancel')),
          ),
        ],
      ),
    );
    if (confirm != true || !mounted) return;

    setState(() => _busy = true);
    try {
      String successMessage = context.tr('Cancelled successfully');
      if (type == 'hotel') {
        final unableToCancelMsg = context.tr('Unable to cancel booking');
        final trimmed = reasonCtrl.text.trim();
        final result = await ref.read(hotelBookingControllerProvider.notifier).cancelBooking(
          bookingId: id,
          reason: trimmed.length >= 2 ? trimmed : 'Cancelled by guest in app',
        );
        if (result == null) {
          final errMsg = ref.read(hotelBookingControllerProvider).errorMessage;
          throw StateError(errMsg ?? unableToCancelMsg);
        }
        if (result.refundAmount > 0) {
          successMessage = '${result.message} (Refund ₹${result.refundAmount.toStringAsFixed(2)})';
        }
      } else {
        await cancelBookingOrOrder(type: type, id: id, reason: reasonCtrl.text);
      }
      ref.invalidate(hotelBookingsProvider);
      ref.invalidate(recentCafeOrdersProvider);
      ref.invalidate(salonBookingsProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HeyLaneColors.emerald,
            content: Text(successMessage),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.tr('Could not cancel: {0}', {'0': '$e'}))),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleRequest(String businessId, String businessName, String serviceName) async {
    final reqCtrl = TextEditingController();
    final sent = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.tr('Send Request to {0}', {'0': businessName})),
        content: TextField(
          controller: reqCtrl,
          maxLines: 3,
          decoration: InputDecoration(
            hintText: context.tr('e.g., Early check-in, extra pillow, custom order note...'),
            border: const OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(context.tr('Cancel'))),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HeyLaneColors.emerald, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(context.tr('Send Request')),
          ),
        ],
      ),
    );
    if (sent != true || reqCtrl.text.trim().isEmpty || !mounted) return;

    setState(() => _busy = true);
    try {
      final prefix = serviceName.isNotEmpty ? '[$businessName · $serviceName] ' : '[$businessName] ';
      await sendBookingRequest(businessId: businessId, message: '$prefix${reqCtrl.text.trim()}');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HeyLaneColors.emerald,
            content: Text(context.tr('Request sent!')),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.tr('Could not send request. Please try again.'))),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = widget.doc;
    final id = (data['id'] ?? '').toString();
    final type = (data['type'] ?? 'hotel').toString();
    final businessId = (data['businessId'] ?? '').toString();
    final businessName = data['businessName'] as String? ?? context.tr('Unknown');
    final status = data['status'] as String? ?? 'pending';
    final rawStatus = (data['rawStatus'] ?? status).toString();
    final createdAt = DateTime.tryParse(data['createdAt']?.toString() ?? '')?.toLocal();
    final date = data['date'] as String? ??
        (createdAt == null ? '' : MaterialLocalizations.of(context).formatShortDate(createdAt));
    final timeSlot = data['timeSlot'] as String? ?? '';
    final guests = (data['guestCount'] as num? ?? data['guests'] as num?)?.toInt() ?? 1;
    final serviceName = (data['serviceName'] ?? '').toString().trim();
    final staffName = (data['staffName'] ?? '').toString().trim();
    final amount = (data['amount'] as num?)?.toDouble();
    final chatId = data['chatId'] as String?;
    final upperRaw = rawStatus.toUpperCase();
    final canCancel = type == 'hotel'
        ? (upperRaw == 'PENDING_PAYMENT' || upperRaw == 'CONFIRMED')
        : (status == 'pending' || status == 'confirmed');

    final typeLabel = switch (type) {
      'hotel' => context.tr('Hotel'),
      'cafe' => context.tr('Café Order'),
      'salon' => context.tr('Salon'),
      'visit' => context.tr('Visit'),
      _ => context.tr('Booking'),
    };

    final (chipBg, chipFg, chipLabel) = switch (status) {
      'confirmed' => (context.heyLane.selection, HeyLaneColors.emeraldDark, rawStatus.toLowerCase() == 'preparing' ? context.tr('Preparing') : rawStatus.toLowerCase() == 'ready' ? context.tr('Ready') : context.tr('Confirmed')),
      'pending' => (const Color(0xFFFFF3D6), HeyLaneColors.gold, context.tr('Pending')),
      'completed' => (context.heyLane.surfaceMuted, context.heyLane.muted, context.tr('Completed')),
      'cancelled' => (const Color(0xFFFFE5E5), HeyLaneColors.sos, context.tr('Cancelled')),
      _ => (context.heyLane.surfaceMuted, context.heyLane.muted, status),
    };

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: type == 'cafe' && data['diningOrder'] == true && id.isNotEmpty
          ? () => Navigator.of(context, rootNavigator: true).push(MaterialPageRoute(
              builder: (_) => DiningOrderDetailsScreen(orderId: id, businessName: businessName)))
          : chatId != null
          ? () => Navigator.of(context, rootNavigator: true).push(
                CupertinoPageRoute<void>(
                  builder: (_) => ChatThreadScreen(chatId: chatId, placeName: businessName),
                ),
              )
          : null,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: context.heyLane.surface,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: context.heyLane.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                if (data['imageUrl']?.toString().trim().isNotEmpty == true) ...[
                  HeyLaneNetworkImage(
                    url: data['imageUrl'].toString(),
                    width: 38,
                    height: 34,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  const SizedBox(width: 8),
                ],
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: context.heyLane.selection,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    typeLabel,
                    style: const TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: HeyLaneColors.emeraldDark,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    businessName,
                    style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 16),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(color: chipBg, borderRadius: BorderRadius.circular(8)),
                  child: Text(
                    chipLabel,
                    style: TextStyle(fontFamily: 'Geist', fontSize: 12, fontWeight: FontWeight.w700, color: chipFg),
                  ),
                ),
              ],
            ),
            if (serviceName.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                staffName.isNotEmpty ? '$serviceName · $staffName' : serviceName,
                style: HeyLaneType.bodyS(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600),
              ),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 16,
              runSpacing: 6,
              children: [
                if (date.isNotEmpty) _detail(Icons.calendar_today, date),
                if (timeSlot.isNotEmpty) _detail(Icons.access_time, timeSlot),
                if (amount != null && amount > 0)
                  _detail(Icons.currency_rupee_rounded, amount.toStringAsFixed(0))
                else if (type == 'hotel')
                  _detail(Icons.people_outline, context.tr('{0} guests', {'0': guests})),
              ],
            ),
            if (canCancel && id.isNotEmpty) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _busy ? null : () => _handleRequest(businessId, businessName, serviceName),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: HeyLaneColors.emeraldDark,
                        side: BorderSide(color: context.heyLane.border),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: Text(context.tr('Request')),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _busy ? null : () => _handleCancel(type, id, businessName),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: HeyLaneColors.sos,
                        side: BorderSide(color: HeyLaneColors.sos.withValues(alpha: 0.45)),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: Text(
                        _busy
                            ? context.tr('Cancelling...')
                            : type == 'hotel'
                                ? context.tr('Cancel Room')
                                : type == 'cafe'
                                    ? context.tr('Cancel Order')
                                    : context.tr('Cancel'),
                      ),
                    ),
                  ),
                ],
              ),
            ],
            if (chatId != null) ...[
              const SizedBox(height: 8),
              Text(
                context.tr('Tap to open chat'),
                style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w600),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _detail(IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: HeyLaneColors.ink3),
        const SizedBox(width: 4),
        Text(text, style: const TextStyle(fontFamily: 'Geist', fontSize: 13, color: HeyLaneColors.ink2)),
      ],
    );
  }
}
