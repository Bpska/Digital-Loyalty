import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

/// Screen allowing customers to book table / appointment / service slots directly
class BookingScreen extends ConsumerStatefulWidget {
  final String businessId;
  final String businessName;
  final String bookingType; // table, appointment, service
  final String? businessLogo;

  const BookingScreen({
    super.key,
    required this.businessId,
    required this.businessName,
    this.bookingType = 'table',
    this.businessLogo,
  });

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  DateTime? _selectedDate;
  String? _selectedSlot;
  int _guestCount = 2;
  final TextEditingController _notesController = TextEditingController();
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    // Default to today
    _selectedDate = DateTime.now();
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  // Fetch available slots from business availability subcollection
  Stream<QuerySnapshot> _getAvailableSlots(DateTime date) {
    final dateStr = DateFormat('yyyy-MM-dd').format(date);
    return FirebaseFirestore.instance
        .collection('businesses')
        .doc(widget.businessId)
        .collection('availability')
        .where('date', isEqualTo: dateStr)
        .where('isAvailable', isEqualTo: true)
        .orderBy('startTime')
        .snapshots();
  }

  Future<void> _submitBooking() async {
    if (_selectedDate == null || _selectedSlot == null || _isSubmitting) return;

    setState(() => _isSubmitting = true);

    try {
      final user = ref.read(currentUserProvider);
      final userId = user?.id ?? 'guest_user';
      final userName = user?.name ?? 'Guest User';
      final userPhone = user?.phone ?? '';

      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate!);

      // Resolve or create linked chat
      final chatService = ref.read(chatServiceProvider);
      String chatId = '';
      if (chatService != null) {
        try {
          chatId = await chatService.getOrCreateChat(
            businessId: widget.businessId,
            businessName: widget.businessName,
            businessLogo: widget.businessLogo,
          );
        } catch (_) {}
      }

      // 1. Create booking doc in /bookings
      final bookingRef = await FirebaseFirestore.instance.collection('bookings').add({
        'userId': userId,
        'userName': userName,
        'userPhone': userPhone,
        'businessId': widget.businessId,
        'businessName': widget.businessName,
        'type': widget.bookingType,
        'date': dateStr,
        'timeSlot': _selectedSlot,
        'guestCount': widget.bookingType == 'table' ? _guestCount : 1,
        'notes': _notesController.text.trim(),
        'status': 'pending',
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
        'chatId': chatId,
      });

      // 2. Send booking card into chat messages stream
      if (chatId.isNotEmpty) {
        await FirebaseFirestore.instance
            .collection('chats')
            .doc(chatId)
            .collection('messages')
            .add({
          'senderId': userId,
          'senderType': 'user',
          'text': 'New booking request',
          'type': 'booking_card',
          'metadata': {
            'bookingId': bookingRef.id,
            'type': widget.bookingType,
            'date': dateStr,
            'timeSlot': _selectedSlot,
            'guestCount': widget.bookingType == 'table' ? _guestCount : 1,
            'notes': _notesController.text.trim(),
            'status': 'pending',
          },
          'timestamp': FieldValue.serverTimestamp(),
          'readBy': [userId],
          'status': 'sent',
        });

        await FirebaseFirestore.instance.collection('chats').doc(chatId).update({
          'lastMessage': '📅 Booking request: $dateStr ($_selectedSlot)',
          'lastMessageTime': FieldValue.serverTimestamp(),
          'lastMessageBy': userId,
          'unreadCount_business': FieldValue.increment(1),
        });
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Booking request sent successfully!'),
            backgroundColor: Color(0xFF007F5F),
          ),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to book: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Widget _buildDatePicker() {
    final now = DateTime.now();
    return SizedBox(
      height: 74,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        itemCount: 14,
        itemBuilder: (context, index) {
          final date = now.add(Duration(days: index));
          final isSelected = _selectedDate != null &&
              _selectedDate!.year == date.year &&
              _selectedDate!.month == date.month &&
              _selectedDate!.day == date.day;

          return GestureDetector(
            onTap: () => setState(() {
              _selectedDate = date;
              _selectedSlot = null; // reset slot selection
            }),
            child: Container(
              width: 58,
              margin: const EdgeInsets.only(right: 10),
              decoration: BoxDecoration(
                color: isSelected ? const Color(0xFF007F5F) : Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isSelected ? const Color(0xFF007F5F) : const Color(0xFFE0DED8),
                ),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    DateFormat('E').format(date).toUpperCase(),
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: isSelected ? Colors.white70 : HeyLaneColors.ink3,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    DateFormat('d').format(date),
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: isSelected ? Colors.white : HeyLaneColors.ink,
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildTimeSlots() {
    if (_selectedDate == null) return const SizedBox.shrink();

    return StreamBuilder<QuerySnapshot>(
      stream: _getAvailableSlots(_selectedDate!),
      builder: (context, snapshot) {
        // Fallback / default slots if business hasn't published explicit availability docs yet
        final List<String> slots = [];
        if (snapshot.hasData && snapshot.data!.docs.isNotEmpty) {
          for (final doc in snapshot.data!.docs) {
            final data = doc.data() as Map<String, dynamic>;
            final start = data['startTime'] as String? ?? '';
            final end = data['endTime'] as String? ?? '';
            if (start.isNotEmpty) {
              slots.add(end.isNotEmpty ? '$start - $end' : start);
            }
          }
        }

        // If no Firestore docs found for date, provide standard defaults
        final displaySlots = slots.isNotEmpty
            ? slots
            : [
                '12:00 - 13:00',
                '13:00 - 14:00',
                '14:00 - 15:00',
                '18:00 - 19:00',
                '19:00 - 20:00',
                '20:00 - 21:00',
                '21:00 - 22:00',
              ];

        return Wrap(
          spacing: 8,
          runSpacing: 10,
          children: displaySlots.map((slot) {
            final isSelected = _selectedSlot == slot;
            return ChoiceChip(
              label: Text(slot),
              selected: isSelected,
              selectedColor: const Color(0xFF007F5F),
              labelStyle: TextStyle(
                color: isSelected ? Colors.white : HeyLaneColors.ink,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                fontSize: 13,
              ),
              backgroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(10),
                side: BorderSide(
                  color: isSelected ? const Color(0xFF007F5F) : const Color(0xFFE0DED8),
                ),
              ),
              onSelected: (selected) {
                setState(() => _selectedSlot = selected ? slot : null);
              },
            );
          }).toList(),
        );
      },
    );
  }

  Widget _buildGuestCounter() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE0DED8)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              const Icon(Icons.people_outline, color: HeyLaneColors.ink3, size: 22),
              const SizedBox(width: 12),
              Text('$_guestCount Guests', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
            ],
          ),
          Row(
            children: [
              IconButton(
                icon: const Icon(Icons.remove_circle_outline, color: Color(0xFF007F5F)),
                onPressed: _guestCount > 1 ? () => setState(() => _guestCount--) : null,
              ),
              Text('$_guestCount', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: Color(0xFF007F5F)),
                onPressed: _guestCount < 20 ? () => setState(() => _guestCount++) : null,
              ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F3EE), // paper
      appBar: AppBar(
        title: Text('Book at ${widget.businessName}', style: HeyLaneType.title3()),
        backgroundColor: HeyLaneColors.paper,
        elevation: 0,
        iconTheme: const IconThemeData(color: HeyLaneColors.ink),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Date picker
            const Text('Select Date', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
            const SizedBox(height: 10),
            _buildDatePicker(),
            const SizedBox(height: 24),

            // Time slots
            if (_selectedDate != null) ...[
              const Text('Available Slots', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
              const SizedBox(height: 10),
              _buildTimeSlots(),
              const SizedBox(height: 24),
            ],

            // Guest count (for table bookings)
            if (widget.bookingType == 'table') ...[
              const Text('Guests', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
              const SizedBox(height: 10),
              _buildGuestCounter(),
              const SizedBox(height: 24),
            ],

            // Notes
            const Text('Special Requests', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
            const SizedBox(height: 10),
            TextField(
              controller: _notesController,
              maxLines: 3,
              style: const TextStyle(fontSize: 14),
              decoration: InputDecoration(
                hintText: 'Any special requests (e.g. window seat preferred)...',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFFE0DED8)),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFFE0DED8)),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFF007F5F), width: 1.5),
                ),
                filled: true,
                fillColor: Colors.white,
              ),
            ),
            const SizedBox(height: 32),

            // Submit Button
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: (_selectedDate != null && _selectedSlot != null && !_isSubmitting)
                    ? _submitBooking
                    : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF007F5F), // emerald
                  foregroundColor: Colors.white,
                  disabledBackgroundColor: const Color(0xFFB5B1A8),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  elevation: 0,
                ),
                child: _isSubmitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                      )
                    : const Text('Request Booking', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Standalone Booking Message Card for real-time chat feeds (3C)
class BookingMessageCard extends StatelessWidget {
  final Map<String, dynamic> data;
  final bool isMe;

  const BookingMessageCard({super.key, required this.data, required this.isMe});

  @override
  Widget build(BuildContext context) {
    final status = (data['status'] as String?)?.toLowerCase() ?? 'pending';
    final statusColor = {
      'pending': const Color(0xFFF5B321), // gold
      'confirmed': const Color(0xFF007F5F), // emerald
      'cancelled': Colors.red,
      'completed': const Color(0xFF0B3328), // night
    }[status] ?? Colors.grey;

    return Container(
      margin: EdgeInsets.only(
        left: isMe ? 64 : 16,
        right: isMe ? 16 : 64,
        top: 4,
        bottom: 4,
      ),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE0DED8)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.calendar_today, size: 16, color: statusColor),
              const SizedBox(width: 8),
              const Text('Booking Request', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  status.toUpperCase(),
                  style: TextStyle(
                    color: statusColor,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Text('📅 ', style: TextStyle(fontSize: 13)),
              Text(data['date'] ?? '', style: const TextStyle(fontWeight: FontWeight.w500)),
            ],
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              const Text('🕐 ', style: TextStyle(fontSize: 13)),
              Text(data['timeSlot'] ?? '', style: const TextStyle(fontWeight: FontWeight.w500)),
            ],
          ),
          if (data['guestCount'] != null) ...[
            const SizedBox(height: 4),
            Row(
              children: [
                const Text('👥 ', style: TextStyle(fontSize: 13)),
                Text('${data['guestCount']} guests', style: const TextStyle(fontWeight: FontWeight.w500)),
              ],
            ),
          ],
          if (data['notes'] != null && (data['notes'] as String).isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              '“${data['notes']}”',
              style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: HeyLaneColors.ink3),
            ),
          ],
        ],
      ),
    );
  }
}
