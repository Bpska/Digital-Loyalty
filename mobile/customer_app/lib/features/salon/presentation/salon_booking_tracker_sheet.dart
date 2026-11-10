import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class SalonBookingTrackerSheet extends StatefulWidget {
  const SalonBookingTrackerSheet({
    super.key,
    required this.bookingId,
    required this.bookingNumber,
    required this.salonName,
    required this.serviceName,
    required this.stylistName,
    required this.bookingDate,
    required this.bookingTime,
    required this.amount,
    this.customerPhone = '+91 98765 43210',
    this.initialStatus = 'PENDING',
  });

  final String bookingId;
  final String bookingNumber;
  final String salonName;
  final String serviceName;
  final String stylistName;
  final String bookingDate;
  final String bookingTime;
  final double amount;
  final String customerPhone;
  final String initialStatus;

  static void show(
    BuildContext context, {
    required String bookingId,
    required String bookingNumber,
    required String salonName,
    required String serviceName,
    required String stylistName,
    required String bookingDate,
    required String bookingTime,
    required double amount,
    String customerPhone = '+91 98765 43210',
    String initialStatus = 'PENDING',
  }) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => SalonBookingTrackerSheet(
        bookingId: bookingId,
        bookingNumber: bookingNumber,
        salonName: salonName,
        serviceName: serviceName,
        stylistName: stylistName,
        bookingDate: bookingDate,
        bookingTime: bookingTime,
        amount: amount,
        customerPhone: customerPhone,
        initialStatus: initialStatus,
      ),
    );
  }

  @override
  State<SalonBookingTrackerSheet> createState() => _SalonBookingTrackerSheetState();
}

class _SalonBookingTrackerSheetState extends State<SalonBookingTrackerSheet> with SingleTickerProviderStateMixin {
  late String _currentStatus;
  String? _bannerMessage;
  Color _bannerColor = Colors.green;
  Timer? _pollTimer;
  late AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _currentStatus = widget.initialStatus.toUpperCase();

    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);

    _startLiveStatusPolling();
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _pulseController.dispose();
    super.dispose();
  }

  void _startLiveStatusPolling() {
    _pollTimer = Timer.periodic(const Duration(milliseconds: 1500), (_) {
      _checkLiveStatus();
    });
  }

  Future<void> _checkLiveStatus() async {
    final candidateUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    final lookupKeys = <String>[
      if (widget.bookingNumber.isNotEmpty) widget.bookingNumber,
      if (widget.bookingId.isNotEmpty && widget.bookingId != widget.bookingNumber) widget.bookingId,
    ];

    for (final base in candidateUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 2),
          receiveTimeout: const Duration(seconds: 2),
        ));

        // 1. Direct single-booking lookup by bookingNumber or bookingId
        bool matched = false;
        for (final key in lookupKeys) {
          try {
            final directRes = await dio.get('/customer/salon/bookings/$key');
            if (directRes.statusCode == 200 && directRes.data is Map && mounted) {
              final newStatus = (directRes.data['status']?.toString() ?? 'PENDING').toUpperCase();
              if (newStatus != _currentStatus) {
                _onStatusChanged(newStatus);
              }
              matched = true;
              break;
            }
          } catch (_) {}
        }
        if (matched) break;

        // 2. Fallback to list lookup without phone restriction
        final res = await dio.get('/customer/salon/bookings');
        if (res.statusCode == 200 && res.data is List && mounted) {
          final list = res.data as List;
          final match = list.firstWhere(
            (item) =>
                item['id'] == widget.bookingId ||
                item['bookingNumber'] == widget.bookingNumber ||
                (widget.bookingId.isNotEmpty && item['bookingNumber'] == widget.bookingId) ||
                (widget.bookingNumber.isNotEmpty && item['id'] == widget.bookingNumber),
            orElse: () => null,
          );

          if (match != null) {
            final newStatus = (match['status']?.toString() ?? 'PENDING').toUpperCase();
            if (newStatus != _currentStatus) {
              _onStatusChanged(newStatus);
            }
            break;
          }
        }
      } catch (_) {}
    }
  }

  void _onStatusChanged(String newStatus) {
    HapticFeedback.heavyImpact();
    setState(() {
      _currentStatus = newStatus;

      if (newStatus == 'CONFIRMED' || newStatus == 'APPROVED') {
        _bannerMessage = '🎉 Salon Owner APPROVED your appointment! Stylist is ready.';
        _bannerColor = const Color(0xFF10B981);
      } else if (newStatus == 'IN_PROGRESS' || newStatus == 'STARTED') {
        _bannerMessage = '✂️ Your salon service has STARTED! Enjoy your session.';
        _bannerColor = const Color(0xFF6366F1);
      } else if (newStatus == 'COMPLETED') {
        _bannerMessage = '✨ Service COMPLETED & Paid! Thank you for visiting.';
        _bannerColor = const Color(0xFF059669);
      } else if (newStatus == 'CANCELLED') {
        _bannerMessage = '❌ Appointment was cancelled by the salon.';
        _bannerColor = const Color(0xFFEF4444);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Drag handle
          Center(
            child: Container(
              width: 44,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Header
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFE11D48), Color(0xFFBE123C)],
                  ),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Center(
                  child: Text('✂️', style: TextStyle(fontSize: 22)),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.salonName,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Booking #${widget.bookingNumber}',
                      style: const TextStyle(fontSize: 12, color: Color(0xFF64748B), fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
              ),
              _buildStatusPill(_currentStatus),
            ],
          ),

          // Live Alert Banner (when status changes)
          if (_bannerMessage != null) ...[
            const SizedBox(height: 14),
            AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: _bannerColor.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _bannerColor.withValues(alpha: 0.4)),
              ),
              child: Row(
                children: [
                  Icon(Icons.notifications_active_rounded, color: _bannerColor, size: 20),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      _bannerMessage!,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: _bannerColor,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 20),

          // Stepper Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildStepRow(
                  stepNum: 1,
                  title: 'Appointment Booked',
                  subtitle: 'Request received from customer app',
                  isDone: true,
                  isActive: false,
                ),
                _buildStepConnector(isDone: _currentStatus != 'PENDING' && _currentStatus != 'CANCELLED'),
                _buildStepRow(
                  stepNum: 2,
                  title: 'Salon Owner Approval',
                  subtitle: _currentStatus == 'PENDING'
                      ? 'Waiting for owner to approve booking...'
                      : (_currentStatus == 'CANCELLED'
                          ? 'Booking was cancelled by salon'
                          : 'Approved! Stylist ${widget.stylistName} is confirmed'),
                  isDone: _currentStatus == 'CONFIRMED' || _currentStatus == 'IN_PROGRESS' || _currentStatus == 'COMPLETED',
                  isActive: _currentStatus == 'PENDING',
                  isError: _currentStatus == 'CANCELLED',
                ),
                _buildStepConnector(isDone: _currentStatus == 'IN_PROGRESS' || _currentStatus == 'COMPLETED'),
                _buildStepRow(
                  stepNum: 3,
                  title: 'Service in Progress',
                  subtitle: _currentStatus == 'IN_PROGRESS'
                      ? '✂️ Service started! Relax & enjoy your session'
                      : (_currentStatus == 'COMPLETED'
                          ? 'Service delivered successfully'
                          : 'Will start when you arrive at the salon'),
                  isDone: _currentStatus == 'COMPLETED',
                  isActive: _currentStatus == 'IN_PROGRESS',
                ),
                _buildStepConnector(isDone: _currentStatus == 'COMPLETED'),
                _buildStepRow(
                  stepNum: 4,
                  title: 'Service Completed & Paid',
                  subtitle: _currentStatus == 'COMPLETED'
                      ? '✨ ₹${widget.amount.toStringAsFixed(0)} settled. VIP coins credited!'
                      : 'Counter payment after service completion',
                  isDone: _currentStatus == 'COMPLETED',
                  isActive: false,
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // Details summary card
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildSummaryLine('Service', widget.serviceName),
                const SizedBox(height: 6),
                _buildSummaryLine('Stylist', widget.stylistName),
                const SizedBox(height: 6),
                _buildSummaryLine('Schedule', '${widget.bookingDate} at ${widget.bookingTime}'),
                const Divider(height: 16),
                _buildSummaryLine(
                  'Amount',
                  '₹${widget.amount.toStringAsFixed(0)} (Pay at Salon)',
                  isBold: true,
                ),
              ],
            ),
          ),

          const SizedBox(height: 18),

          // Close Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: () => Navigator.of(context).pop(),
              style: ElevatedButton.styleFrom(
                backgroundColor: SuperAppTheme.darkHeaderGreen,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                elevation: 0,
              ),
              child: const Text('Back to App', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusPill(String status) {
    Color bg;
    Color fg;
    String text;

    switch (status) {
      case 'CONFIRMED':
      case 'APPROVED':
        bg = const Color(0xFFECFDF5);
        fg = const Color(0xFF059669);
        text = 'Approved';
        break;
      case 'IN_PROGRESS':
      case 'STARTED':
        bg = const Color(0xFFEEF2FF);
        fg = const Color(0xFF4F46E5);
        text = 'In Service';
        break;
      case 'COMPLETED':
        bg = const Color(0xFFF0FDF4);
        fg = const Color(0xFF16A34A);
        text = 'Completed';
        break;
      case 'CANCELLED':
        bg = const Color(0xFFFEF2F2);
        fg = const Color(0xFFDC2626);
        text = 'Cancelled';
        break;
      case 'PENDING':
      default:
        bg = const Color(0xFFFFFBEB);
        fg = const Color(0xFFD97706);
        text = 'Awaiting Approval';
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: fg.withValues(alpha: 0.3)),
      ),
      child: Text(
        text,
        style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.w800),
      ),
    );
  }

  Widget _buildStepRow({
    required int stepNum,
    required String title,
    required String subtitle,
    required bool isDone,
    required bool isActive,
    bool isError = false,
  }) {
    Widget iconWidget;
    if (isDone) {
      iconWidget = Container(
        width: 26,
        height: 26,
        decoration: const BoxDecoration(
          color: Color(0xFF10B981),
          shape: BoxShape.circle,
        ),
        child: const Icon(Icons.check, color: Colors.white, size: 16),
      );
    } else if (isError) {
      iconWidget = Container(
        width: 26,
        height: 26,
        decoration: const BoxDecoration(
          color: Color(0xFFEF4444),
          shape: BoxShape.circle,
        ),
        child: const Icon(Icons.close, color: Colors.white, size: 16),
      );
    } else if (isActive) {
      iconWidget = FadeTransition(
        opacity: _pulseController,
        child: Container(
          width: 26,
          height: 26,
          decoration: BoxDecoration(
            color: const Color(0xFF3B82F6),
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF3B82F6).withValues(alpha: 0.4),
                blurRadius: 8,
                spreadRadius: 2,
              ),
            ],
          ),
          child: const Center(
            child: SizedBox(
              width: 12,
              height: 12,
              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
            ),
          ),
        ),
      );
    } else {
      iconWidget = Container(
        width: 26,
        height: 26,
        decoration: BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
          border: Border.all(color: const Color(0xFFCBD5E1), width: 2),
        ),
        child: Center(
          child: Text(
            '$stepNum',
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF94A3B8)),
          ),
        ),
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        iconWidget,
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: isDone || isActive ? const Color(0xFF0F172A) : const Color(0xFF94A3B8),
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 11,
                  color: isActive ? const Color(0xFF2563EB) : const Color(0xFF64748B),
                  fontWeight: isActive ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildStepConnector({required bool isDone}) {
    return Container(
      margin: const EdgeInsets.only(left: 12),
      width: 2,
      height: 18,
      color: isDone ? const Color(0xFF10B981) : const Color(0xFFE2E8F0),
    );
  }

  Widget _buildSummaryLine(String label, String value, {bool isBold = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
        Text(
          value,
          style: TextStyle(
            fontSize: 12,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
            color: isBold ? const Color(0xFF0F172A) : const Color(0xFF334155),
          ),
        ),
      ],
    );
  }
}

