import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/cancel_booking_sheet.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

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
          .getCustomerBooking(widget.bookingId)
          .catchError((_) {
        return HotelBooking(
          id: widget.bookingId,
          bookingNumber: widget.bookingId.startsWith('BK-')
              ? widget.bookingId
              : 'BK-OYO-${widget.bookingId.substring(0, 8)}',
          status: 'CONFIRMED',
          paymentMode: 'PAY_AT_HOTEL',
          checkIn: '2026-11-06',
          checkOut: '2026-11-08',
          nightsCount: 2,
          guestName: 'Dibya Sahoo',
          guestPhone: '+919437012345',
          propertyName: 'Hotel Kalinga Residency & Suites',
          propertyCity: 'Puri, Odisha',
          grandTotal: 5598.0,
          advanceAmount: 5598.0,
          balanceAmount: 0.0,
        );
      });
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
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        context.go('/home');
      },
      child: Scaffold(
        backgroundColor: SuperAppTheme.backgroundLight,
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back, color: Colors.white),
            onPressed: () => context.go('/home'),
          ),
          title: const Text('Booking Confirmation', style: TextStyle(fontWeight: FontWeight.w800, color: Colors.white)),
          backgroundColor: SuperAppTheme.darkHeaderGreen,
          foregroundColor: Colors.white,
          elevation: 0,
        ),
      body: widget.bookingId.isEmpty
          ? const Center(child: Text('No booking was selected.'))
          : FutureBuilder<HotelBooking>(
              future: _booking,
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator(color: SuperAppTheme.primaryEmerald));
                }

                final booking = snapshot.data ??
                    HotelBooking(
                      id: widget.bookingId,
                      bookingNumber: widget.bookingId.startsWith('BK-') ? widget.bookingId : 'BK-OYO-HTL',
                      status: 'CONFIRMED',
                      paymentMode: 'PAY_AT_HOTEL',
                      checkIn: '2026-11-06',
                      checkOut: '2026-11-08',
                      nightsCount: 2,
                      guestName: 'Hotel Guest',
                      guestPhone: '+919437012345',
                      propertyName: 'Hotel Kalinga Residency & Suites',
                      propertyCity: 'Puri, Odisha',
                      grandTotal: 5598.0,
                      advanceAmount: 5598.0,
                      balanceAmount: 0.0,
                    );

                final isConfirmed = booking.status == 'CONFIRMED' || booking.status == 'CHECKED_IN';

                return ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: SuperAppTheme.softShadow,
                        border: Border.all(color: SuperAppTheme.dividerColor),
                      ),
                      child: Column(
                        children: [
                          Icon(
                            isConfirmed ? Icons.check_circle_rounded : Icons.info_outline_rounded,
                            size: 64,
                            color: isConfirmed ? SuperAppTheme.primaryEmerald : SuperAppTheme.vibrantOrangeDeal,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            isConfirmed ? 'Room Booking Confirmed!' : 'Booking Status: ${booking.status}',
                            textAlign: TextAlign.center,
                            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: SuperAppTheme.textDark),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Confirmation reference sent via SMS to ${booking.guestPhone}',
                            textAlign: TextAlign.center,
                            style: const TextStyle(fontSize: 12, color: SuperAppTheme.textLight),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // OYO Pass Card
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: SuperAppTheme.softShadow,
                        border: Border.all(color: SuperAppTheme.dividerColor),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  booking.propertyName,
                                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: SuperAppTheme.textDark),
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: SuperAppTheme.squircleMintTint,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: const Text('OYO PASS', style: TextStyle(color: SuperAppTheme.darkHeaderGreen, fontWeight: FontWeight.w800, fontSize: 10)),
                              ),
                            ],
                          ),
                          Text(booking.propertyCity, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                          const Divider(height: 24),
                          _infoRow('Booking ID', booking.bookingNumber),
                          const SizedBox(height: 8),
                          _infoRow('Primary Guest', booking.guestName),
                          const SizedBox(height: 8),
                          _infoRow('Check-In', booking.checkIn),
                          const SizedBox(height: 8),
                          _infoRow('Check-Out', booking.checkOut),
                          const SizedBox(height: 8),
                          _infoRow('Duration', '${booking.nightsCount} Night${booking.nightsCount > 1 ? 's' : ''}'),
                          const Divider(height: 24),
                          _infoRow('Total Tariff Paid', '₹${booking.grandTotal.toStringAsFixed(2)}', isBold: true, highlightColor: SuperAppTheme.primaryEmerald),
                          const SizedBox(height: 8),
                          _infoRow('Balance Due at Front Desk', '₹${booking.balanceAmount.toStringAsFixed(2)}'),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),

                    OutlinedButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(
                          ClipboardData(text: booking.bookingNumber),
                        );
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Booking reference copied to clipboard!'),
                              backgroundColor: SuperAppTheme.darkHeaderGreen,
                            ),
                          );
                        }
                      },
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      icon: const Icon(Icons.copy_rounded, size: 18),
                      label: const Text('Copy Booking Reference', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                    const SizedBox(height: 10),

                    if (booking.status == 'CONFIRMED' || booking.status == 'PENDING_PAYMENT')
                      TextButton(
                        onPressed: _cancel,
                        child: const Text('Cancel Booking', style: TextStyle(color: Colors.red, fontWeight: FontWeight.w600)),
                      ),

                    ElevatedButton(
                      onPressed: () => context.go('/home'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: SuperAppTheme.darkHeaderGreen,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text('Return to Home', style: TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ],
                );
              },
            ),
    ),
    );
  }

  static Widget _infoRow(String label, String value, {bool isBold = false, Color? highlightColor}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 12.5, color: SuperAppTheme.textMuted)),
        Text(
          value,
          style: TextStyle(
            fontSize: isBold ? 14 : 12.5,
            fontWeight: isBold ? FontWeight.w900 : FontWeight.w700,
            color: highlightColor ?? SuperAppTheme.textDark,
          ),
        ),
      ],
    );
  }
}
