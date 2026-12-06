import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

class MyBookingsScreen extends StatelessWidget {
  const MyBookingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: context.heyLane.background,
        appBar: AppBar(
          backgroundColor: context.heyLane.background,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          leading: IconButton(
            icon: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: context.heyLane.text),
            onPressed: () => Navigator.of(context).maybePop(),
          ),
          title: Text(context.tr('My Bookings'), style: HeyLaneType.title2(color: context.heyLane.text)),
          bottom: TabBar(
            indicatorColor: HeyLaneColors.emerald,
            indicatorWeight: 2.5,
            labelColor: context.heyLane.text,
            unselectedLabelColor: context.heyLane.muted,
            labelStyle: const TextStyle(fontFamily: 'Geist', fontSize: 14, fontWeight: FontWeight.w600),
            unselectedLabelStyle: const TextStyle(fontFamily: 'Geist', fontSize: 14, fontWeight: FontWeight.w500),
            tabs:  [
              Tab(text: context.tr('Upcoming')),
              Tab(text: context.tr('Past')),
              Tab(text: context.tr('Cancelled')),
            ],
          ),
        ),
        body: const TabBarView(
          children: [
            _BookingList(statuses: ['pending', 'confirmed']),
            _BookingList(statuses: ['completed']),
            _BookingList(statuses: ['cancelled']),
          ],
        ),
      ),
    );
  }
}

class _BookingList extends ConsumerWidget {
  final List<String> statuses;

  const _BookingList({required this.statuses});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bookingsAsync = ref.watch(bookingsStreamProvider(statuses));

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
                ref.invalidate(salonBookingsProvider);
              },
              child: Text(context.tr('Retry')),
            ),
          ],
        ),
      ),
      data: (snapshot) {
        final docs = snapshot;
        if (docs.isEmpty) return _buildEmpty();
        return ListView.builder(
          padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
          itemCount: docs.length,
          itemBuilder: (context, index) => _BookingCard(doc: docs[index]),
        );
      },
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 64, height: 64,
            decoration: const BoxDecoration(color: HeyLaneColors.paper2, shape: BoxShape.circle),
            child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 28, color: HeyLaneColors.ink3)),
          ),
          const SizedBox(height: 16),
          Text('No bookings', style: HeyLaneType.title3()),
        ],
      ),
    );
  }

  Widget _buildSkeletons() {
    return Padding(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      child: Column(
        children: List.generate(3, (_) => Container(
          margin: const EdgeInsets.only(bottom: 16), height: 100,
          decoration: BoxDecoration(color: HeyLaneColors.white, borderRadius: BorderRadius.circular(20)),
        )),
      ),
    );
  }
}

class _BookingCard extends StatelessWidget {
  final Map<String, dynamic> doc;

  const _BookingCard({required this.doc});

  @override
  Widget build(BuildContext context) {
    final data = doc;
    final businessName = data['businessName'] as String? ?? context.tr('Unknown');
    final status = data['status'] as String? ?? 'pending';
    final date = data['date'] as String? ?? '';
    final timeSlot = data['timeSlot'] as String? ?? '';
    final guests = (data['guestCount'] as num? ?? data['guests'] as num?)?.toInt() ?? 1;
    final serviceName = (data['serviceName'] ?? '').toString().trim();
    final staffName = (data['staffName'] ?? '').toString().trim();
    final amount = (data['amount'] as num?)?.toDouble();
    final isSalonBooking = (data['type'] ?? '').toString() == 'salon' || serviceName.isNotEmpty;
    final chatId = data['chatId'] as String?;

    final (chipBg, chipFg, chipLabel) = switch (status) {
      'confirmed' => (context.heyLane.selection, HeyLaneColors.emeraldDark, context.tr('Confirmed')),
      'pending' => (const Color(0xFFFFF3D6), HeyLaneColors.gold, context.tr('Pending')),
      'completed' => (context.heyLane.surfaceMuted, context.heyLane.muted, context.tr('Completed')),
      'cancelled' => (const Color(0xFFFFE5E5), HeyLaneColors.sos, context.tr('Cancelled')),
      _ => (context.heyLane.surfaceMuted, context.heyLane.muted, status),
    };

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: chatId != null
          ? () => Navigator.of(context, rootNavigator: true).push(CupertinoPageRoute<void>(builder: (_) => ChatThreadScreen(chatId: chatId, placeName: businessName)))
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
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(businessName, style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 16), maxLines: 1, overflow: TextOverflow.ellipsis),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(color: chipBg, borderRadius: BorderRadius.circular(8)),
                  child: Text(chipLabel, style: TextStyle(fontFamily: 'Geist', fontSize: 12, fontWeight: FontWeight.w700, color: chipFg)),
                ),
              ],
            ),
            if (serviceName.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                staffName.isNotEmpty ? '$serviceName · $staffName' : serviceName,
                style: HeyLaneType.bodyS(color: context.heyLane.text)
                    .copyWith(fontWeight: FontWeight.w600),
              ),
            ],
            const SizedBox(height: 10),
            Row(
              children: [
                _detail(Icons.calendar_today, date),
                const SizedBox(width: 20),
                _detail(Icons.access_time, timeSlot),
                const SizedBox(width: 20),
                if (isSalonBooking && amount != null && amount > 0)
                  _detail(Icons.currency_rupee_rounded, amount.toStringAsFixed(0))
                else
                  _detail(Icons.people_outline, context.tr("{0} guests", {'0': guests})),
              ],
            ),
            if (chatId != null) ...[
              const SizedBox(height: 12),
              Text(context.tr('Tap to open chat'), style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w600)),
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
