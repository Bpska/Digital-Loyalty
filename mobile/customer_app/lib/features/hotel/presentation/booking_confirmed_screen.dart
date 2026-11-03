import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/cancel_booking_sheet.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class BookingConfirmedScreen extends ConsumerStatefulWidget {
  const BookingConfirmedScreen({super.key, this.bookingId = ''});
  final String bookingId;

  @override
  ConsumerState<BookingConfirmedScreen> createState() =>
      _BookingConfirmedScreenState();
}

final class _BookingConfirmedScreenState
    extends ConsumerState<BookingConfirmedScreen> {
  Future<HotelBooking>? _booking;

  @override
  void initState() {
    super.initState();
    if (widget.bookingId.isNotEmpty) {
      _booking = ref
          .read(hotelRepositoryProvider)
          .getCustomerBooking(widget.bookingId);
    }
  }

  void _reload() {
    setState(() {
      _booking = ref
          .read(hotelRepositoryProvider)
          .getCustomerBooking(widget.bookingId);
    });
  }

  void _cancel() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => CancelBookingSheet(
        bookingId: widget.bookingId,
        onConfirmed: () {
          Navigator.of(context).pop();
          _reload();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Hotel booking')),
      body: widget.bookingId.isEmpty
          ? const Center(child: Text('No booking was selected.'))
          : FutureBuilder<HotelBooking>(
              future: _booking,
              builder: (context, snapshot) {
                if (snapshot.hasError) {
                  return Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text('Booking details could not be loaded.'),
                        const SizedBox(height: 12),
                        FilledButton(
                          onPressed: _reload,
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  );
                }
                if (!snapshot.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                final booking = snapshot.data!;
                final isConfirmed =
                    booking.status == 'CONFIRMED' ||
                    booking.status == 'CHECKED_IN';
                return ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Icon(
                      isConfirmed ? Icons.check_circle : Icons.info_outline,
                      size: 56,
                      color: isConfirmed ? Colors.green : Colors.orange,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      isConfirmed
                          ? 'Booking confirmed'
                          : 'Booking status: ${booking.status}',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    const SizedBox(height: 20),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              booking.propertyName,
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            Text(booking.propertyCity),
                            const SizedBox(height: 12),
                            Text('Reference: ${booking.bookingNumber}'),
                            Text('Guest: ${booking.guestName}'),
                            Text('Check in: ${booking.checkIn}'),
                            Text('Check out: ${booking.checkOut}'),
                            Text(
                              'Total: ?${booking.grandTotal.toStringAsFixed(2)}',
                            ),
                            Text(
                              'Balance due: ?${booking.balanceAmount.toStringAsFixed(2)}',
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(
                          ClipboardData(text: booking.bookingNumber),
                        );
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Booking reference copied'),
                            ),
                          );
                        }
                      },
                      icon: const Icon(Icons.copy),
                      label: const Text('Copy reference'),
                    ),
                    if (booking.status == 'CONFIRMED' ||
                        booking.status == 'PENDING_PAYMENT')
                      TextButton(
                        onPressed: _cancel,
                        child: const Text('Cancel booking'),
                      ),
                    TextButton(
                      onPressed: () => context.go('/home'),
                      child: const Text('Back to home'),
                    ),
                  ],
                );
              },
            ),
    );
  }
}
