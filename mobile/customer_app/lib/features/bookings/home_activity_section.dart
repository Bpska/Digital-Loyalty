import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';

class HomeActivitySection extends ConsumerWidget {
  const HomeActivitySection({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(activityAccountProvider);
    if (account == null) return const SizedBox.shrink();
    final bookings =
        ref.watch(customerBookingsProvider(account)).value ?? const [];
    final offers = ref.watch(customerOffersProvider(account)).value ?? const [];
    final upcoming = bookings
        .where((booking) => booking.section == 'upcoming')
        .take(3);

    void openBookings() => Navigator.of(
      context,
      rootNavigator: true,
    ).push(MaterialPageRoute<void>(builder: (_) => const MyBookingsScreen()));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (bookings.isNotEmpty) ...[
          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _SectionHeading(
            title: 'Upcoming',
            action: 'All bookings',
            onPressed: openBookings,
          ),
          if (upcoming.isEmpty)
            const Text('No upcoming bookings.')
          else
            for (final booking in upcoming) ...[
              CustomerBookingCard(item: booking, onTap: openBookings),
              const SizedBox(height: HeyLaneSpacing.s2),
            ],
        ],
        if (offers.isNotEmpty) ...[
          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _SectionHeading(
            title: 'Offers',
            action: 'All offers',
            onPressed: () => Navigator.of(context, rootNavigator: true).push(
              MaterialPageRoute<void>(builder: (_) => const _OffersScreen()),
            ),
          ),
          for (final offer in offers.take(3)) ...[
            _OfferCard(offer: offer),
            const SizedBox(height: HeyLaneSpacing.s2),
          ],
        ],
      ],
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({
    required this.title,
    required this.action,
    required this.onPressed,
  });

  final String title, action;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Text(
          title,
          style: HeyLaneType.title3(
            color: Theme.of(context).colorScheme.onSurface,
          ),
        ),
      ),
      HeyLaneButton.text(label: action, onPressed: onPressed),
    ],
  );
}

class _OffersScreen extends ConsumerWidget {
  const _OffersScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final account = ref.watch(activityAccountProvider);
    final offers = account == null
        ? const AsyncData<List<CustomerOffer>>([])
        : ref.watch(customerOffersProvider(account));
    return Scaffold(
      appBar: AppBar(title: const Text('Offers')),
      body: offers.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, _) => Center(
          child: TextButton(
            onPressed: account == null
                ? null
                : () => ref.invalidate(customerOffersProvider(account)),
            child: const Text('Could not load offers. Retry'),
          ),
        ),
        data: (items) => items.isEmpty
            ? const Center(child: Text('No active offers.'))
            : ListView.separated(
                padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
                itemCount: items.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: HeyLaneSpacing.s3),
                itemBuilder: (_, index) =>
                    _OfferCard(offer: items[index], showActions: true),
              ),
      ),
    );
  }
}

class _OfferCard extends ConsumerStatefulWidget {
  const _OfferCard({required this.offer, this.showActions = false});

  final CustomerOffer offer;
  final bool showActions;

  @override
  ConsumerState<_OfferCard> createState() => _OfferCardState();
}

class _OfferCardState extends ConsumerState<_OfferCard> {
  bool _claiming = false;

  Future<void> _claim() async {
    final account = ref.read(activityAccountProvider);
    if (account == null || _claiming) return;
    setState(() => _claiming = true);
    try {
      await ref
          .read(diningApiProvider)
          .dio
          .post<void>(
            '/customer/coupons/${Uri.encodeComponent(widget.offer.id)}/claim',
          );
      if (mounted) ref.invalidate(customerOffersProvider(account));
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not claim this offer. Try again.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _claiming = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final offer = widget.offer;
    final colors = Theme.of(context).colorScheme;
    final expiry = offer.validTo;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(HeyLaneSpacing.s4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              offer.title,
              style: HeyLaneType.title3(color: colors.onSurface),
            ),
            Text(
              offer.businessName,
              style: HeyLaneType.label(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: HeyLaneSpacing.s1),
            Text(
              offer.description,
              style: HeyLaneType.bodyS(color: colors.onSurfaceVariant),
            ),
            if (expiry != null || offer.claimed)
              Text(
                [
                  if (offer.claimed) 'Claimed',
                  if (expiry != null)
                    'Valid until ${DateFormat.yMMMd().format(expiry.toLocal())}',
                ].join(' · '),
                style: HeyLaneType.caption(color: colors.onSurfaceVariant),
              ),
            if (widget.showActions && offer.type == 'hotel')
              TextButton(
                onPressed: () =>
                    Navigator.of(context, rootNavigator: true).push(
                      MaterialPageRoute<void>(
                        builder: (_) => PlacePageScreen(
                          businessId: offer.businessId,
                          businessType: 'HOTEL',
                          placeName: offer.businessName,
                        ),
                      ),
                    ),
                child: const Text('View hotel'),
              ),
            if (widget.showActions && offer.type == 'coupon')
              if (offer.claimed && offer.code != null)
                SelectableText(
                  offer.code!,
                  style: HeyLaneType.label(color: colors.primary),
                )
              else if (!offer.claimed)
                TextButton(
                  onPressed: _claiming ? null : _claim,
                  child: Text(_claiming ? 'Claiming…' : 'Claim offer'),
                ),
          ],
        ),
      ),
    );
  }
}
