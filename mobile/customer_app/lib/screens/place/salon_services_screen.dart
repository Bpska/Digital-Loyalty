import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

/// Full list of salon services grouped by category with search and appointment booking.
class SalonServicesScreen extends StatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final List<Map<String, dynamic>> initialServices;

  const SalonServicesScreen({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    this.initialServices = const [],
  });

  @override
  State<SalonServicesScreen> createState() => _SalonServicesScreenState();
}

class _SalonServicesScreenState extends State<SalonServicesScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  late List<Map<String, dynamic>> _services;
  bool _loading = false;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _services = List<Map<String, dynamic>>.from(widget.initialServices);
    if (_services.isEmpty) {
      _loadServices();
    }
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadServices() async {
    if (widget.businessId.isEmpty) return;
    setState(() => _loading = true);
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/salon/services',
        queryParameters: {'businessId': widget.businessId},
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['services'] is List ? raw['services'] as List : const []);
      if (mounted) {
        setState(() {
          _services = list
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .where((s) => (s['status'] ?? 'AVAILABLE').toString().toUpperCase() != 'INACTIVE')
              .toList();
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _query.isEmpty
        ? _services
        : _services.where((s) {
            final text = '${s['name'] ?? ''} ${s['category'] ?? ''} ${s['description'] ?? ''}'
                .toLowerCase();
            return text.contains(_query);
          }).toList();

    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final srv in filtered) {
      final cat = (srv['category'] ?? '').toString().trim();
      final key = cat.isNotEmpty ? cat : context.tr('Services');
      grouped.putIfAbsent(key, () => []).add(srv);
    }

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              context.tr('All Services'),
              style: HeyLaneType.title2(color: context.heyLane.text),
            ),
            Text(
              widget.businessName,
              style: HeyLaneType.caption(color: context.heyLane.muted),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              8,
              HeyLaneSpacing.screenMargin,
              12,
            ),
            child: TextField(
              controller: _searchCtrl,
              onChanged: (v) => setState(() => _query = v.trim().toLowerCase()),
              decoration: InputDecoration(
                hintText: context.tr('Search haircut, facial, spa...'),
                prefixIcon: Icon(Icons.search_rounded, color: context.heyLane.muted),
                suffixIcon: _query.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () {
                          _searchCtrl.clear();
                          setState(() => _query = '');
                        },
                      )
                    : null,
                filled: true,
                fillColor: context.heyLane.surface,
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                border: OutlineInputBorder(
                  borderRadius: HeyLaneRadius.borderM,
                  borderSide: BorderSide(color: context.heyLane.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: HeyLaneRadius.borderM,
                  borderSide: BorderSide(color: context.heyLane.border),
                ),
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : grouped.isEmpty
                    ? Center(
                        child: Text(
                          context.tr('No matching services found'),
                          style: HeyLaneType.body(color: context.heyLane.muted),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.fromLTRB(
                          HeyLaneSpacing.screenMargin,
                          4,
                          HeyLaneSpacing.screenMargin,
                          32,
                        ),
                        itemCount: grouped.length,
                        itemBuilder: (_, idx) {
                          final entry = grouped.entries.elementAt(idx);
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: const EdgeInsets.only(top: 12, bottom: 10),
                                child: Text(
                                  entry.key.toUpperCase(),
                                  style: HeyLaneType.overline(color: context.heyLane.muted),
                                ),
                              ),
                              ...entry.value.map(
                                (srv) => Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: SalonServiceRowCard(
                                    service: srv,
                                    onBook: () => showSalonBookingSheet(
                                      context,
                                      businessId: widget.businessId,
                                      businessName: widget.businessName,
                                      service: srv,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}

/// Reusable salon service row used in both PlacePageScreen and SalonServicesScreen.
class SalonServiceRowCard extends StatelessWidget {
  final Map<String, dynamic> service;
  final VoidCallback onBook;

  const SalonServiceRowCard({
    super.key,
    required this.service,
    required this.onBook,
  });

  @override
  Widget build(BuildContext context) {
    final name = (service['name'] ?? '').toString().trim();
    final duration = (service['durationMinutes'] as num?)?.toInt() ?? 30;
    final basePrice = (service['price'] as num?)?.toDouble() ?? 0;
    final offerPrice = (service['offerPrice'] as num?)?.toDouble();
    final effectivePrice = (offerPrice != null && offerPrice > 0 && offerPrice < basePrice)
        ? offerPrice
        : basePrice;
    final hasDiscount = offerPrice != null && offerPrice > 0 && offerPrice < basePrice;
    final description = (service['description'] ?? '').toString().trim();
    final badge = (service['popularityBadge'] ?? '').toString().trim();

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        name,
                        style: HeyLaneType.bodyL(color: context.heyLane.text)
                            .copyWith(fontWeight: FontWeight.w600),
                      ),
                    ),
                    if (badge.isNotEmpty) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.gold.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          badge,
                          style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                              .copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Icon(Icons.schedule_rounded, size: 13, color: context.heyLane.muted),
                    const SizedBox(width: 4),
                    Text(
                      '$duration min',
                      style: HeyLaneType.caption(color: context.heyLane.muted),
                    ),
                    const SizedBox(width: 10),
                    Text(
                      '₹${effectivePrice.toStringAsFixed(0)}',
                      style: HeyLaneType.label(color: context.heyLane.text),
                    ),
                    if (hasDiscount) ...[
                      const SizedBox(width: 6),
                      Text(
                        '₹${basePrice.toStringAsFixed(0)}',
                        style: HeyLaneType.caption(color: context.heyLane.subtle).copyWith(
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                    ],
                  ],
                ),
                if (description.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          FilledButton(
            onPressed: onBook,
            style: FilledButton.styleFrom(
              backgroundColor: HeyLaneColors.emerald,
              foregroundColor: HeyLaneColors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
            ),
            child: Text(
              context.tr('Book'),
              style: HeyLaneType.caption(color: HeyLaneColors.white)
                  .copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

/// Shows an appointment booking sheet connected to `/customer/salon/bookings`.
Future<void> showSalonBookingSheet(
  BuildContext context, {
  required String businessId,
  required String businessName,
  required Map<String, dynamic> service,
  VoidCallback? onBooked,
}) async {
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _SalonBookingSheet(
      businessId: businessId,
      businessName: businessName,
      service: service,
      onBooked: onBooked,
    ),
  );
}

class _SalonBookingSheet extends ConsumerStatefulWidget {
  final String businessId;
  final String businessName;
  final Map<String, dynamic> service;
  final VoidCallback? onBooked;

  const _SalonBookingSheet({
    required this.businessId,
    required this.businessName,
    required this.service,
    this.onBooked,
  });

  @override
  ConsumerState<_SalonBookingSheet> createState() => _SalonBookingSheetState();
}

class _SalonBookingSheetState extends ConsumerState<_SalonBookingSheet> {
  static const _slots = [
    '10:00 AM',
    '11:00 AM',
    '12:00 PM',
    '02:00 PM',
    '03:30 PM',
    '05:00 PM',
    '06:30 PM',
    '08:00 PM',
  ];

  late final TextEditingController _nameCtrl;
  late final TextEditingController _phoneCtrl;
  final TextEditingController _notesCtrl = TextEditingController();

  DateTime _selectedDate = DateTime.now();
  String _selectedSlot = _slots[1];
  List<Map<String, dynamic>> _staff = [];
  String? _selectedStaffId;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    final user = ref.read(sessionControllerProvider).value?.user;
    _nameCtrl = TextEditingController(text: user?.name ?? '');
    _phoneCtrl = TextEditingController(text: user?.phone ?? '');
    _loadStaff();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadStaff() async {
    if (widget.businessId.isEmpty) return;
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/salon/staff',
        queryParameters: {'businessId': widget.businessId},
      );
      if (mounted && res.data is List) {
        setState(() {
          _staff = (res.data as List)
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final phone = _phoneCtrl.text.trim();
    if (name.isEmpty || phone.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.tr('Please enter your name and phone number'))),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      final basePrice = (widget.service['price'] as num?)?.toDouble() ?? 0;
      final offerPrice = (widget.service['offerPrice'] as num?)?.toDouble();
      final amount = (offerPrice != null && offerPrice > 0 && offerPrice < basePrice)
          ? offerPrice
          : basePrice;
      final chosenStaff = _staff.firstWhere(
        (s) => s['id']?.toString() == _selectedStaffId,
        orElse: () => <String, dynamic>{},
      );

      await LaneChatApiClient.request(
        'POST',
        '/customer/salon/bookings',
        data: {
          if (widget.businessId.isNotEmpty) 'businessId': widget.businessId,
          'customerName': name,
          'customerPhone': phone,
          if (widget.service['id'] != null) 'serviceId': widget.service['id'].toString(),
          'serviceName': (widget.service['name'] ?? 'Salon Service').toString(),
          if (widget.service['category'] != null)
            'serviceCategory': widget.service['category'].toString(),
          if (widget.service['durationMinutes'] != null)
            'durationMinutes': (widget.service['durationMinutes'] as num).toInt(),
          'amount': amount,
          'bookingDate': DateFormat('yyyy-MM-dd').format(_selectedDate),
          'bookingTime': _selectedSlot,
          if (_selectedStaffId != null) 'staffId': _selectedStaffId,
          if (chosenStaff['name'] != null) 'staffName': chosenStaff['name'].toString(),
          if (_notesCtrl.text.trim().isNotEmpty) 'notes': _notesCtrl.text.trim(),
        },
      );

      if (!mounted) return;
      ref.invalidate(salonBookingsProvider);
      Navigator.of(context).pop();
      widget.onBooked?.call();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            context.tr('Appointment booked for {0} at {1}', {
              '0': (widget.service['name'] ?? '').toString(),
              '1': _selectedSlot,
            }),
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _submitting = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.tr('Could not confirm booking: {0}', {'0': '$e'}))),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final days = List.generate(7, (i) => DateTime.now().add(Duration(days: i)));

    return Container(
      padding: EdgeInsets.fromLTRB(20, 14, 20, 20 + bottomInset),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(
                  color: context.heyLane.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            Text(
              (widget.service['name'] ?? context.tr('Book Appointment')).toString(),
              style: HeyLaneType.title2(color: context.heyLane.text),
            ),
            const SizedBox(height: 2),
            Text(
              widget.businessName,
              style: HeyLaneType.caption(color: context.heyLane.muted),
            ),
            const SizedBox(height: 16),
            Text(context.tr('Select Date'), style: HeyLaneType.label(color: context.heyLane.text)),
            const SizedBox(height: 8),
            SizedBox(
              height: 42,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: days.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  final d = days[i];
                  final selected = d.year == _selectedDate.year &&
                      d.month == _selectedDate.month &&
                      d.day == _selectedDate.day;
                  return ChoiceChip(
                    label: Text(i == 0 ? context.tr('Today') : DateFormat('EEE, d MMM').format(d)),
                    selected: selected,
                    onSelected: (_) => setState(() => _selectedDate = d),
                  );
                },
              ),
            ),
            const SizedBox(height: 14),
            Text(context.tr('Select Time'), style: HeyLaneType.label(color: context.heyLane.text)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _slots.map((slot) {
                final selected = _selectedSlot == slot;
                return ChoiceChip(
                  label: Text(slot),
                  selected: selected,
                  onSelected: (_) => setState(() => _selectedSlot = slot),
                );
              }).toList(),
            ),
            if (_staff.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(context.tr('Stylist (Optional)'), style: HeyLaneType.label(color: context.heyLane.text)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ChoiceChip(
                    label: Text(context.tr('Any available')),
                    selected: _selectedStaffId == null,
                    onSelected: (_) => setState(() => _selectedStaffId = null),
                  ),
                  ..._staff.map((st) {
                    final id = st['id']?.toString() ?? '';
                    return ChoiceChip(
                      label: Text((st['name'] ?? '').toString()),
                      selected: _selectedStaffId == id,
                      onSelected: (_) => setState(() => _selectedStaffId = id),
                    );
                  }),
                ],
              ),
            ],
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _nameCtrl,
                    decoration: InputDecoration(
                      labelText: context.tr('Your Name'),
                      border: OutlineInputBorder(borderRadius: HeyLaneRadius.borderM),
                      isDense: true,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: InputDecoration(
                      labelText: context.tr('Phone'),
                      border: OutlineInputBorder(borderRadius: HeyLaneRadius.borderM),
                      isDense: true,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _notesCtrl,
              decoration: InputDecoration(
                labelText: context.tr('Notes (optional)'),
                border: OutlineInputBorder(borderRadius: HeyLaneRadius.borderM),
                isDense: true,
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _submitting ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: HeyLaneColors.emerald,
                  foregroundColor: HeyLaneColors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
                child: _submitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : Text(context.tr('Confirm Appointment')),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
