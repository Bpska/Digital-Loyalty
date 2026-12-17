import 'dart:async';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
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

const _roomContentWidth = 720.0;

double _roomInset(BuildContext context) =>
    MediaQuery.sizeOf(context).width < 360 ? 18 : 24;

Widget _centerRoomContent(Widget child) => Align(
  alignment: Alignment.topCenter,
  heightFactor: 1,
  child: ConstrainedBox(
    constraints: const BoxConstraints(maxWidth: _roomContentWidth),
    child: child,
  ),
);

Color _roomActionColor(HeyLaneAppearance appearance) =>
    appearance.adaptive(HeyLaneColors.emeraldDark, HeyLaneAppearance.darkAccent);

Color _roomActionText(HeyLaneAppearance appearance) =>
    appearance.adaptive(Colors.white, HeyLaneAppearance.darkBackground);

Widget _roomDateTheme(BuildContext context, Widget? child) {
  final theme = Theme.of(context);
  final appearance = context.heyLane;
  return Theme(
    data: theme.copyWith(
      colorScheme: theme.colorScheme.copyWith(
        primary: _roomActionColor(appearance),
        onPrimary: _roomActionText(appearance),
        primaryContainer: appearance.selection,
        onPrimaryContainer: appearance.text,
        surface: appearance.surface,
        onSurface: appearance.text,
        onSurfaceVariant: appearance.secondaryText,
      ),
    ),
    child: child!,
  );
}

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
  String? _roomCategory;
  bool _showCheckout = false;

  final TextEditingController _guestNameController = TextEditingController();
  final TextEditingController _guestPhoneController = TextEditingController();
  final TextEditingController _guestEmailController = TextEditingController();
  final TextEditingController _requestsController = TextEditingController();
  final TextEditingController _roomSearchController = TextEditingController();

  bool _isSubmitting = false;
  Map<String, dynamic>? _confirmedBooking;
  List<Map<String, dynamic>> _roomOptions = [];
  bool _isLoadingRooms = true;
  bool _roomLoadFailed = false;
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
    _roomSearchController.dispose();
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
    setState(() {
      _isLoadingRooms = true;
      _roomLoadFailed = false;
    });
    final dio = OwnerPreviewRuntime.current?.createDio() ?? Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 2),
        receiveTimeout: const Duration(seconds: 4),
      ),
    );
    final candidates = _orderedBaseUrls();
    var catalogReached = false;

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
          catalogReached = true;
          if (res.data is Map && (res.data as Map).isNotEmpty) {
            matched = res.data;
          }
        } on DioException catch (e) {
          if (e.response?.statusCode == 404) {
            // Backward-compatible fallback if older backend lacks /rooms route
            final branchId = widget.branchId?.trim();
            final res = await dio.get<dynamic>('$base/public/hotels/properties');
            catalogReached = true;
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
          final hourlyRaw = matched['hourlyStayConfigs'] is List ? matched['hourlyStayConfigs'] as List : const [];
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
          final roomTypes = matched['roomTypes'] is List ? matched['roomTypes'] as List : const [];

          if (roomTypes.isNotEmpty) {
            final expanded = <Map<String, dynamic>>[];
            for (final rt in roomTypes.whereType<Map>()) {
              final plans = rt['ratePlans'] is List ? rt['ratePlans'] as List : const [];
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

              final categoryImages = parseImages(rt['mediaAssets'] is List ? rt['mediaAssets'] as List : const []);
              final categoryAmenities = parseAmenities(rt['amenities'] is List ? rt['amenities'] as List : const []);
              final individualRooms = (rt['rooms'] is List ? rt['rooms'] as List : const []).whereType<Map>().toList();

              if (individualRooms.isNotEmpty) {
                for (final r in individualRooms) {
                  final rMediaRaw = r['mediaAssets'];
                  final rImages = r['usesOwnMedia'] == true && rMediaRaw is List
                      ? parseImages(rMediaRaw)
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

    if (mounted) {
      setState(() {
        _roomOptions = [];
        _isLoadingRooms = false;
        _roomLoadFailed = !catalogReached;
      });
    }
  }

  int get _nights {
    DateTime calendarDate(DateTime date) => DateTime.utc(date.year, date.month, date.day);
    final diff = calendarDate(_checkOutDate).difference(calendarDate(_checkInDate)).inDays;
    return diff > 0 ? diff : 0;
  }

  String _formatMoney(num? value) => value == null ? '—' : '₹${value.toStringAsFixed(2)}';

  Future<void> _refreshQuote() async {
    final requestVersion = ++_quoteRequestVersion;
    final hourly = _stayMode == 'HOURLY';
    final invalidDates = !hourly && _nights < 1;
    if (_roomOptions.isEmpty || _propertyId == null || invalidDates) {
      if (mounted) {
        setState(() {
          _priceQuote = null;
          _isPricing = false;
          _priceError = invalidDates ? 'Choose a valid check-out date.' : null;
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
      builder: _roomDateTheme,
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
    final latestDate = DateUtils.addDaysToDate(now, 90);
    final picked = await showDateRangePicker(
      context: context,
      firstDate: now,
      lastDate: _checkOutDate.isAfter(latestDate) ? _checkOutDate : latestDate,
      initialDateRange: DateTimeRange(start: _checkInDate, end: _checkOutDate),
      builder: _roomDateTheme,
    );

    if (picked != null && mounted) {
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
      final hourly = _stayMode == 'HOURLY';
      final checkOut = hourly ? checkIn : dateFormat(_checkOutDate);
      final adultsPerRoom = (_adultsCount / _roomsCount).ceil();
      final controller = ref.read(hotelBookingControllerProvider.notifier);
      final quote = await controller.requestQuote(
        propertyId: _propertyId!,
        checkIn: checkIn,
        checkOut: checkOut,
        rooms: [QuoteRoomItem(roomTypeId: roomTypeId, ratePlanId: ratePlanId, count: _roomsCount, adults: adultsPerRoom)],
        stayMode: _stayMode,
        packHours: hourly ? _hourlyPackHours : null,
        checkInTime: hourly ? _hourlyCheckInTime : null,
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

  String _roomName(Map<String, dynamic> room) {
    final name = room['name']?.toString().trim() ?? '';
    if (name.isEmpty) return context.tr('Room');
    if (room['roomId'] == null ||
        RegExp(r'\broom\b', caseSensitive: false).hasMatch(name)) {
      return name;
    }
    return context.tr('Room {0}', {'0': name});
  }

  String _categoryFor(Map<String, dynamic> room) =>
      (room['categoryName'] ?? room['name'] ?? '').toString().trim();

  void _changeStay(VoidCallback update) {
    setState(update);
    unawaited(_refreshQuote());
  }

  void _selectRoom(int index) {
    if (_selectedRoomIndex != index) {
      _changeStay(() => _selectedRoomIndex = index);
    }
  }

  Future<void> _openRoom(int index) async {
    final room = _roomOptions[index];
    final selected = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => _HotelRoomDetailScreen(
          name: _roomName(room),
          room: room,
          rate: _roomRate(room),
          rateUnit: _roomRateUnit,
          total: index == _selectedRoomIndex ? _priceQuote?.grandTotal : null,
        ),
      ),
    );
    if (mounted && selected == true) _selectRoom(index);
  }

  num? _roomRate(Map<String, dynamic> room) =>
      _stayMode == 'HOURLY' ? _hourlyTariffRate : room['pricePerNight'] as num?;

  String get _roomRateUnit =>
      context.tr(_stayMode == 'HOURLY' ? 'per pack' : 'per night');

  String get _stayDatesLabel {
    final dates = MaterialLocalizations.of(context);
    final arrival = dates.formatShortMonthDay(_checkInDate);
    if (_stayMode == 'HOURLY') return '$arrival · $_hourlyCheckInTime';
    return '$arrival – ${dates.formatShortMonthDay(_checkOutDate)}';
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionControllerProvider).asData?.value;
    if (session != null &&
        _guestNameController.text.isEmpty &&
        _guestPhoneController.text.isEmpty) {
      _prefillGuestInfo();
    }

    final confirmed = _confirmedBooking != null;
    final checkout = _showCheckout && !confirmed;
    final title = confirmed
        ? context.tr('Booking')
        : checkout
        ? context.tr('Guest details')
        : context.tr('Select Room');
    final appearance = context.heyLane;
    final inset = _roomInset(context);
    return PopScope(
      canPop: !_isSubmitting && !checkout,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && checkout && !_isSubmitting) {
          setState(() => _showCheckout = false);
        }
      },
      child: Scaffold(
        backgroundColor: appearance.background,
        appBar: AppBar(
          backgroundColor: appearance.background,
          foregroundColor: appearance.text,
          surfaceTintColor: Colors.transparent,
          toolbarHeight: 64,
          leadingWidth: inset + 52,
          leading: Padding(
            padding: EdgeInsetsDirectional.fromSTEB(inset, 10, 8, 10),
            child: IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              onPressed: _isSubmitting
                  ? null
                  : () => Navigator.of(context).maybePop(),
              style: IconButton.styleFrom(
                backgroundColor: appearance.surface,
                foregroundColor: appearance.text,
                side: BorderSide(color: appearance.border),
              ),
              icon: const Icon(Icons.arrow_back_rounded),
            ),
          ),
          titleSpacing: 0,
          title: Padding(
            padding: EdgeInsetsDirectional.only(end: inset),
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: appearance.glassPillColors),
                borderRadius: BorderRadius.circular(32),
                border: Border.all(color: appearance.glassPillBorder),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 7,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: HeyLaneType.title3(color: appearance.text),
                          ),
                          Text(
                            widget.propertyName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.caption(
                              color: appearance.secondaryText,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.bed_outlined,
                      color: appearance.accent,
                      size: 21,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: SafeArea(
          top: false,
          child: _centerRoomContent(
            confirmed
                ? ListView(
                    padding: EdgeInsets.fromLTRB(inset, 8, inset, 24),
                    children: [_buildConfirmationCard()],
                  )
                : checkout
                ? ListView(
                    key: const ValueKey('hotel-checkout'),
                    padding: EdgeInsets.fromLTRB(inset, 8, inset, 24),
                    children: [_buildCheckout()],
                  )
                : _buildRoomBrowser(),
          ),
        ),
        bottomNavigationBar: !confirmed && !checkout && _roomOptions.isNotEmpty
            ? _buildRoomFooter()
            : null,
      ),
    );
  }

  Widget _buildRoomBrowser() {
    final appearance = context.heyLane;
    final inset = _roomInset(context);
    final categories = _roomOptions
        .map(_categoryFor)
        .where((name) => name.isNotEmpty)
        .toSet();
    final query = _roomSearchController.text.trim().toLowerCase();
    final visibleRooms = _roomOptions
        .asMap()
        .entries
        .where((entry) {
          final room = entry.value;
          final category = _categoryFor(room);
          if (_roomCategory != null && category != _roomCategory) return false;
          return '${_roomName(room)} $category ${room['bedType'] ?? ''}'
              .toLowerCase()
              .contains(query);
        })
        .toList(growable: false);

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 640
            ? 3
            : constraints.maxWidth >= 320
            ? 2
            : 1;
        return CustomScrollView(
          key: const PageStorageKey('hotel-room-browser'),
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          slivers: [
            SliverPadding(
              padding: EdgeInsets.fromLTRB(inset, 6, inset, 10),
              sliver: SliverList.list(
                children: [
                  _buildStayControls(),
                  if (_roomOptions.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    TextField(
                      key: const ValueKey('hotel-room-search'),
                      onChanged: (_) => setState(() {}),
                      controller: _roomSearchController,
                      style: HeyLaneType.body(color: appearance.text),
                      cursorColor: appearance.accent,
                      decoration: InputDecoration(
                        hintText: context.tr('Search rooms'),
                        hintStyle: HeyLaneType.body(color: appearance.muted),
                        prefixIcon: Icon(
                          Icons.search_rounded,
                          color: appearance.accent,
                        ),
                        filled: true,
                        fillColor: appearance.surface,
                        isDense: true,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide(color: appearance.border),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide(color: appearance.accent),
                        ),
                      ),
                    ),
                    if (categories.length > 1)
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.only(top: 8),
                        child: Row(
                          children: [
                            _roomFilter(null, context.tr('All rooms')),
                            for (final category in categories)
                              _roomFilter(category, category),
                          ],
                        ),
                      ),
                    const SizedBox(height: 12),
                    Text(
                      _roomCategory ?? context.tr('Rooms'),
                      style: HeyLaneType.title2(color: appearance.text),
                    ),
                  ],
                ],
              ),
            ),
            if (_isLoadingRooms)
              const SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.all(28),
                  child: Center(child: CircularProgressIndicator()),
                ),
              )
            else if (visibleRooms.isEmpty)
              SliverToBoxAdapter(child: _buildRoomEmptyState())
            else if (visibleRooms.length == 1)
              SliverPadding(
                padding: EdgeInsets.fromLTRB(inset, 0, inset, 20),
                sliver: SliverToBoxAdapter(
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 288),
                      child: _buildRoomTile(visibleRooms.single, wide: true),
                    ),
                  ),
                ),
              )
            else
              SliverPadding(
                padding: EdgeInsets.fromLTRB(inset, 0, inset, 20),
                sliver: SliverList.builder(
                  itemCount: (visibleRooms.length + columns - 1) ~/ columns,
                  itemBuilder: (context, row) => Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (var column = 0; column < columns; column++) ...[
                          if (column > 0) const SizedBox(width: 12),
                          Expanded(
                            child: row * columns + column < visibleRooms.length
                                ? _buildRoomTile(
                                    visibleRooms[row * columns + column],
                                    wide: columns == 1,
                                  )
                                : const SizedBox.shrink(),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildRoomEmptyState() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
      child: Column(
        children: [
          Text(
            _roomLoadFailed
                ? context.tr('Could not load rooms for this property.')
                : _roomOptions.isEmpty
                ? context.tr(
                    'No room categories published yet for this property.',
                  )
                : context.tr('No rooms match your search.'),
            textAlign: TextAlign.center,
            style: HeyLaneType.body(color: context.heyLane.muted),
          ),
          if (_roomLoadFailed)
            TextButton(
              onPressed: _fetchPropertyAndRooms,
              child: Text(context.tr('Retry')),
            )
          else if (_roomOptions.isNotEmpty)
            TextButton(
              onPressed: () {
                _roomSearchController.clear();
                setState(() => _roomCategory = null);
              },
              child: Text(context.tr('Clear filters')),
            ),
        ],
      ),
    );
  }

  Widget _roomFilter(String? category, String label) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: _roomChoice(
        label: label,
        selected: _roomCategory == category,
        onSelected: (_) => setState(() => _roomCategory = category),
      ),
    );
  }

  Widget _roomChoice({
    required String label,
    required bool selected,
    required ValueChanged<bool> onSelected,
  }) {
    final appearance = context.heyLane;
    return ChoiceChip(
      label: Text(label),
      labelStyle: HeyLaneType.caption(
        color: selected ? appearance.accent : appearance.secondaryText,
      ),
      selected: selected,
      selectedColor: appearance.selection,
      backgroundColor: appearance.surface,
      checkmarkColor: appearance.accent,
      side: BorderSide(color: selected ? appearance.accent : appearance.border),
      onSelected: onSelected,
    );
  }

  Widget _buildStayControls() {
    final appearance = context.heyLane;
    final hourly = _stayMode == 'HOURLY';
    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(color: appearance.border),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(10, 4, 10, 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_hourlyEnabled)
              Wrap(
                spacing: 8,
                children: [
                  _roomChoice(
                    label: context.tr('Overnight'),
                    selected: !hourly,
                    onSelected: (selected) {
                      if (!selected || !hourly) return;
                      _changeStay(() {
                        _stayMode = 'NIGHTLY';
                        if (_nights < 1) {
                          _checkOutDate = DateUtils.addDaysToDate(
                            _checkInDate,
                            1,
                          );
                        }
                      });
                    },
                  ),
                  _roomChoice(
                    label: context.tr('Hourly · {0}h', {'0': _hourlyPackHours}),
                    selected: hourly,
                    onSelected: (selected) {
                      if (selected && !hourly) {
                        _changeStay(() => _stayMode = 'HOURLY');
                      }
                    },
                  ),
                ],
              ),
            ListTile(
              dense: true,
              contentPadding: EdgeInsets.zero,
              leading: Icon(
                Icons.calendar_month_outlined,
                color: appearance.accent,
              ),
              title: Text(
                _stayDatesLabel,
                style: HeyLaneType.label(color: appearance.text),
              ),
              subtitle: Text(
                hourly
                    ? context.tr('{0}-hour stay', {'0': _hourlyPackHours})
                    : context.tr(_nights == 1 ? '{0} night' : '{0} nights', {
                        '0': _nights,
                      }),
                style: HeyLaneType.caption(color: appearance.muted),
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () =>
                  hourly ? _selectHourlyDate(context) : _selectDates(context),
            ),
            if (hourly)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (final slot in _hourlyTimeSlots())
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: _roomChoice(
                          label: slot,
                          selected: slot == _hourlyCheckInTime,
                          onSelected: (selected) {
                            if (selected && slot != _hourlyCheckInTime) {
                              _changeStay(() => _hourlyCheckInTime = slot);
                            }
                          },
                        ),
                      ),
                  ],
                ),
              ),
            Divider(height: 1, color: appearance.border),
            Wrap(
              spacing: 10,
              children: [
                _guestStepper('Adult', 'Adults', _adultsCount, 10, (value) {
                  _changeStay(() => _adultsCount = value);
                }),
                _guestStepper('Room', 'Rooms', _roomsCount, 5, (value) {
                  _changeStay(() => _roomsCount = value);
                }),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _guestStepper(
    String singular,
    String plural,
    int value,
    int maximum,
    ValueChanged<int> onChanged,
  ) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          color: context.heyLane.accent,
          tooltip: context.tr('Fewer {0}', {'0': context.tr(plural)}),
          icon: const Icon(Icons.remove_circle_outline_rounded, size: 20),
          onPressed: value > 1 ? () => onChanged(value - 1) : null,
        ),
        Text(
          '$value ${context.tr(value == 1 ? singular : plural)}',
          style: HeyLaneType.label(color: context.heyLane.text),
        ),
        IconButton(
          color: context.heyLane.accent,
          tooltip: context.tr('More {0}', {'0': context.tr(plural)}),
          icon: const Icon(Icons.add_circle_outline_rounded, size: 20),
          onPressed: value < maximum ? () => onChanged(value + 1) : null,
        ),
      ],
    );
  }

  Widget _buildRoomTile(
    MapEntry<int, Map<String, dynamic>> entry, {
    required bool wide,
  }) {
    final room = entry.value;
    return _HotelRoomTile(
      key: ValueKey('hotel-room-${room['roomId'] ?? room['id']}'),
      name: _roomName(room),
      room: room,
      wide: wide,
      selected: _selectedRoomIndex == entry.key,
      rate: _roomRate(room),
      rateUnit: _roomRateUnit,
      onOpen: () => _openRoom(entry.key),
      onSelect: () => _selectRoom(entry.key),
    );
  }

  Widget _buildRoomFooter() {
    final appearance = context.heyLane;
    return _RoomActionBar(
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  _roomName(_roomOptions[_selectedRoomIndex]),
                  style: HeyLaneType.label(color: appearance.text),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  _isPricing
                      ? context.tr('Checking price…')
                      : _priceQuote != null
                      ? context.tr('{0} total', {
                          '0': _formatMoney(_priceQuote!.grandTotal),
                        })
                      : _stayDatesLabel,
                  style: HeyLaneType.caption(color: appearance.muted),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          FilledButton.icon(
            onPressed: () {
              FocusScope.of(context).unfocus();
              setState(() => _showCheckout = true);
            },
            style: FilledButton.styleFrom(
              backgroundColor: _roomActionColor(appearance),
              foregroundColor: _roomActionText(appearance),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            ),
            icon: const Icon(Icons.arrow_forward_rounded, size: 18),
            iconAlignment: IconAlignment.end,
            label: Text(context.tr('Continue')),
          ),
        ],
      ),
    );
  }

  Widget _buildCheckout() {
    final appearance = context.heyLane;
    final stayGuests = context.tr('{0} adults · {1} rooms', {
      '0': _adultsCount,
      '1': _roomsCount,
    });
    final duration = _stayMode == 'HOURLY'
        ? '${_hourlyPackHours}h'
        : '$_nights ${_nights == 1 ? 'night' : 'nights'}';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ListTile(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          tileColor: appearance.surface,
          leading: Icon(Icons.bed_outlined, color: appearance.accent),
          title: Text(_roomName(_roomOptions[_selectedRoomIndex])),
          subtitle: Text('$_stayDatesLabel\n$stayGuests'),
          trailing: IconButton(
            tooltip: context.tr('Change room'),
            onPressed: _isSubmitting
                ? null
                : () => Navigator.of(context).maybePop(),
            icon: const Icon(Icons.edit_outlined),
          ),
        ),
        const SizedBox(height: 20),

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
            color: appearance.surfaceMuted,
            border: Border.all(color: appearance.border),
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Column(
            children: [
              if (_isPricing)
                Row(
                  children: [
                    SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: appearance.accent)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text('Checking room price…', style: HeyLaneType.body(color: appearance.secondaryText)),
                    ),
                  ],
                )
              else if (_priceError != null) ...[
                Text(_priceError!, style: HeyLaneType.body(color: Theme.of(context).colorScheme.error)),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(
                    onPressed: _refreshQuote,
                    style: OutlinedButton.styleFrom(foregroundColor: appearance.accent, side: BorderSide(color: appearance.accent)),
                    child: const Text('Retry Price Check'),
                  ),
                ),
              ] else ...[
                _priceLine(
                  '$_roomsCount ${_roomsCount == 1 ? 'room' : 'rooms'} × $duration',
                  _formatMoney(_priceQuote?.subtotal),
                ),
                if ((_priceQuote?.discountTotal ?? 0) > 0)
                  _priceLine('Promotional discount', '-${_formatMoney(_priceQuote!.discountTotal)}'),
                _priceLine('Taxes & GST', _formatMoney(_priceQuote?.taxTotal)),
                Divider(color: appearance.border, height: 22),
                _priceLine('Total payable', _formatMoney(_priceQuote?.grandTotal), total: true),
                if (_priceQuote != null)
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: Text(
                      _priceQuote!.paymentMode == 'PARTIAL_ADVANCE' ? 'Advance required' : 'Pay at check-in',
                      style: HeyLaneType.caption(color: appearance.muted),
                    ),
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
                  ? 'Reserve Hourly Room'
                  : 'Reserve Room',
          onPressed: (_isSubmitting || _isPricing || _priceQuote == null || _priceError != null) ? null : _confirmBooking,
        ),
      ],
    );
  }

  Widget _priceLine(String label, String value, {bool total = false}) {
    final appearance = context.heyLane;
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(label, style: HeyLaneType.body(color: appearance.secondaryText)),
          ),
          const SizedBox(width: 10),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: total
                  ? HeyLaneType.title3(color: appearance.accent)
                  : HeyLaneType.label(color: appearance.text),
            ),
          ),
        ],
      ),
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
          _buildReceiptRow('Room', _roomName(_roomOptions[_selectedRoomIndex])),
          _buildReceiptRow('Rooms', '$_roomsCount'),
          _buildReceiptRow('Check-in', _stayMode == 'HOURLY' ? '${_formatDate(_checkInDate)} · $_hourlyCheckInTime' : _formatDate(_checkInDate)),
          if (_stayMode == 'HOURLY')
            _buildReceiptRow('Stay duration', '$_hourlyPackHours hours')
          else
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
                _showCheckout = false;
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: Text(label, style: HeyLaneType.bodyS(color: context.heyLane.muted))),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: HeyLaneType.body(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600),
            ),
          ),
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
    final appearance = context.heyLane;
    return Container(
      constraints: const BoxConstraints(minWidth: 88, maxWidth: 118),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: appearance.surfaceMuted,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(_iconFor(label), size: 22, color: appearance.accent),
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

List<String> _roomPhotos(Map<String, dynamic> room) =>
    (room['images'] as List?)?.whereType<String>().toList() ?? const [];

List<String> _roomFacts(BuildContext context, Map<String, dynamic> room) {
  final bed = room['bedType']?.toString().trim() ?? '';
  final size = room['sizeSqft'];
  final guests = room['maxOccupancy'] ?? room['maxAdults'];
  return [
    if (bed.isNotEmpty) bed,
    if (size != null) context.tr('{0} sq ft', {'0': size}),
    if (guests != null) context.tr('Up to {0} guests', {'0': guests}),
  ];
}

class _HotelRoomTile extends StatelessWidget {
  const _HotelRoomTile({
    super.key,
    required this.name,
    required this.room,
    required this.wide,
    required this.selected,
    required this.rate,
    required this.rateUnit,
    required this.onOpen,
    required this.onSelect,
  });

  final String name;
  final Map<String, dynamic> room;
  final bool wide;
  final bool selected;
  final num? rate;
  final String rateUnit;
  final VoidCallback onOpen;
  final VoidCallback onSelect;

  @override
  Widget build(BuildContext context) {
    final photos = _roomPhotos(room);
    final appearance = context.heyLane;
    final category = room['categoryName']?.toString() ?? '';
    final facts = _roomFacts(context, room);
    return Material(
      color: appearance.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(
          color: selected ? appearance.accent : appearance.border,
        ),
      ),
      child: InkWell(
        onTap: onOpen,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: wide ? 1.8 : 1.22,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (photos.isNotEmpty)
                    HeyLaneNetworkImage(
                      url: photos.first,
                      fit: BoxFit.cover,
                      fallbackIcon: HeyLaneIconName.catStay,
                    )
                  else
                    ColoredBox(
                      color: appearance.surfaceMuted,
                      child: Icon(
                        Icons.bed_outlined,
                        size: 36,
                        color: appearance.muted,
                      ),
                    ),
                  Positioned(
                    right: 7,
                    bottom: 7,
                    child: IconButton.filled(
                      tooltip: selected
                          ? context.tr('Selected room')
                          : context.tr('Select {0}', {'0': name}),
                      onPressed: selected ? null : onSelect,
                      style: IconButton.styleFrom(
                        backgroundColor: appearance.surface,
                        foregroundColor: appearance.accent,
                        disabledBackgroundColor: _roomActionColor(appearance),
                        disabledForegroundColor: _roomActionText(appearance),
                        minimumSize: const Size.square(44),
                      ),
                      icon: Icon(
                        selected ? Icons.check_rounded : Icons.add_rounded,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 10, 10, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (category.isNotEmpty)
                    Text(
                      category,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.caption(color: appearance.muted),
                    ),
                  Text(
                    name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: HeyLaneType.title3(color: appearance.text),
                  ),
                  if (facts.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      facts.join(' · '),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.caption(color: appearance.muted),
                    ),
                  ],
                  const SizedBox(height: 8),
                  _RoomRate(rate: rate, unit: rateUnit),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoomRate extends StatelessWidget {
  const _RoomRate({required this.rate, required this.unit});

  final num? rate;
  final String unit;

  @override
  Widget build(BuildContext context) {
    final amount = rate;
    return Wrap(
      spacing: 5,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          amount == null ? context.tr('Request quote') : '₹${amount.round()}',
          style: HeyLaneType.label(color: context.heyLane.accent),
        ),
        if (amount != null)
          Text(unit, style: HeyLaneType.caption(color: context.heyLane.muted)),
      ],
    );
  }
}

class _RoomActionBar extends StatelessWidget {
  const _RoomActionBar({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final inset = _roomInset(context);
    return SafeArea(
      top: false,
      child: _centerRoomContent(
        Padding(
          padding: EdgeInsets.fromLTRB(inset, 4, inset, 8),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: appearance.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: appearance.border),
            ),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 6, 4),
              child: child,
            ),
          ),
        ),
      ),
    );
  }
}

class _HotelRoomDetailScreen extends StatelessWidget {
  const _HotelRoomDetailScreen({
    required this.name,
    required this.room,
    required this.rate,
    required this.rateUnit,
    required this.total,
  });

  final String name;
  final Map<String, dynamic> room;
  final num? rate;
  final String rateUnit;
  final num? total;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final inset = _roomInset(context);
    final amenities =
        (room['amenities'] as List?)?.whereType<String>() ?? const [];
    final description = room['description']?.toString().trim() ?? '';
    final category = room['categoryName']?.toString() ?? '';
    final facts = _roomFacts(context, room);
    return Scaffold(
      backgroundColor: appearance.background,
      appBar: AppBar(
        backgroundColor: appearance.background,
        foregroundColor: appearance.text,
        title: Text(context.tr('Room details')),
      ),
      body: SafeArea(
        top: false,
        child: _centerRoomContent(
          ListView(
            padding: EdgeInsets.fromLTRB(inset, 6, inset, 24),
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(24),
                child: HeyLaneImageGallery(
                  images: _roomPhotos(room),
                  height: (MediaQuery.sizeOf(context).width * 0.66).clamp(
                    180.0,
                    340.0,
                  ),
                  emptyIcon: Icons.bed_outlined,
                  fallbackIcon: HeyLaneIconName.catStay,
                ),
              ),
              const SizedBox(height: 18),
              if (category.isNotEmpty)
                Text(
                  category,
                  style: HeyLaneType.label(color: appearance.accent),
                ),
              Text(name, style: HeyLaneType.title1(color: appearance.text)),
              if (facts.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    for (final fact in facts)
                      Chip(
                        label: Text(fact),
                        labelStyle: HeyLaneType.caption(color: appearance.text),
                        backgroundColor: appearance.surfaceMuted,
                        side: BorderSide(color: appearance.border),
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
              ],
              if (description.isNotEmpty) ...[
                const SizedBox(height: 12),
                Text(
                  description,
                  style: HeyLaneType.body(color: appearance.secondaryText),
                ),
              ],
              if (room['roomId'] != null) ...[
                const SizedBox(height: 12),
                Text(
                  context.tr(
                    'The property assigns the room within this category.',
                  ),
                  style: HeyLaneType.caption(color: appearance.muted),
                ),
              ],
              if (amenities.isNotEmpty) ...[
                const SizedBox(height: 20),
                Text(
                  context.tr('Room Amenities'),
                  style: HeyLaneType.title3(color: appearance.text),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final amenity in amenities)
                      _AmenityIconTile(label: amenity),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
      bottomNavigationBar: _RoomActionBar(
        child: Row(
          children: [
            Expanded(
              flex: 3,
              child: total == null
                  ? _RoomRate(rate: rate, unit: rateUnit)
                  : Text(
                      context.tr('₹{0} total', {
                        '0': total!.toStringAsFixed(2),
                      }),
                      style: HeyLaneType.title3(color: appearance.accent),
                    ),
            ),
            const SizedBox(width: 12),
            Flexible(
              flex: 4,
              child: Align(
                alignment: AlignmentDirectional.centerEnd,
                heightFactor: 1,
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: _roomActionColor(appearance),
                    foregroundColor: _roomActionText(appearance),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  ),
                  onPressed: () => Navigator.of(context).pop(true),
                  child: Text(context.tr('Select this room'), textAlign: TextAlign.center),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
