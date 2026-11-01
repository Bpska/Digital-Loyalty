import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class ReviewBookScreen extends ConsumerStatefulWidget {
  const ReviewBookScreen({super.key, this.roomId = ''});
  final String roomId;

  @override
  ConsumerState<ReviewBookScreen> createState() => _ReviewBookScreenState();
}

final class _ReviewBookScreenState extends ConsumerState<ReviewBookScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  late DateTime _checkIn;
  late DateTime _checkOut;
  HotelQuote? _quote;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _checkIn = DateTime.now().add(const Duration(days: 1));
    _checkOut = _checkIn.add(const Duration(days: 2));
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    super.dispose();
  }

  String _date(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

  Future<void> _pickDate(bool checkIn) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: checkIn ? _checkIn : _checkOut,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 400)),
    );
    if (picked == null) return;
    setState(() {
      if (checkIn) {
        _checkIn = picked;
        if (!_checkOut.isAfter(_checkIn)) {
          _checkOut = _checkIn.add(const Duration(days: 1));
        }
      } else {
        _checkOut = picked;
      }
      _quote = null;
    });
  }

  Future<void> _requestQuote() async {
    final selection = widget.roomId.split('_');
    if (selection.length != 3 || selection.any((part) => part.isEmpty)) {
      setState(() => _error = 'Select a hotel room and rate plan first.');
      return;
    }
    if (!_checkOut.isAfter(_checkIn)) {
      setState(() => _error = 'Check-out must be after check-in.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final quote = await ref
          .read(hotelRepositoryProvider)
          .getQuote(
            propertyId: selection[0],
            checkIn: _date(_checkIn),
            checkOut: _date(_checkOut),
            rooms: [
              QuoteRoomItem(
                roomTypeId: selection[1],
                ratePlanId: selection[2],
                adults: 2,
                childAges: const [],
              ),
            ],
          );
      if (mounted) setState(() => _quote = quote);
    } catch (error) {
      if (mounted) setState(() => _error = 'Quote could not be loaded: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _confirm() async {
    final quote = _quote;
    if (quote == null) return;
    final name = _name.text.trim();
    final phone = _phone.text.replaceAll(' ', '').trim();
    if (name.length < 2 || !RegExp(r'^\+91[6-9]\d{9}$').hasMatch(phone)) {
      setState(
        () => _error = 'Enter a guest name and a valid +91 phone number.',
      );
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final repo = ref.read(hotelRepositoryProvider);
      final hold = await repo.createHold(
        quoteId: quote.quoteId,
        signature: quote.signature,
      );
      final booking = await repo.confirmBooking(
        holdId: hold.holdId,
        guestName: name,
        guestPhone: phone,
        guestEmail: _email.text.trim().isEmpty ? null : _email.text.trim(),
      );
      if (mounted) context.push('/hotel/confirmed/${booking.id}');
    } catch (error) {
      if (mounted) {
        setState(() => _error = 'Booking could not be confirmed: $error');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Review hotel booking')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Choose stay dates',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            onPressed: _busy ? null : () => _pickDate(true),
            child: Text('Check in: ${_date(_checkIn)}'),
          ),
          OutlinedButton(
            onPressed: _busy ? null : () => _pickDate(false),
            child: Text('Check out: ${_date(_checkOut)}'),
          ),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _busy ? null : _requestQuote,
            child: Text(_busy ? 'Please wait...' : 'Get current price'),
          ),
          if (_quote != null) ...[
            const SizedBox(height: 20),
            Text(
              _quote!.propertyName ?? 'Hotel',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            Text('Total: ?${_quote!.grandTotal.toStringAsFixed(2)}'),
            Text('Due now: ?${_quote!.advanceAmount.toStringAsFixed(2)}'),
            const SizedBox(height: 16),
            TextField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'Guest full name'),
            ),
            TextField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'Phone (+91...)'),
            ),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Email (optional)'),
            ),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _busy ? null : _confirm,
              child: const Text('Confirm booking'),
            ),
          ],
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
        ],
      ),
    );
  }
}
