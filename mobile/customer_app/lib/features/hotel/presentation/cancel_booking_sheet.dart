import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class CancelBookingSheet extends ConsumerStatefulWidget {
  const CancelBookingSheet({
    super.key,
    required this.bookingId,
    this.onConfirmed,
  });

  final String bookingId;
  final VoidCallback? onConfirmed;

  static Future<void> show(
    BuildContext context, {
    required String bookingId,
    VoidCallback? onConfirmed,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) =>
          CancelBookingSheet(bookingId: bookingId, onConfirmed: onConfirmed),
    );
  }

  @override
  ConsumerState<CancelBookingSheet> createState() => _CancelBookingSheetState();
}

final class _CancelBookingSheetState extends ConsumerState<CancelBookingSheet> {
  final _reason = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  Future<void> _cancel() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref
          .read(hotelRepositoryProvider)
          .cancelBooking(
            bookingId: widget.bookingId,
            reason: _reason.text.trim().isEmpty ? null : _reason.text.trim(),
          );
      if (!mounted) return;
      if (widget.onConfirmed != null) {
        widget.onConfirmed!();
      } else {
        Navigator.of(context).pop();
      }
    } catch (error) {
      if (mounted) setState(() => _error = 'Cancellation failed: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        20,
        20,
        MediaQuery.of(context).viewInsets.bottom + 20,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Cancel booking', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          Text('Reference: ${widget.bookingId}'),
          const SizedBox(height: 8),
          const Text(
            'Any cancellation charge or refund is determined by the hotel policy.',
          ),
          TextField(
            controller: _reason,
            decoration: const InputDecoration(labelText: 'Reason (optional)'),
          ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          const SizedBox(height: 16),
          Row(
            children: [
              TextButton(
                onPressed: _busy ? null : () => Navigator.of(context).pop(),
                child: const Text('Keep booking'),
              ),
              const Spacer(),
              FilledButton(
                onPressed: _busy ? null : _cancel,
                child: Text(_busy ? 'Cancelling...' : 'Confirm cancellation'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
