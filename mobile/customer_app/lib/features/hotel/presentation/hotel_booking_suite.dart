import 'dart:async';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/shared/widgets/heylane_image_gallery.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';

/// HotelBookingSuite: Complete Interactive Hotel Booking Flow for Customer App
/// - Select Check-in and Check-out dates
/// - Select Room Type (Deluxe Room, Heritage Suite, etc.)
/// - Guest details form (Name, Phone, Email, Special Requests)
/// - Submits booking directly to backend: POST /public/hotels/:propertyId/book
/// - Instant Confirmation Card with Booking Number and Pay-At-Hotel status
/// - Appears in the merchant's Hotel Front Desk / New Leads Dashboard
class HotelBookingSuite extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String propertyName;
  final String? address;
  final String? phone;

  const HotelBookingSuite({
    super.key,
    required this.businessId,
    this.branchId,
    required this.propertyName,
    this.address,
    this.phone,
  });

  @override
  ConsumerState<HotelBookingSuite> createState() => _HotelBookingSuiteState();
}

class _HotelBookingSuiteState extends ConsumerState<HotelBookingSuite> {
  DateTime _checkInDate = DateTime.now().add(const Duration(days: 1));
  DateTime _checkOutDate = DateTime.now().add(const Duration(days: 3));
  int _adultsCount = 2;
  int _roomsCount = 1;
  int _selectedRoomIndex = 0;

  final TextEditingController _guestNameController = TextEditingController();
  final TextEditingController _guestPhoneController = TextEditingController();
  final TextEditingController _guestEmailController = TextEditingController();
  final TextEditingController _requestsController = TextEditingController();

  bool _isSubmitting = false;
  Map<String, dynamic>? _confirmedBooking;
  List<Map<String, dynamic>> _roomOptions = [];
  bool _isLoadingRooms = true;
  String? _propertyId;
  HotelQuote? _priceQuote;
  bool _isPricing = false;
  String? _priceError;
  int _quoteRequestVersion = 0;

  bool _hourlyEnabled = false;
  int _hourlyPackHours = 3;
  double _hourlyTariffRate = 0;
  String _hourlyWindowStart = '08:00';
  String _hourlyWindowEnd = '20:00';
  String _stayMode = 'NIGHTLY'; // 'NIGHTLY' | 'HOURLY'
  String _hourlyCheckInTime = '10:00';

  @override
  void initState() {
    super.initState();
    _fetchPropertyAndRooms();
    _prefillGuestInfo();
  }

  void _prefillGuestInfo() {
    final session = ref.read(sessionControllerProvider).asData?.value;
    if (session != null) {
      _guestNameController.text = session.user.name;
      _guestPhoneController.text = session.user.phone ?? '';
      _guestEmailController.text = session.user.email ?? '';
    }
  }

  @override
  void dispose() {
    _guestNameController.dispose();
    _guestPhoneController.dispose();
    _guestEmailController.dispose();
    _requestsController.dispose();
    super.dispose();
  }

  List<String> _orderedBaseUrls() {
    final ordered = <String>[
      if (ApiClient.workingBaseUrl != null && ApiClient.workingBaseUrl!.isNotEmpty)
        ApiClient.workingBaseUrl!,
      ...AppEnvironment.candidateBaseUrls,
    ];
    final seen = <String>{};
    return ordered.where((u) => u.isNotEmpty && seen.add(u)).toList(growable: false);
  }

  Future<void> _fetchPropertyAndRooms() async {
    setState(() => _isLoadingRooms = true);
    final dio = OwnerPreviewRuntime.current?.createDio() ?? Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 2),
        receiveTimeout: const Duration(seconds: 4),
      ),
    );
    final candidates = _orderedBaseUrls();

    for (final base in candidates) {
      try {
        // Fast single-property rooms endpoint first (avoids downloading all hotels)
        dynamic matched;
        try {
          final branchId = widget.branchId?.trim();
          final res = await dio.get<dynamic>(
            '$base/public/hotels/properties/${widget.businessId}/rooms',
            queryParameters: (branchId != null && branchId.isNotEmpty)
                ? {'branchId': branchId}
                : null,
          );
          if (res.data is Map && (res.data as Map).isNotEmpty) {
            matched = res.data;
          }
        } on DioException catch (e) {
          if (e.response?.statusCode == 404) {
            // Backward-compatible fallback if older backend lacks /rooms route
            final branchId = widget.branchId?.trim();
            final res = await dio.get<dynamic>('$base/public/hotels/properties');
            if (res.data is List && (res.data as List).isNotEmpty) {
              final list = res.data as List;
              for (final p in list) {
                if (p['businessId'] == widget.businessId &&
                    (branchId == null ||
                        branchId.isEmpty ||
                        p['branchId'] == branchId)) {
                  matched = p;
                  break;
                }
              }
            }
          } else {
            rethrow;
          }
        }

        if (matched is Map) {
          ApiClient.workingBaseUrl = base;
          _propertyId = matched['id'] as String?;
          final hourlyRaw = matched['hourlyStayConfigs'] as List? ?? [];
          final enabledHourly = hourlyRaw.whereType<Map>().cast<Map>().where((h) => h['enabled'] == true).toList();
          if (enabledHourly.isNotEmpty) {
            final h = enabledHourly.first;
            _hourlyEnabled = true;
            _hourlyPackHours = (h['packHours'] as num?)?.toInt() ?? 3;
            _hourlyTariffRate = double.tryParse(h['tariffRate']?.toString() ?? '0') ?? 0;
            _hourlyWindowStart = (h['checkInWindowStart'] ?? '08:00').toString();
            _hourlyWindowEnd = (h['checkInWindowEnd'] ?? '20:00').toString();
            _hourlyCheckInTime = _hourlyWindowStart;
          } else {
            _hourlyEnabled = false;
            _stayMode = 'NIGHTLY';
          }
          final roomTypes = matched['roomTypes'] as List? ?? [];

          if (roomTypes.isNotEmpty) {
            final expanded = <Map<String, dynamic>>[];
            for (final rt in roomTypes.whereType<Map>()) {
              final plans = rt['ratePlans'] as List? ?? [];
              final firstPlan = plans.isNotEmpty ? plans.first : null;
              final nestedPlan = firstPlan is Map ? (firstPlan['ratePlan'] ?? firstPlan) : null;
              final rawPrice =
                  rt['basePrice'] ??
                  rt['baseRate'] ??
                  (firstPlan is Map ? (firstPlan['basePrice'] ?? firstPlan['price']) : null) ??
                  (nestedPlan is Map ? (nestedPlan['basePrice'] ?? nestedPlan['price']) : null);
              final price = rawPrice is num ? rawPrice : num.tryParse(rawPrice?.toString() ?? '');
              final rawWeekend = rt['weekendRate'] ?? price;
              final weekendRate = (rawWeekend is num ? rawWeekend : num.tryParse(rawWeekend.toString()) ?? price);
              final rawExtraAdult = rt['extraAdultCharge'];
              final extraAdultCharge = rawExtraAdult is num ? rawExtraAdult : num.tryParse(rawExtraAdult?.toString() ?? '');
              final rawDesc = (rt['description'] ?? '').toString();
              final cleanDesc = rawDesc.replaceAll(RegExp(r'\n?<!--PRICING_CONFIG:.*?-->'), '').trim();
              final ratePlanId = firstPlan is Map
                  ? (firstPlan['ratePlanId'] ?? (nestedPlan is Map ? nestedPlan['id'] : null))
                  : (nestedPlan is Map ? nestedPlan['id'] : null);

              List<String> parseImages(List rawMedia) => rawMedia
                  .whereType<Map>()
                  .where((m) =>
                      m['tag']?.toString().toUpperCase() != 'VIDEO' &&
                      (m['mediaType']?.toString().toUpperCase() ?? 'IMAGE') != 'VIDEO')
                  .map((m) => m['url']?.toString().trim() ?? '')
                  .where((u) => u.isNotEmpty)
                  .toList();

              List<String> parseAmenities(List raw) => raw
                  .whereType<Map>()
                  .map((a) => (a['amenity'] is Map ? a['amenity']['name'] : a['name'])?.toString().trim() ?? '')
                  .where((s) => s.isNotEmpty)
                  .toList();

              final categoryImages = parseImages(rt['mediaAssets'] as List? ?? []);
              final categoryAmenities = parseAmenities(rt['amenities'] as List? ?? []);
              final individualRooms = (rt['rooms'] as List? ?? []).whereType<Map>().toList();

              if (individualRooms.isNotEmpty) {
                for (final r in individualRooms) {
                  final rImages = r['usesOwnMedia'] == true
                      ? parseImages(r['mediaAssets'] as List? ?? [])
                      : const <String>[];
                  final rAmenitiesRaw = r['amenities'];
                  final rAmenities = rAmenitiesRaw is List
                      ? parseAmenities(rAmenitiesRaw)
                      : categoryAmenities;
                  final roomNumber = (r['number'] ?? '').toString().trim();
                  final floor = (r['floor'] ?? '').toString().trim();
                  final catName = (rt['name'] ?? '').toString().trim();
                  expanded.add({
                    'id': rt['id'],
                    'roomId': r['id'],
                    'ratePlanId': ratePlanId,
                    'name': roomNumber.isNotEmpty ? roomNumber : catName,
                    'categoryName': catName,
                    'floor': floor,
                    'description': cleanDesc.isNotEmpty
                        ? cleanDesc
                        : (floor.isNotEmpty ? '$catName · Floor $floor' : catName),
                    'bedType': rt['bedType'] ?? '',
                    'sizeSqft': rt['sizeSqft'],
                    'baseOccupancy': rt['baseOccupancy'],
                    'maxAdults': rt['maxAdults'],
                    'maxOccupancy': rt['maxOccupancy'],
                    'pricePerNight': price?.round(),
                    'weekendRate': weekendRate?.round(),
                    'extraAdultCharge': extraAdultCharge?.round(),
                    'images': rImages.isNotEmpty ? rImages : categoryImages,
                    'amenities': rAmenities,
                  });
                }
              } else {
                expanded.add({
                  'id': rt['id'],
                  'ratePlanId': ratePlanId,
                  'name': rt['name'] ?? '',
                  'description': cleanDesc,
                  'bedType': rt['bedType'] ?? '',
                  'sizeSqft': rt['sizeSqft'],
                  'baseOccupancy': rt['baseOccupancy'],
                  'maxAdults': rt['maxAdults'],
                  'maxOccupancy': rt['maxOccupancy'],
                  'pricePerNight': price?.round(),
                  'weekendRate': weekendRate?.round(),
                  'extraAdultCharge': extraAdultCharge?.round(),
                  'images': categoryImages,
                  'amenities': categoryAmenities,
                });
              }
            }
            _roomOptions = expanded;
          } else {
            _roomOptions = [];
          }

          if (mounted) {
            setState(() => _isLoadingRooms = false);
            if (_roomOptions.isNotEmpty) unawaited(_refreshQuote());
          }
          return;
        }
      } catch (_) {}
    }

    if (OwnerPreviewRuntime.current != null) {
      if (mounted) setState(() { _roomOptions = []; _isLoadingRooms = false; });
      return;
    }
    if (mounted) {
      setState(() {
        _roomOptions = [];
        _isLoadingRooms = false;
      });
    }
  }

  int get _nights {
    final diff = _checkOutDate.difference(_checkInDate).inDays;
    return diff > 0 ? diff : 0;
  }

  String _formatMoney(num? value) => value == null ? '—' : '₹${value.toStringAsFixed(2)}';

  Future<void> _refreshQuote() async {
    final requestVersion = ++_quoteRequestVersion;
    if (_roomOptions.isEmpty || _propertyId == null || _nights < 1) {
      if (mounted) {
        setState(() {
          _priceQuote = null;
          _isPricing = false;
          _priceError = _nights < 1 ? 'Choose a valid check-out date.' : null;
        });
      }
      return;
    }

    final room = _roomOptions[_selectedRoomIndex.clamp(0, _roomOptions.length - 1)];
    final roomTypeId = room['id']?.toString();
    final ratePlanId = room['ratePlanId']?.toString();
    if (roomTypeId == null || roomTypeId.isEmpty || ratePlanId == null || ratePlanId.isEmpty) {
      if (mounted) {
        setState(() {
          _priceQuote = null;
          _isPricing = false;
          _priceError = 'This room category has no active rate plan.';
        });
      }
      return;
    }

    setState(() {
      _priceQuote = null;
      _isPricing = true;
      _priceError = null;
    });
    try {
      final adultsPerRoom = (_adultsCount / _roomsCount).ceil();
      final quote = await ref.read(hotelRepositoryProvider).getQuote(
        propertyId: _propertyId!,
        checkIn: _checkInDate.toIso8601String().substring(0, 10),
        checkOut: _stayMode == 'HOURLY'
            ? _checkInDate.toIso8601String().substring(0, 10)
            : _checkOutDate.toIso8601String().substring(0, 10),
        rooms: [QuoteRoomItem(roomTypeId: roomTypeId, ratePlanId: ratePlanId, count: _roomsCount, adults: adultsPerRoom)],
        stayMode: _stayMode,
        packHours: _stayMode == 'HOURLY' ? _hourlyPackHours : null,
        checkInTime: _stayMode == 'HOURLY' ? _hourlyCheckInTime : null,
      );
      if (!mounted || requestVersion != _quoteRequestVersion) return;
      setState(() {
        _priceQuote = quote;
        _isPricing = false;
        _priceError = null;
      });
    } catch (_) {
      if (!mounted || requestVersion != _quoteRequestVersion) return;
      setState(() {
        _priceQuote = null;
        _isPricing = false;
        _priceError = 'Date-specific pricing is unavailable. Retry the price check before booking.';
      });
    }
  }

  Future<void> _selectHourlyDate(BuildContext context) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: now.add(const Duration(days: 90)),
      initialDate: _checkInDate,
      builder: (context, child) {
        return Theme(
          data: ThemeData.light().copyWith(
            colorScheme: ColorScheme.light(
              primary: HeyLaneColors.emerald,
              onPrimary: HeyLaneColors.white,
              surface: HeyLaneColors.white,
              onSurface: context.heyLane.text,
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && mounted) {
      setState(() => _checkInDate = picked);
      unawaited(_refreshQuote());
    }
  }

  List<String> _hourlyTimeSlots() {
    int toHour(String hhmm, int fallback) {
      final parts = hhmm.split(':');
      return int.tryParse(parts.first) ?? fallback;
    }
    final startH = toHour(_hourlyWindowStart, 8).clamp(0, 23);
    final endH = toHour(_hourlyWindowEnd, 20).clamp(startH, 23);
    final slots = <String>[];
    for (int h = startH; h <= endH; h++) {
      slots.add('${h.toString().padLeft(2, '0')}:00');
    }
    if (!slots.contains(_hourlyCheckInTime)) {
      slots.insert(0, _hourlyCheckInTime);
    }
    return slots;
  }

  Future<void> _selectDates(BuildContext context) async {
    final now = DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: now,
      lastDate: now.add(const Duration(days: 90)),
      initialDateRange: DateTimeRange(start: _checkInDate, end: _checkOutDate),
      builder: (context, child) {
        return Theme(
          data: ThemeData.light().copyWith(
            colorScheme: ColorScheme.light(
              primary: HeyLaneColors.emerald,
              onPrimary: HeyLaneColors.white,
              surface: HeyLaneColors.white,
              onSurface: context.heyLane.text,
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked != null) {
      setState(() {
        _checkInDate = picked.start;
        _checkOutDate = picked.end;
      });
      await _refreshQuote();
    }
  }

  Future<void> _confirmBooking() async {
    final guestName = _guestNameController.text.trim();
    final guestPhone = _guestPhoneController.text.trim();
    if (OwnerPreviewRuntime.current != null) {
      _showToast('Reservations cannot be created from owner preview. Use the customer booking flow.');
      return;
    }
    if (guestName.isEmpty) { _showToast('Enter the guest name.'); return; }
    if (guestPhone.replaceAll(RegExp(r'\D'), '').length < 10) { _showToast('Enter a valid mobile number.'); return; }
    if (_propertyId == null || _roomOptions.isEmpty) { _showToast('No published rooms are available for this property.'); return; }
    final room = _roomOptions[_selectedRoomIndex.clamp(0, _roomOptions.length - 1)];
    final roomTypeId = room['id']?.toString();
    final ratePlanId = room['ratePlanId']?.toString();
    if (roomTypeId == null || ratePlanId == null || roomTypeId.isEmpty || ratePlanId.isEmpty) {
      _showToast('This room category has no active rate plan. Contact the property.');
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      String dateFormat(DateTime value) => value.toIso8601String().substring(0, 10);
      final checkIn = dateFormat(_checkInDate);
      final checkOut = dateFormat(_checkOutDate);
      final adultsPerRoom = (_adultsCount / _roomsCount).ceil();
      final controller = ref.read(hotelBookingControllerProvider.notifier);
      final quote = await controller.requestQuote(
        propertyId: _propertyId!,
        checkIn: checkIn,
        checkOut: checkOut,
        rooms: [QuoteRoomItem(roomTypeId: roomTypeId, ratePlanId: ratePlanId, count: _roomsCount, adults: adultsPerRoom)],
      );
      if (quote == null) throw StateError(controller.lastErrorMessage ?? 'The property could not price these dates.');
      final hold = await controller.createHold(quoteId: quote.quoteId, signature: quote.signature);
      if (hold == null) throw StateError(controller.lastErrorMessage ?? 'The rooms could not be held.');
      final booking = await controller.confirmBooking(
        holdId: hold.holdId,
        guestName: guestName,
        guestPhone: guestPhone,
        guestEmail: _guestEmailController.text.trim().isEmpty ? null : _guestEmailController.text.trim(),
        specialRequests: _requestsController.text.trim().isEmpty ? null : _requestsController.text.trim(),
      );
      if (booking == null) throw StateError(controller.lastErrorMessage ?? 'The reservation could not be saved.');
      if (!mounted) return;
      setState(() {
        _priceQuote = quote;
        _confirmedBooking = booking.toJson();
        _isSubmitting = false;
      });
      _showToast(booking.status == 'PENDING_PAYMENT'
          ? 'Reservation saved. Complete the requested advance payment to confirm it.'
          : 'Reservation saved successfully.');
    } catch (err) {
      if (!mounted) return;
      setState(() => _isSubmitting = false);
      final msg = err is StateError ? err.message : 'The reservation was not confirmed. Review the dates and availability, then try again.';
      _showToast(msg);
    }
  }

  void _showToast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: HeyLaneColors.emerald,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showRoomDetailsSheet(int index, Map<String, dynamic> room) {
    final images = (room['images'] as List?)?.whereType<String>().toList() ?? const <String>[];
    final amenities = (room['amenities'] as List?)?.whereType<String>().toList() ?? const <String>[];
    final price = (room['pricePerNight'] as num?)?.toDouble();
    final isSelectedRoom = _selectedRoomIndex == index && _priceQuote != null;
    final roomBaseText = isSelectedRoom
        ? _formatMoney(_priceQuote!.subtotal)
        : (price != null ? _formatMoney(price * _nights * _roomsCount) : 'On quote');
    final roomTaxText = isSelectedRoom ? _formatMoney(_priceQuote!.taxTotal) : 'Calculated by server';
    final roomTotalText = isSelectedRoom ? _formatMoney(_priceQuote!.grandTotal) : roomBaseText;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: context.heyLane.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: context.heyLane.border,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                if (images.isNotEmpty) ...[
                  SizedBox(
                    height: 190,
                    child: PageView.builder(
                      itemCount: images.length,
                      itemBuilder: (_, i) => Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: HeyLaneNetworkImage(
                            url: images[i],
                            fit: BoxFit.cover,
                            fallbackIcon: HeyLaneIconName.catStay,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                ],
                Text(room['name']?.toString() ?? 'Room', style: HeyLaneType.title2(color: context.heyLane.text)),
                const SizedBox(height: 6),
                Text(room['description']?.toString() ?? '', style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    if ((room['bedType']?.toString() ?? '').isNotEmpty)
                      _detailChip('${room['bedType']}'),
                    if (room['sizeSqft'] != null)
                      _detailChip('${room['sizeSqft']} sq.ft'),
                    if (room['maxOccupancy'] != null)
                      _detailChip('Up to ${room['maxOccupancy']} Guests'),
                  ],
                ),
                if (amenities.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  Text('Room Amenities', style: HeyLaneType.label(color: context.heyLane.text)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: amenities.map((a) => _AmenityIconTile(label: a)).toList(),
                  ),
                ],
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: context.heyLane.background,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: context.heyLane.border),
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('$_roomsCount × $_nights ${_nights == 1 ? 'Night' : 'Nights'} @ ${_formatMoney(price)}', style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                          Text(roomBaseText, style: HeyLaneType.label(color: context.heyLane.text)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Taxes & GST', style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                          Text(roomTaxText, style: HeyLaneType.label(color: context.heyLane.text)),
                        ],
                      ),
                      const Divider(height: 18),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(isSelectedRoom ? 'Total Payable' : 'Estimated Base', style: HeyLaneType.title3(color: context.heyLane.text)),
                          Text(roomTotalText, style: HeyLaneType.title2(color: context.heyLane.accent)),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                HeyLaneButton.primary(
                  label: 'Select This Room • $roomTotalText',
                  onPressed: () {
                    setState(() => _selectedRoomIndex = index);
                    unawaited(_refreshQuote());
                    Navigator.of(ctx).pop();
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _detailChip(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: context.heyLane.background,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: context.heyLane.border),
      ),
      child: Text(label, style: HeyLaneType.caption(color: context.heyLane.secondaryText).copyWith(fontWeight: FontWeight.w600)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionControllerProvider).asData?.value;
    if (session != null && _guestNameController.text.isEmpty && _guestPhoneController.text.isEmpty) {
      _guestNameController.text = session.user.name;
      _guestPhoneController.text = session.user.phone ?? '';
      _guestEmailController.text = session.user.email ?? '';
    }
    if (_confirmedBooking != null) {
      return _buildConfirmationCard();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header
        Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: HeyLaneColors.emerald.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const HeyLaneIcon(HeyLaneIconName.catStay, size: 20, color: HeyLaneColors.emerald),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Book Your Stay', style: HeyLaneType.title2(color: context.heyLane.text)),
                  Text('Instant confirmation • Pay at hotel at check-in', style: HeyLaneType.caption(color: context.heyLane.muted)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),

        if (_hourlyEnabled) ...[
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: context.heyLane.surfaceMuted,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: context.heyLane.border),
            ),
            child: Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      if (_stayMode != 'NIGHTLY') {
                        setState(() => _stayMode = 'NIGHTLY');
                        unawaited(_refreshQuote());
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _stayMode == 'NIGHTLY' ? HeyLaneColors.emeraldDark : Colors.transparent,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        'Overnight Stay',
                        textAlign: TextAlign.center,
                        style: HeyLaneType.label(
                          color: _stayMode == 'NIGHTLY' ? Colors.white : context.heyLane.text,
                        ),
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      if (_stayMode != 'HOURLY') {
                        setState(() => _stayMode = 'HOURLY');
                        unawaited(_refreshQuote());
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _stayMode == 'HOURLY' ? HeyLaneColors.emeraldDark : Colors.transparent,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        'Hourly (${_hourlyPackHours}h · ₹${_hourlyTariffRate.round()})',
                        textAlign: TextAlign.center,
                        style: HeyLaneType.label(
                          color: _stayMode == 'HOURLY' ? Colors.white : context.heyLane.text,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
        ],

        // Date & Guest Selector Card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => _stayMode == 'HOURLY' ? _selectHourlyDate(context) : _selectDates(context),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Icon(Icons.calendar_today_outlined, size: 14, color: HeyLaneColors.emerald),
                              const SizedBox(width: 4),
                              Text(_stayMode == 'HOURLY' ? 'CHECK-IN DATE' : 'DATES', style: HeyLaneType.overline(color: context.heyLane.muted)),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _stayMode == 'HOURLY'
                                ? _formatDate(_checkInDate)
                                : '${_formatDate(_checkInDate)} – ${_formatDate(_checkOutDate)}',
                            style: HeyLaneType.body(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600),
                          ),
                          Text(
                            _stayMode == 'HOURLY'
                                ? '$_hourlyPackHours Hours Pack · $_hourlyCheckInTime'
                                : '$_nights ${_nights == 1 ? 'Night' : 'Nights'}',
                            style: HeyLaneType.caption(color: context.heyLane.accent),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Container(width: 1, height: 40, color: context.heyLane.border),
                  const SizedBox(width: 14),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.people_outline, size: 14, color: HeyLaneColors.emerald),
                          const SizedBox(width: 4),
                          Text('GUESTS', style: HeyLaneType.overline(color: context.heyLane.muted)),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          GestureDetector(
                            onTap: () {
                              if (_adultsCount > 1) { setState(() => _adultsCount--); unawaited(_refreshQuote()); }
                            },
                            child: Container(
                              width: 24,
                              height: 24,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: context.heyLane.border),
                              ),
                              child: Center(child: Icon(Icons.remove, size: 14, color: context.heyLane.text)),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: Text('$_adultsCount Adults', style: HeyLaneType.body(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600)),
                          ),
                          GestureDetector(
                            onTap: () {
                              if (_adultsCount < 10) { setState(() => _adultsCount++); unawaited(_refreshQuote()); }
                            },
                            child: Container(
                              width: 24,
                              height: 24,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: context.heyLane.border),
                              ),
                              child: Center(child: Icon(Icons.add, size: 14, color: context.heyLane.text)),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          GestureDetector(
                            onTap: () {
                              if (_roomsCount > 1) { setState(() => _roomsCount--); unawaited(_refreshQuote()); }
                            },
                            child: Container(
                              width: 24,
                              height: 24,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: context.heyLane.border),
                              ),
                              child: Center(child: Icon(Icons.remove, size: 14, color: context.heyLane.text)),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: Text('$_roomsCount ${_roomsCount == 1 ? 'Room' : 'Rooms'}', style: HeyLaneType.body(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600)),
                          ),
                          GestureDetector(
                            onTap: () {
                              if (_roomsCount < 5) { setState(() => _roomsCount++); unawaited(_refreshQuote()); }
                            },
                            child: Container(
                              width: 24,
                              height: 24,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: context.heyLane.border),
                              ),
                              child: Center(child: Icon(Icons.add, size: 14, color: context.heyLane.text)),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
              if (_stayMode == 'HOURLY') ...[
                const SizedBox(height: 12),
                Divider(height: 1, color: context.heyLane.border),
                const SizedBox(height: 10),
                Row(
                  children: [
                    const Icon(Icons.schedule_outlined, size: 14, color: HeyLaneColors.emerald),
                    const SizedBox(width: 4),
                    Text('CHECK-IN TIME (${_hourlyPackHours}H PACK)', style: HeyLaneType.overline(color: context.heyLane.muted)),
                  ],
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: _hourlyTimeSlots().map((slot) {
                      final selected = slot == _hourlyCheckInTime;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(slot),
                          selected: selected,
                          selectedColor: HeyLaneColors.emeraldDark,
                          labelStyle: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: selected ? Colors.white : context.heyLane.text,
                          ),
                          onSelected: (_) {
                            setState(() => _hourlyCheckInTime = slot);
                            unawaited(_refreshQuote());
                          },
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ],
          ),
        ),

        const SizedBox(height: 18),

        // Room Types Selection
        Text('Select Room Category', style: HeyLaneType.title3(color: context.heyLane.text)),
        const SizedBox(height: 10),

        if (_isLoadingRooms)
          const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator(strokeWidth: 2, color: HeyLaneColors.emerald)))
        else if (_roomOptions.isEmpty)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
            child: Text('No room categories published yet for this property.', style: HeyLaneType.body(color: context.heyLane.muted)),
          )
        else
          ..._roomOptions.asMap().entries.map((entry) {
            final index = entry.key;
            final room = entry.value;
            final isSelected = _selectedRoomIndex == index;
            final roomImages = (room['images'] as List?)?.whereType<String>().toList() ?? const <String>[];

            return GestureDetector(
              onTap: () {
                setState(() => _selectedRoomIndex = index);
                unawaited(_refreshQuote());
                _showRoomDetailsSheet(index, room);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: context.heyLane.surface,
                  borderRadius: HeyLaneRadius.borderL,
                  border: Border.all(
                    color: isSelected ? HeyLaneColors.emerald : context.heyLane.border,
                    width: isSelected ? 2 : 1,
                  ),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          )
                        ]
                      : null,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (roomImages.isNotEmpty) ...[
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: SizedBox(
                          width: 72,
                          height: 72,
                          child: HeyLaneNetworkImage(
                            url: roomImages.first,
                            fit: BoxFit.cover,
                            fallbackIcon: HeyLaneIconName.catStay,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                    ] else ...[
                      Icon(
                        isSelected ? Icons.radio_button_checked : Icons.radio_button_unchecked,
                        color: isSelected ? HeyLaneColors.emerald : context.heyLane.muted,
                        size: 20,
                      ),
                      const SizedBox(width: 12),
                    ],
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(room['name'] as String, style: HeyLaneType.title3(color: context.heyLane.text)),
                          const SizedBox(height: 4),
                          Text(room['description'] as String, style: HeyLaneType.caption(color: context.heyLane.muted)),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: context.heyLane.background,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text('${room['bedType']} • ${room['sizeSqft']} sq.ft', style: HeyLaneType.caption(color: context.heyLane.secondaryText)),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          room['pricePerNight'] != null ? '₹${room['pricePerNight']}' : 'Quote',
                          style: HeyLaneType.title2(color: context.heyLane.accent),
                        ),
                        Text('/ night', style: HeyLaneType.caption(color: context.heyLane.muted)),
                        const SizedBox(height: 6),
                        GestureDetector(
                          onTap: () {
                            final roomIdx = _roomOptions.indexOf(room);
                            if (roomIdx >= 0) setState(() => _selectedRoomIndex = roomIdx);
                            Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => _HotelRoomDetailScreen(
                                  businessName: widget.propertyName,
                                  room: room,
                                  nights: _nights,
                                  tariff: (_selectedRoomIndex == roomIdx && _priceQuote != null)
                                      ? (_priceQuote!.grandTotal / (_nights > 0 ? _nights : 1)).round()
                                      : ((room['pricePerNight'] as num?)?.round() ?? 0),
                                  onBookNow: () {
                                    if (roomIdx >= 0) setState(() => _selectedRoomIndex = roomIdx);
                                    Navigator.of(context).pop();
                                  },
                                ),
                              ),
                            );
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emerald,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: const Text(
                              'View & Book',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),

        const SizedBox(height: 16),

        // Guest Contact Form
        Text('Primary Guest Information', style: HeyLaneType.title3(color: context.heyLane.text)),
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
          child: Column(
            children: [
              TextField(
                controller: _guestNameController,
                decoration: InputDecoration(
                  labelText: 'Guest Full Name *',
                  hintText: 'e.g. Ramesh Kumar',
                  prefixIcon: Icon(Icons.person_outline, size: 20, color: context.heyLane.muted),
                  isDense: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _guestPhoneController,
                keyboardType: TextInputType.phone,
                decoration: InputDecoration(
                  labelText: 'Mobile Phone *',
                  hintText: '10-digit number for SMS / WhatsApp update',
                  prefixIcon: Icon(Icons.phone_outlined, size: 20, color: context.heyLane.muted),
                  isDense: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _guestEmailController,
                keyboardType: TextInputType.emailAddress,
                decoration: InputDecoration(
                  labelText: 'Email Address (Optional)',
                  hintText: 'For booking folio & confirmation invoice',
                  prefixIcon: Icon(Icons.email_outlined, size: 20, color: context.heyLane.muted),
                  isDense: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _requestsController,
                decoration: InputDecoration(
                  labelText: 'Special Requests (Optional)',
                  hintText: 'e.g. Early check-in, High floor, Sea facing room',
                  prefixIcon: Icon(Icons.note_alt_outlined, size: 20, color: context.heyLane.muted),
                  isDense: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 20),

        // Tariff Summary Breakdown (Server-Authoritative Quote)
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HeyLaneColors.night,
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Column(
            children: [
              if (_isPricing)
                Row(
                  children: [
                    const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: HeyLaneColors.white)),
                    const SizedBox(width: 10),
                    Text('Fetching live server room tariff & taxes…', style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark)),
                  ],
                )
              else if (_priceError != null) ...[
                Text(_priceError!, style: HeyLaneType.body(color: HeyLaneColors.gold)),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(
                    onPressed: _refreshQuote,
                    style: OutlinedButton.styleFrom(foregroundColor: HeyLaneColors.white, side: const BorderSide(color: HeyLaneColors.gold)),
                    child: const Text('Retry Price Check'),
                  ),
                ),
              ] else ...[
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('$_roomsCount ${_roomsCount == 1 ? 'Room' : 'Rooms'} × $_nights ${_nights == 1 ? 'Night' : 'Nights'}', style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark)),
                    Text(_formatMoney(_priceQuote?.subtotal), style: HeyLaneType.body(color: HeyLaneColors.textOnDark)),
                  ],
                ),
                if ((_priceQuote?.discountTotal ?? 0) > 0) ...[
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Promotional Discount', style: HeyLaneType.body(color: HeyLaneColors.emerald)),
                      Text('-${_formatMoney(_priceQuote!.discountTotal)}', style: HeyLaneType.body(color: HeyLaneColors.emerald)),
                    ],
                  ),
                ],
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Taxes & Hospitality GST', style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark)),
                    Text(_formatMoney(_priceQuote?.taxTotal), style: HeyLaneType.body(color: HeyLaneColors.textOnDark)),
                  ],
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 10),
                  child: Divider(color: Color(0x33F4F3EE), height: 1),
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Total Payable', style: HeyLaneType.caption(color: HeyLaneColors.gold)),
                        Text(_formatMoney(_priceQuote?.grandTotal), style: HeyLaneType.title1(color: HeyLaneColors.textOnDark)),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.emerald.withValues(alpha: 0.25),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: HeyLaneColors.emerald),
                      ),
                      child: Text(
                        (_priceQuote?.paymentMode ?? '') == 'PARTIAL_ADVANCE' ? 'Advance Required' : 'Pay at Check-In',
                        style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),

        const SizedBox(height: 20),

        // Reserve Button
        HeyLaneButton.primary(
          label: _isSubmitting
              ? 'Confirming with Hotel…'
              : _stayMode == 'HOURLY'
                  ? 'Reserve Hourly Room (${_formatMoney(_priceQuote?.grandTotal)} · ${_hourlyPackHours}h)'
                  : 'Reserve Room (${_formatMoney(_priceQuote?.grandTotal)})',
          onPressed: (_isSubmitting || _isPricing || _priceQuote == null || _priceError != null) ? null : _confirmBooking,
        ),
      ],
    );
  }

  // Confirmation Card
  Widget _buildConfirmationCard() {
    final b = _confirmedBooking!;
    final bookingNum = (b['bookingNumber'] ?? '').toString().trim();
    final confirmedTotal = num.tryParse(b['grandTotal']?.toString() ?? '') ?? _priceQuote?.grandTotal;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderL,
        border: Border.all(color: HeyLaneColors.emerald, width: 2),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.emerald.withValues(alpha: 0.15),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.emerald,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(Icons.check, color: HeyLaneColors.white, size: 24),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Booking Confirmed!', style: HeyLaneType.title2(color: context.heyLane.text)),
                    Text('Direct reservation sent to Front Desk', style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.bold)),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 18),
          Divider(color: context.heyLane.border, height: 1),
          const SizedBox(height: 14),

          _buildReceiptRow('Booking ID', bookingNum.isNotEmpty ? bookingNum : (b['id']?.toString() ?? '')),
          _buildReceiptRow('Hotel Property', widget.propertyName),
          _buildReceiptRow('Room Type', _roomOptions[_selectedRoomIndex]['name'] as String),
          _buildReceiptRow('Rooms', '$_roomsCount'),
          _buildReceiptRow('Check-in', _formatDate(_checkInDate)),
          _buildReceiptRow('Check-out', _formatDate(_checkOutDate)),
          _buildReceiptRow('Guests', '$_adultsCount Adults'),
          _buildReceiptRow('Primary Guest', _guestNameController.text),
          _buildReceiptRow('Total Amount', '${_formatMoney(confirmedTotal)} (${(b['paymentMode'] ?? 'PAY_AT_HOTEL') == 'PARTIAL_ADVANCE' ? 'Partial Advance' : 'Pay at Hotel'})'),

          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: context.heyLane.background,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Row(
              children: [
                Icon(Icons.info_outline, size: 18, color: context.heyLane.secondaryText),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Present your Booking ID or registered phone number at the hotel reception upon arrival.',
                    style: HeyLaneType.caption(color: context.heyLane.secondaryText),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),
          HeyLaneButton.secondary(
            label: 'Make Another Booking',
            onPressed: () {
              setState(() {
                _confirmedBooking = null;
              });
            },
          ),
        ],
      ),
    );
  }

  Widget _buildReceiptRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: HeyLaneType.bodyS(color: context.heyLane.muted)),
          Text(value, style: HeyLaneType.body(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  String _formatDate(DateTime dt) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return '${dt.day} ${months[dt.month - 1]} ${dt.year}';
  }
}
class _AmenityIconTile extends StatelessWidget {
  final String label;
  const _AmenityIconTile({required this.label});

  static IconData _iconFor(String raw) {
    final s = raw.toLowerCase().trim();
    if (s.contains('wi-fi') || s.contains('wifi')) return Icons.wifi_rounded;
    if (s.contains('air conditioning') || s == 'ac') return Icons.ac_unit_rounded;
    if (s.contains('fan')) return Icons.wind_power_outlined;
    if (s.contains('heating') || s.contains('heater')) return Icons.thermostat_rounded;
    if (s.contains('tv')) return Icons.tv_rounded;
    if (s.contains('power') || s.contains('backup')) return Icons.bolt_rounded;
    if (s.contains('telephone') || s.contains('phone')) return Icons.phone_in_talk_outlined;
    if (s.contains('attached bathroom') || s.contains('bathroom')) return Icons.bathroom_outlined;
    if (s.contains('hot water') || s.contains('geyser')) return Icons.water_drop_outlined;
    if (s.contains('shower')) return Icons.shower_outlined;
    if (s.contains('bathtub') || s.contains('jacuzzi')) return Icons.bathtub_outlined;
    if (s.contains('toiletries')) return Icons.clean_hands_outlined;
    if (s.contains('towel')) return Icons.dry_cleaning_outlined;
    if (s.contains('hair dryer')) return Icons.air_rounded;
    if (s.contains('wardrobe') || s.contains('closet')) return Icons.checkroom_outlined;
    if (s.contains('safe')) return Icons.lock_outline_rounded;
    if (s.contains('desk') || s.contains('work')) return Icons.laptop_mac_outlined;
    if (s.contains('sofa') || s.contains('seating') || s.contains('living')) return Icons.weekend_outlined;
    if (s.contains('iron')) return Icons.iron_outlined;
    if (s.contains('bed')) return Icons.bed_outlined;
    if (s.contains('curtain')) return Icons.curtains_outlined;
    if (s.contains('room service')) return Icons.room_service_outlined;
    if (s.contains('kettle')) return Icons.coffee_maker_outlined;
    if (s.contains('tea') || s.contains('coffee')) return Icons.local_cafe_outlined;
    if (s.contains('minibar') || s.contains('bar')) return Icons.local_bar_outlined;
    if (s.contains('refrigerator') || s.contains('fridge')) return Icons.kitchen_outlined;
    if (s.contains('water')) return Icons.local_drink_outlined;
    if (s.contains('kitchen')) return Icons.countertops_outlined;
    if (s.contains('balcony')) return Icons.balcony_outlined;
    if (s.contains('terrace')) return Icons.deck_outlined;
    if (s.contains('city view')) return Icons.location_city_outlined;
    if (s.contains('garden')) return Icons.park_outlined;
    if (s.contains('sea') || s.contains('ocean')) return Icons.waves_rounded;
    if (s.contains('accessible')) return Icons.accessible_rounded;
    if (s.contains('lift') || s.contains('elevator')) return Icons.elevator_outlined;
    if (s.contains('parking')) return Icons.local_parking_rounded;
    return Icons.check_circle_outline_rounded;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      constraints: const BoxConstraints(minWidth: 88, maxWidth: 118),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: isDark ? context.heyLane.surfaceMuted : const Color(0xFFF6F6F0),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(_iconFor(label), size: 22, color: HeyLaneColors.emeraldDark),
          const SizedBox(height: 6),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontFamily: 'Geist',
              fontSize: 11.5,
              fontWeight: FontWeight.w500,
              color: context.heyLane.text,
              height: 1.2,
            ),
          ),
        ],
      ),
    );
  }
}

class _HotelRoomDetailScreen extends StatelessWidget {
  final String businessName;
  final Map<String, dynamic> room;
  final int nights;
  final int tariff;
  final VoidCallback onBookNow;

  const _HotelRoomDetailScreen({
    required this.businessName,
    required this.room,
    required this.nights,
    required this.tariff,
    required this.onBookNow,
  });

  @override
  Widget build(BuildContext context) {
    final r = room;
    final images = (r['images'] as List?)?.whereType<String>().where((u) => u.isNotEmpty).toList() ?? const <String>[];
    final amenities = (r['amenities'] as List?)?.whereType<String>().where((a) => a.isNotEmpty).toList() ?? const <String>[];
    final name = (r['name'] ?? 'Room').toString();
    final desc = (r['description'] ?? '').toString().trim();
    final bedType = (r['bedType'] ?? 'King Bed').toString();
    final sizeSqft = (r['sizeSqft'] ?? 300).toString();
    final pricePerNight = (r['pricePerNight'] as int?) ?? 0;
    final gst = (tariff * 0.12).round();
    final total = tariff + gst;

    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.only(bottom: 110),
            children: [
              HeyLaneImageGallery(
                images: images,
                height: 300,
                emptyIcon: Icons.hotel_outlined,
                fallbackIcon: HeyLaneIconName.catStay,
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(businessName.toUpperCase(), style: HeyLaneType.overline(color: HeyLaneColors.emerald)),
                    const SizedBox(height: 6),
                    Text(name, style: HeyLaneType.title2(color: context.heyLane.text)),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        Chip(label: Text(bedType), visualDensity: VisualDensity.compact),
                        Chip(label: Text('$sizeSqft sq.ft'), visualDensity: VisualDensity.compact),
                      ],
                    ),
                    if (desc.isNotEmpty) ...[
                      const SizedBox(height: 14),
                      Text(desc, style: HeyLaneType.body(color: context.heyLane.muted)),
                    ],
                    if (amenities.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      Text('Room Amenities & Services', style: HeyLaneType.title3(color: context.heyLane.text)),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: amenities.map((a) => _AmenityIconTile(label: a)).toList(),
                      ),
                    ],
                    const SizedBox(height: 20),
                    Text('Price Breakdown', style: HeyLaneType.title3(color: context.heyLane.text)),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('₹$pricePerNight × $nights night(s)', style: HeyLaneType.body(color: context.heyLane.muted)),
                              Text('₹$tariff', style: HeyLaneType.label(color: context.heyLane.text)),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Taxes & GST (12%)', style: HeyLaneType.body(color: context.heyLane.muted)),
                              Text('₹$gst', style: HeyLaneType.label(color: context.heyLane.text)),
                            ],
                          ),
                          const Divider(height: 20),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Total Payable', style: HeyLaneType.title3(color: context.heyLane.text)),
                              Text('₹$total', style: HeyLaneType.title2(color: HeyLaneColors.emerald)),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text('Hotel Policies', style: HeyLaneType.title3(color: context.heyLane.text)),
                    const SizedBox(height: 8),
                    Text(
                      '• Valid Government ID required at check-in.\n• Free cancellation as per property policy.\n• Pay at hotel or online at checkout.',
                      style: HeyLaneType.caption(color: context.heyLane.muted),
                    ),
                  ],
                ),
              ),
            ],
          ),
          Positioned(
            top: MediaQuery.of(context).padding.top + 10,
            left: 16,
            right: 16,
            child: Container(
              height: 46,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              decoration: BoxDecoration(
                color: context.heyLane.surface.withValues(alpha: 0.92),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: context.heyLane.border),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Row(
                children: [
                  IconButton(
                    icon: Icon(Icons.arrow_back_rounded, size: 20, color: context.heyLane.text),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                  Expanded(
                    child: Text(
                      name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.label(color: context.heyLane.text),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '${nights}N',
                      style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: SafeArea(
              top: false,
              child: Container(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
                decoration: BoxDecoration(
                  color: context.heyLane.surface,
                  border: Border(top: BorderSide(color: context.heyLane.border)),
                ),
                child: Row(
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('₹$total', style: HeyLaneType.title2(color: context.heyLane.text)),
                        Text('incl. taxes', style: HeyLaneType.caption(color: context.heyLane.muted)),
                      ],
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: SizedBox(
                        height: 48,
                        child: FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: HeyLaneColors.emerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                          ),
                          onPressed: onBookNow,
                          child: const Text('Select Room & Book', style: TextStyle(fontWeight: FontWeight.w700)),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
