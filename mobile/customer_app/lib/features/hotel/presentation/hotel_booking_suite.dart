import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'dart:async';
import 'package:intl/intl.dart';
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
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/shared/widgets/heylane_image_gallery.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';

const _roomContentWidth = 720.0;

typedef _RoomDetailSelection = ({
  Map<String, dynamic> room,
  Map<String, dynamic> bookingRules,
  String propertyId,
  String? propertyCheckIn,
  String? propertyCheckOut,
  bool hourlyEnabled,
  int packHours,
  double hourlyTariff,
  List<({int packHours, double tariffRate})> hourlyTiers,
  String? stayModeFilter,
  DateTime arrival,
  DateTime departure,
  String mode,
  String? startTime,
  int adults,
  int rooms,
  VoidCallback onBooked,
});

String _catalogMoney(num amount) => '₹${NumberFormat.decimalPattern('en_IN').format(amount)}';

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
  final bool saved;
  final Future<void> Function()? onShare;
  final Future<bool> Function()? onToggleSaved;
  final bool preferHourly;
  final String? stayModeFilter; // 'hourly' | 'full_day' | 'all' | null
  final int? selectedPackHours;
  final bool reserveTabBarSpace;
  final VoidCallback? onEnquire;
  final Map<String, dynamic> profilePolicies;
  final Map<String, dynamic> propertyVibe;
  final _RoomDetailSelection? _detail;

  const HotelBookingSuite({
    super.key,
    required this.businessId,
    this.branchId,
    required this.propertyName,
    this.address,
    this.phone,
    this.saved = false,
    this.onShare,
    this.onToggleSaved,
    this.preferHourly = false,
    this.stayModeFilter,
    this.selectedPackHours,
    this.reserveTabBarSpace = false,
    this.onEnquire,
    this.profilePolicies = const {},
    this.propertyVibe = const {},
  }) : _detail = null;

  const HotelBookingSuite._roomDetails({
    required this.businessId,
    required this.propertyName,
    required this.profilePolicies,
    required this.propertyVibe,
    required this.saved,
    required this.onToggleSaved,
    required this.reserveTabBarSpace,
    required _RoomDetailSelection detail,
  }) : _detail = detail,
       branchId = null,
       address = null,
       phone = null,
       preferHourly = false,
       stayModeFilter = null,
       selectedPackHours = null,
       onShare = null,
       onEnquire = null;

  @override
  ConsumerState<HotelBookingSuite> createState() => _HotelBookingSuiteState();
}

class _HotelBookingSuiteState extends ConsumerState<HotelBookingSuite> {
  DateTime _checkInDate = DateTime.now().add(const Duration(days: 1));
  DateTime _checkOutDate = DateTime.now().add(const Duration(days: 2));
  int _adultsCount = 2;
  int _roomsCount = 1;
  int _selectedRoomIndex = 0;
  String? _roomCategory;
  bool _showCheckout = false;
  late bool _saved = widget.saved;

  final TextEditingController _guestNameController = TextEditingController();
  final TextEditingController _guestPhoneController = TextEditingController();
  final TextEditingController _guestEmailController = TextEditingController();
  final TextEditingController _requestsController = TextEditingController();
  final TextEditingController _roomSearchController = TextEditingController();
  final ScrollController _roomsScrollController = ScrollController();
  final GlobalKey _detailStayAnchor = GlobalKey();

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
  bool _didLoadStayModes = false;
  int _hourlyPackHours = 3;
  double _hourlyTariffRate = 0;
  List<({int packHours, double tariffRate})> _hourlyTiers = const [];

  String? get _effectiveStayModeFilter =>
      widget._detail != null ? widget._detail!.stayModeFilter : widget.stayModeFilter;

  bool get _isHourlyOnlyMode => _effectiveStayModeFilter == 'hourly';
  bool get _isFullDayOnlyMode => _effectiveStayModeFilter == 'full_day';
  String? _propertyCheckIn;
  String? _propertyCheckOut;
  List<String> _propertyAmenities = const [];
  Map<String, dynamic> _bookingRules = const {};
  List<String> _availableHourlyStarts = const [];
  String _stayMode = 'NIGHTLY'; // 'NIGHTLY' | 'HOURLY'
  String? _hourlyCheckInTime;

  @override
  void initState() {
    super.initState();
    _prefillGuestInfo();
    final detail = widget._detail;
    if (detail == null) {
      _fetchPropertyAndRooms();
    } else {
      _roomOptions = [detail.room];
      _bookingRules = detail.bookingRules;
      _propertyId = detail.propertyId;
      _propertyCheckIn = detail.propertyCheckIn;
      _propertyCheckOut = detail.propertyCheckOut;
      _hourlyEnabled = detail.hourlyEnabled;
      _hourlyTiers = detail.hourlyTiers;
      _hourlyPackHours = const [3, 6, 12].contains(detail.packHours) ? detail.packHours : 3;
      _hourlyTariffRate = detail.hourlyTariff;
      _checkInDate = detail.arrival;
      _checkOutDate = detail.departure;
      _stayMode = detail.stayModeFilter == 'hourly'
          ? 'HOURLY'
          : detail.stayModeFilter == 'full_day'
              ? 'NIGHTLY'
              : detail.mode;
      _hourlyCheckInTime = detail.startTime;
      _adultsCount = detail.adults;
      _roomsCount = detail.rooms;
      _isLoadingRooms = false;
      unawaited(_refreshQuote());
    }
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
    _roomsScrollController.dispose();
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
          _propertyCheckIn = matched['checkInTime'] as String?;
          _propertyCheckOut = matched['checkOutTime'] as String?;
          final rules = matched['bookingRules'] is Map ? matched['bookingRules'] as Map : matched;
          final policies = matched['policies'];
          _bookingRules = {
            for (final key in ['coupleFriendly', 'petPolicy', 'localIdAllowed', 'minGuestAge', 'houseRules'])
              key: rules[key],
            'cancellation': rules['cancellation'] ?? (policies is List ? policies : const [])
                .whereType<Map>().where((policy) => policy['isActive'] == true)
                .map((policy) => policy['cancellation']).firstOrNull,
          };
          _propertyAmenities = (matched['amenities'] as List? ?? const [])
              .whereType<Map>()
              .map((amenity) => (amenity['amenity'] as Map?)?['name'])
              .whereType<String>()
              .where((name) => name.trim().isNotEmpty)
              .toSet()
              .toList();
          final hourlyRaw = matched['hourlyStayConfigs'] is List ? matched['hourlyStayConfigs'] as List : const [];
          final enabledHourly = hourlyRaw
              .whereType<Map>()
              .cast<Map>()
              .where((h) => h['enabled'] == true)
              .map((h) {
                final hrs = (h['packHours'] as num?)?.toInt() ?? 0;
                final rate = double.tryParse(h['tariffRate']?.toString() ?? '0') ?? 0;
                return (packHours: hrs, tariffRate: rate);
              })
              .where((t) => const [3, 6, 12].contains(t.packHours) && t.tariffRate > 0)
              .toList()
            ..sort((a, b) => a.packHours.compareTo(b.packHours));
          if (enabledHourly.isNotEmpty) {
            _hourlyEnabled = true;
            _hourlyTiers = enabledHourly;
            final preferredTier = widget.selectedPackHours != null
                ? enabledHourly.where((t) => t.packHours == widget.selectedPackHours).firstOrNull
                : null;
            final activeTier = preferredTier ?? enabledHourly.first;
            _hourlyPackHours = activeTier.packHours;
            _hourlyTariffRate = activeTier.tariffRate;
            if (_isFullDayOnlyMode) {
              _stayMode = 'NIGHTLY';
            } else if ((_isHourlyOnlyMode || widget.preferHourly) && !_didLoadStayModes) {
              _stayMode = 'HOURLY';
            }
          } else {
            _hourlyEnabled = false;
            _hourlyTiers = const [];
            _stayMode = 'NIGHTLY';
          }
          _didLoadStayModes = true;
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
              final individualRooms = (rt['rooms'] is List ? rt['rooms'] as List : const [])
                  .whereType<Map>()
                  .where((room) => room['status']?.toString().toUpperCase() != 'INACTIVE')
                  .toList();

              final mealPlan = nestedPlan is Map ? nestedPlan['mealPlan'] : rt['mealPlan'];
              final commonRoomFields = <String, dynamic>{
                'bedType': rt['bedType'] ?? '',
                'sizeSqft': rt['sizeSqft'],
                'view': rt['view'],
                'smoking': rt['smoking'],
                'baseOccupancy': rt['baseOccupancy'],
                'maxAdults': rt['maxAdults'],
                'maxChildren': rt['maxChildren'],
                'maxOccupancy': rt['maxOccupancy'],
                'pricePerNight': price,
                'mealPlan': mealPlan,
                'extraAdultCharge': rt['extraAdultCharge'],
                'extraMattressCharge': rt['extraMattressCharge'],
                'freeChildAgeCutoff': rt['freeChildAgeCutoff'],
                'earlyCheckInFee': rt['earlyCheckInFee'],
                'lateCheckOutFee': rt['lateCheckOutFee'],
                'feeType': rt['feeType'],
              };

              if (individualRooms.isNotEmpty) {
                for (final room in individualRooms) {
                  final roomMedia = room['mediaAssets'] is List
                      ? parseImages(room['mediaAssets'] as List)
                      : const <String>[];
                  final roomOwnAmenities = room['amenities'] is List
                      ? parseAmenities(room['amenities'] as List)
                      : const <String>[];
                  final roomNum = room['number']?.toString().trim() ?? '';
                  final catName = (rt['name'] ?? '').toString().trim();
                  expanded.add({
                    'id': rt['id'],
                    'roomId': room['id'],
                    'roomNumber': roomNum,
                    'floor': room['floor'],
                    'categoryName': catName,
                    'ratePlanId': ratePlanId,
                    'name': roomNum.isNotEmpty ? 'Room $roomNum' : catName,
                    'description': '',
                    ...commonRoomFields,
                    'images': roomMedia.isNotEmpty ? roomMedia : categoryImages,
                    'amenities': {...roomOwnAmenities, ...categoryAmenities}.toList(),
                  });
                }
              } else {
                final catName = (rt['name'] ?? '').toString().trim();
                expanded.add({
                  'id': rt['id'],
                  'categoryName': catName,
                  'ratePlanId': ratePlanId,
                  'name': catName,
                  'description': '',
                  ...commonRoomFields,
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

  String _formatMoney(num? value) => value == null ? '—' : _catalogMoney(value);

  Future<void> _refreshQuote({bool refreshTimes = true}) async {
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
      if (hourly && refreshTimes) _availableHourlyStarts = const [];
    });
    try {
      final adultsPerRoom = (_adultsCount / _roomsCount).ceil();
      final repository = ref.read(hotelRepositoryProvider);
      final checkIn = _checkInDate.toIso8601String().substring(0, 10);
      if (hourly && refreshTimes) {
        final slots = await repository.getHourlyStartTimes(
          propertyId: _propertyId!,
          roomTypeId: roomTypeId,
          checkIn: checkIn,
          roomCount: _roomsCount,
          packHours: _hourlyPackHours,
        );
        if (!mounted || requestVersion != _quoteRequestVersion) return;
        if (slots.isEmpty) {
          setState(() {
            _availableHourlyStarts = const [];
            _hourlyCheckInTime = null;
            _isPricing = false;
            _priceError = 'No hourly times are available for this room category and date.';
          });
          return;
        }
        final resolvedTime = slots.contains(_hourlyCheckInTime)
            ? _hourlyCheckInTime!
            : slots.first;
        setState(() {
          _availableHourlyStarts = slots;
          _hourlyCheckInTime = resolvedTime;
        });
      }
      final quote = await repository.getQuote(
        propertyId: _propertyId!,
        checkIn: checkIn,
        checkOut: hourly
            ? checkIn
            : _checkOutDate.toIso8601String().substring(0, 10),
        rooms: [QuoteRoomItem(roomTypeId: roomTypeId, ratePlanId: ratePlanId, count: _roomsCount, adults: adultsPerRoom)],
        stayMode: _stayMode,
        packHours: hourly ? _hourlyPackHours : null,
        checkInTime: hourly ? _hourlyCheckInTime : null,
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
        _priceError = hourly
            ? 'Could not confirm hourly availability or price. Refresh times or choose another date.'
            : 'Date-specific pricing is unavailable. Retry the price check before booking.';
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
      setState(() {
        _checkInDate = picked;
        _hourlyCheckInTime = null;
        if (_nights == 0) _checkOutDate = DateUtils.addDaysToDate(picked, 1);
      });
      unawaited(_refreshQuote());
    }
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
        _hourlyCheckInTime = null;
      });
      await _refreshQuote();
    }
  }

  Future<void> _confirmBooking() async {
    final displayedQuote = _priceQuote;
    if (displayedQuote == null || _isSubmitting) return;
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
      if (!mounted) return;
      if (quote.grandTotal != displayedQuote.grandTotal ||
          quote.paymentMode != displayedQuote.paymentMode ||
          quote.advanceAmount != displayedQuote.advanceAmount ||
          quote.hourlyCheckOutLocal != displayedQuote.hourlyCheckOutLocal) {
        setState(() {
          _priceQuote = quote;
          _isSubmitting = false;
        });
        _showToast('The booking quote changed. Review the updated details before reserving.');
        return;
      }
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
      widget._detail?.onBooked();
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

  void _scrollToStay() {
    if (widget._detail != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final anchor = _detailStayAnchor.currentContext;
        if (anchor != null) {
          Scrollable.ensureVisible(
            anchor,
            duration: const Duration(milliseconds: 240),
            curve: Curves.easeOut,
          );
        } else if (_roomsScrollController.hasClients) {
          _roomsScrollController.animateTo(0, duration: const Duration(milliseconds: 240), curve: Curves.easeOut);
        }
      });
    } else if (_roomsScrollController.hasClients) {
      _roomsScrollController.animateTo(0, duration: const Duration(milliseconds: 240), curve: Curves.easeOut);
    }
  }

  void _backToRooms() {
    setState(() => _showCheckout = false);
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
    final propertyId = _propertyId;
    if (propertyId == null) return;
    var booked = false;
    await Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => HotelBookingSuite._roomDetails(
          businessId: widget.businessId,
          propertyName: widget.propertyName,
          profilePolicies: widget.profilePolicies,
          propertyVibe: widget.propertyVibe,
          reserveTabBarSpace: widget.reserveTabBarSpace,
          saved: _saved,
          onToggleSaved: widget.onToggleSaved == null ? null : () async {
            final saved = await widget.onToggleSaved!();
            if (mounted) setState(() => _saved = saved);
            return saved;
          },
          detail: (
            room: room, bookingRules: _bookingRules, propertyId: propertyId,
            propertyCheckIn: _propertyCheckIn, propertyCheckOut: _propertyCheckOut,
            hourlyEnabled: _hourlyEnabled, packHours: _hourlyPackHours, hourlyTariff: _hourlyTariffRate,
            hourlyTiers: _hourlyTiers, stayModeFilter: _effectiveStayModeFilter,
            arrival: _checkInDate, departure: _checkOutDate, mode: _stayMode,
            startTime: _hourlyCheckInTime, adults: _adultsCount, rooms: _roomsCount,
            onBooked: () => booked = true,
          ),
        ),
      ),
    );
    if (mounted && booked) unawaited(_refreshQuote());
  }

  String get _stayDatesLabel {
    final dates = MaterialLocalizations.of(context);
    final arrival = dates.formatShortMonthDay(_checkInDate);
    if (_stayMode == 'HOURLY') {
      return _hourlyCheckInTime == null ? arrival : '$arrival · $_hourlyCheckInTime';
    }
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
        : context.tr('Room Details');
    final roomDetails = widget._detail != null;
    final appearance = context.heyLane;
    final inset = _roomInset(context);
    final page = PopScope(
      canPop: !_isSubmitting && !checkout,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && checkout && !_isSubmitting) {
          _backToRooms();
        }
      },
      child: Scaffold(
        backgroundColor: appearance.background,
        appBar: AppBar(
          backgroundColor: appearance.background,
          foregroundColor: appearance.text,
          surfaceTintColor: Colors.transparent,
          toolbarHeight: 68,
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
          title: !confirmed && !checkout ? Padding(
            padding: const EdgeInsetsDirectional.only(end: 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(roomDetails ? title : context.tr('Rooms'), style: HeyLaneType.title3(color: appearance.text), maxLines: 1, overflow: TextOverflow.ellipsis),
                if (roomDetails)
                  Text(widget.propertyName, style: HeyLaneType.caption(color: appearance.muted), maxLines: 1, overflow: TextOverflow.ellipsis)
                else
                  Text(widget.propertyName, style: HeyLaneType.caption(color: appearance.muted), maxLines: 1, overflow: TextOverflow.ellipsis),
              ],
            ),
          ) : Padding(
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
          actions: !confirmed && !checkout ? [
            if (widget.onShare != null)
              Padding(
                padding: EdgeInsetsDirectional.only(start: 4, end: inset),
                child: IconButton.filledTonal(
                  tooltip: context.tr('Share'),
                  style: IconButton.styleFrom(backgroundColor: appearance.surface, foregroundColor: appearance.accent, side: BorderSide(color: appearance.border)),
                  icon: const Icon(Icons.share_outlined),
                  onPressed: widget.onShare,
                ),
              ),
          ] : null,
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
                : roomDetails ? _buildRoomDetails() : _buildRoomBrowser(),
          ),
        ),
        bottomNavigationBar: !confirmed && !checkout && _roomOptions.isNotEmpty
            ? _buildRoomFooter(roomDetails: roomDetails)
            : null,
      ),
    );
    if (!widget.reserveTabBarSpace || TabContentViewport.contains(context)) return page;

    final safeBottom = MediaQuery.viewPaddingOf(context).bottom;
    return ColoredBox(
      color: appearance.background,
      child: Padding(
        padding: EdgeInsets.only(
          bottom: HeyLaneSpacing.tabBarHeight + HeyLaneSpacing.tabBarInsetBottom +
              (safeBottom > 0 ? safeBottom : 8) + 8,
        ),
        child: MediaQuery.removePadding(context: context, removeBottom: true, child: page),
      ),
    );
  }

  Widget _buildRoomDetails() {
    final appearance = context.heyLane;
    final room = _roomOptions.single;
    final photos = _roomPhotos(room);
    final amenities = (room['amenities'] as List).whereType<String>();
    final capacity = room['maxOccupancy'] ?? room['maxAdults'];
    final bed = room['bedType']?.toString().trim() ?? '';
    final size = room['sizeSqft'];
    final facts = <(IconData, String)>[
      if (capacity != null) (Icons.people_outline_rounded, context.tr('Up to {0} guests', {'0': capacity})),
      if (bed.isNotEmpty) (Icons.bed_outlined, bed),
      if (size != null) (Icons.square_foot_rounded, context.tr('{0} sq ft', {'0': size})),
    ];
    final description = room['description'] as String;
    final score = double.tryParse(widget.propertyVibe['overallScore']?.toString() ?? '');
    final reviews = int.tryParse(widget.propertyVibe['totalReviews']?.toString() ?? '') ?? 0;
    final inset = _roomInset(context);

    return ListView(
      key: const ValueKey('hotel-room-details'),
      controller: _roomsScrollController,
      padding: EdgeInsets.fromLTRB(inset, 4, inset, 20),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: HeyLaneImageGallery(
            images: photos,
            height: (MediaQuery.sizeOf(context).width * 0.48).clamp(155.0, 300.0),
            emptyIcon: Icons.bed_outlined,
            fallbackIcon: HeyLaneIconName.catStay,
            showPhotoCount: true,
            onOpenPhoto: (index) => _openRoomPhotos(photos, index),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_roomName(room), style: HeyLaneType.title1(color: appearance.text)),
                if (facts.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Wrap(spacing: 10, runSpacing: 4, children: [
                    for (final (icon, label) in facts)
                      Row(mainAxisSize: MainAxisSize.min, children: [
                        Icon(icon, color: appearance.accent, size: 15),
                        const SizedBox(width: 4),
                        Flexible(child: Text(label, style: HeyLaneType.bodyS(color: appearance.secondaryText))),
                      ]),
                  ]),
                ],
              ],
            )),
            if (score != null && score.isFinite && score > 0 && reviews > 0)
              Padding(
                padding: const EdgeInsetsDirectional.only(start: 8),
                child: _detailPanel(Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
                  child: Column(
                    children: [
                      Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.star_rounded, size: 17, color: Color(0xFFF2A900)),
                        Text(score.toStringAsFixed(1), style: HeyLaneType.label(color: appearance.text)),
                      ]),
                      Text(context.tr('{0} hotel reviews', {'0': reviews}), style: HeyLaneType.caption(color: appearance.muted)),
                    ],
                  ),
                )),
              ),
          ],
        ),
        if (description.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(description, style: HeyLaneType.body(color: appearance.secondaryText)),
        ],
        const SizedBox(height: 16),
        _buildStayControls(roomDetails: true),
        if (amenities.isNotEmpty) ...[
          const SizedBox(height: 16),
          _detailPanel(Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('Room Amenities'), style: HeyLaneType.title3(color: appearance.text)),
                const SizedBox(height: 8),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final scaler = MediaQuery.textScalerOf(context);
                    final columns = ((constraints.maxWidth + 6) / (scaler.scale(88) + 6))
                        .floor()
                        .clamp(1, 5);
                    return GridView.count(
                      padding: EdgeInsets.zero,
                      primary: false,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: columns,
                      mainAxisExtent: 44 + scaler.scale(36),
                      crossAxisSpacing: 6,
                      mainAxisSpacing: 6,
                      children: [for (final amenity in amenities) _AmenityIconTile(label: amenity)],
                    );
                  },
                ),
              ],
            ),
          )),
        ],
        const SizedBox(height: 14),
        _buildRoomExtraSection(room),
        const SizedBox(height: 14),
        _buildRoomPolicies(),
      ],
    );
  }

  Future<void> _openRoomPhotos(List<String> photos, int index) {
    return Navigator.of(context, rootNavigator: true).push<void>(MaterialPageRoute(builder: (context) => Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: Text(context.tr('Room photos')),
      ),
      body: SafeArea(child: LayoutBuilder(builder: (context, size) => HeyLaneImageGallery(
        images: photos,
        height: size.maxHeight,
        initialIndex: index,
        showPhotoCount: true,
        fit: BoxFit.contain,
      ))),
    )));
  }

  Widget _detailPanel(Widget child) => DecoratedBox(
    decoration: BoxDecoration(
      color: context.heyLane.surface,
      border: Border.all(color: context.heyLane.border),
      borderRadius: BorderRadius.circular(15),
    ),
    child: child,
  );

  String _formatMealPlan(Object? raw) {
    final value = raw?.toString().trim().toUpperCase() ?? '';
    return switch (value) {
      'ROOM_ONLY' => context.tr('Room Only'),
      'BREAKFAST' || 'BB' => context.tr('Breakfast Included'),
      'HALF_BOARD' || 'HB' => context.tr('Breakfast & Dinner'),
      'FULL_BOARD' || 'FB' => context.tr('All Meals Included'),
      _ => value.isEmpty ? '' : value.replaceAll('_', ' '),
    };
  }

  String _formatFeeValue(num? value, String? feeType) {
    if (value == null || value <= 0) return '';
    if (feeType?.toUpperCase() == 'PERCENT') {
      final pct = value % 1 == 0 ? value.toInt().toString() : value.toStringAsFixed(1);
      return '$pct%';
    }
    return _catalogMoney(value);
  }

  Widget _buildRoomExtraSection(Map<String, dynamic> room) {
    final appearance = context.heyLane;
    final category = room['categoryName']?.toString().trim() ?? '';
    final floor = room['floor']?.toString().trim() ?? '';
    final view = room['view']?.toString().trim() ?? '';
    final mealPlan = _formatMealPlan(room['mealPlan']);
    final smoking = room['smoking'];
    final baseOcc = room['baseOccupancy'] as num?;
    final maxAdults = room['maxAdults'] as num?;
    final maxChildren = room['maxChildren'] as num?;
    final extraAdult = room['extraAdultCharge'] as num?;
    final extraMattress = room['extraMattressCharge'] as num?;
    final freeChildAge = room['freeChildAgeCutoff'] as num?;
    final earlyFee = room['earlyCheckInFee'] as num?;
    final lateFee = room['lateCheckOutFee'] as num?;
    final feeType = room['feeType']?.toString();

    final rows = <(IconData, String, String)>[
      if (category.isNotEmpty)
        (Icons.category_outlined, context.tr('Room Category'), category),
      if (floor.isNotEmpty)
        (Icons.layers_outlined, context.tr('Floor'), floor),
      if (view.isNotEmpty)
        (Icons.balcony_outlined, context.tr('Room View'), view),
      if (mealPlan.isNotEmpty)
        (Icons.restaurant_outlined, context.tr('Meal Plan'), mealPlan),
      if (smoking is bool)
        (
          smoking ? Icons.smoking_rooms_outlined : Icons.smoke_free_rounded,
          context.tr('Smoking Policy'),
          context.tr(smoking ? 'Smoking Allowed' : 'Non-Smoking Room'),
        ),
      if (baseOcc != null || maxAdults != null || maxChildren != null)
        (
          Icons.groups_outlined,
          context.tr('Guest Capacity'),
          [
            if (baseOcc != null) context.tr('Base: {0}', {'0': baseOcc.toInt()}),
            if (maxAdults != null) context.tr('Max Adults: {0}', {'0': maxAdults.toInt()}),
            if (maxChildren != null && maxChildren > 0) context.tr('Max Children: {0}', {'0': maxChildren.toInt()}),
          ].join(' · '),
        ),
      if (extraAdult != null && extraAdult > 0)
        (Icons.person_add_alt_1_outlined, context.tr('Extra Adult Charge'), '${_catalogMoney(extraAdult)} / ${context.tr('night')}'),
      if (extraMattress != null && extraMattress > 0)
        (Icons.single_bed_outlined, context.tr('Extra Mattress / Bed'), '${_catalogMoney(extraMattress)} / ${context.tr('night')}'),
      if (freeChildAge != null && freeChildAge > 0)
        (Icons.child_care_outlined, context.tr('Child Policy'), context.tr('Children up to {0} yrs stay free', {'0': freeChildAge.toInt()})),
      if ((earlyFee != null && earlyFee > 0) || (lateFee != null && lateFee > 0))
        (
          Icons.schedule_outlined,
          context.tr('Early Check-In / Late Check-Out'),
          [
            if (earlyFee != null && earlyFee > 0) '${context.tr('Early Check-In')}: ${_formatFeeValue(earlyFee, feeType)}',
            if (lateFee != null && lateFee > 0) '${context.tr('Late Check-Out')}: ${_formatFeeValue(lateFee, feeType)}',
          ].join('\n'),
        ),
    ];

    if (rows.isEmpty) return const SizedBox.shrink();

    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(15),
        side: BorderSide(color: appearance.border),
      ),
      child: ExpansionTile(
        initiallyExpanded: true,
        tilePadding: const EdgeInsets.symmetric(horizontal: 11),
        shape: const Border(),
        collapsedShape: const Border(),
        leading: Icon(Icons.info_outline_rounded, color: appearance.accent),
        title: Text(context.tr('Extra Details & Add-Ons'), style: HeyLaneType.title3(color: appearance.text)),
        children: [
          for (final (icon, title, value) in rows) ...[
            Divider(height: 1, indent: 11, endIndent: 11, color: appearance.border),
            ListTile(
              dense: true,
              leading: Icon(icon, size: 19, color: appearance.accent),
              title: Text(title, style: HeyLaneType.label(color: appearance.text)),
              subtitle: Text(value, style: HeyLaneType.bodyS(color: appearance.secondaryText)),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildRoomPolicies() {
    final appearance = context.heyLane;
    final profile = widget.profilePolicies;
    String policyText(Object? value) => switch (value) {
      String text => text.trim(),
      List values => values.whereType<String>().map((value) => value.trim()).where((value) => value.isNotEmpty).join('\n'),
      _ => '',
    };
    final rawCancellation = _bookingRules['cancellation'];
    final cancellation = rawCancellation is Map ? rawCancellation : null;
    final freeUntil = cancellation?['freeUntilHours'];
    final cancellationText = cancellation?['nonRefundable'] == true ? context.tr('Non-refundable')
        : freeUntil is num && freeUntil > 0
        ? context.tr('Free cancellation up to {0} hours before check-in', {'0': freeUntil})
        : policyText(profile['cancellationPolicy']);
    final pet = policyText(_bookingRules['petPolicy']);
    final age = _bookingRules['minGuestAge'];
    final houseRules = policyText(_bookingRules['houseRules']);
    final guestRules = [
      if (age is num && age > 0) context.tr('Minimum guest age: {0}', {'0': age}),
      if (policyText(profile['idRequirement']).isNotEmpty) policyText(profile['idRequirement'])
      else if (_bookingRules['localIdAllowed'] case final bool allowed)
        context.tr(allowed ? 'Local ID accepted' : 'Local ID not accepted'),
    ].join('\n');
    final customPolicies = profile['customPolicies'];
    final custom = (customPolicies is List ? customPolicies : const []).whereType<Map>();
    final rows = <(IconData, String, String)>[
      if (_bookingRules['coupleFriendly'] case final bool allowed)
        (Icons.favorite_border_rounded, context.tr('Couple-Friendly'), context.tr(allowed ? 'Allowed' : 'Not allowed')),
      if (pet.isNotEmpty) (Icons.pets_outlined, context.tr('Pet Policy'), pet),
      if (_propertyCheckIn != null && _propertyCheckOut != null)
        (Icons.event_outlined, context.tr('Check-In / Check-Out'), context.tr('Check-in: {0}\nCheck-out: {1}', {'0': _propertyCheckIn, '1': _propertyCheckOut})),
      if (cancellationText.isNotEmpty) (Icons.event_busy_outlined, context.tr('Cancellation Policy'), cancellationText),
      if (guestRules.isNotEmpty) (Icons.people_outline, context.tr('Guest Rules'), guestRules),
      if (houseRules.isNotEmpty || policyText(profile['houseRules']).isNotEmpty)
        (Icons.home_outlined, context.tr('House Rules'), houseRules.isEmpty ? policyText(profile['houseRules']) : houseRules),
      for (final policy in custom)
        if (policyText(policy['title']).isNotEmpty && policyText(policy['description'] ?? policy['body']).isNotEmpty)
          (Icons.rule_outlined, policyText(policy['title']), policyText(policy['description'] ?? policy['body'])),
    ];
    if (rows.isEmpty) return const SizedBox.shrink();

    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15), side: BorderSide(color: appearance.border)),
      child: ExpansionTile(
        initiallyExpanded: true,
        tilePadding: const EdgeInsets.symmetric(horizontal: 11),
        shape: const Border(),
        collapsedShape: const Border(),
        leading: Icon(Icons.description_outlined, color: appearance.accent),
        title: Text(context.tr('Rules & Policies'), style: HeyLaneType.title3(color: appearance.text)),
        children: [
          for (final (icon, title, value) in rows) ...[
            Divider(height: 1, indent: 11, endIndent: 11, color: appearance.border),
            ListTile(
              dense: true,
              visualDensity: VisualDensity.compact,
              contentPadding: const EdgeInsets.symmetric(horizontal: 11),
              leading: Icon(icon, size: 19, color: appearance.accent),
              title: Row(children: [
                Expanded(child: Text(title, style: HeyLaneType.label(color: appearance.text))),
                const SizedBox(width: 8),
                Expanded(child: Text(value, maxLines: 2, overflow: TextOverflow.ellipsis, style: HeyLaneType.caption(color: appearance.secondaryText))),
              ]),
              trailing: Icon(Icons.chevron_right_rounded, color: appearance.accent),
              onTap: () => showDialog<void>(context: context, builder: (context) => AlertDialog(
                title: Text(title),
                content: SingleChildScrollView(child: Text(value)),
                actions: [TextButton(onPressed: () => Navigator.pop(context), child: Text(context.tr('Close')))],
              )),
            ),
          ],
        ],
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

    return CustomScrollView(
          controller: _roomsScrollController,
          primary: false,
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
            else ...[
              SliverPadding(
                padding: EdgeInsets.fromLTRB(inset, 0, inset, 12),
                sliver: SliverList.builder(
                  itemCount: visibleRooms.length,
                  itemBuilder: (context, index) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _buildRoomTile(visibleRooms[index]),
                  ),
                ),
              ),
              if (_propertyAmenities.isNotEmpty)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(inset, 0, inset, 18),
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: appearance.selection,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          children: [
                            for (final name in _propertyAmenities)
                              Padding(
                                padding: const EdgeInsets.only(right: 14),
                                child: Row(children: [
                                  Icon(_AmenityIconTile._iconFor(name), size: 18, color: appearance.accent),
                                  const SizedBox(width: 5),
                                  Text(name, style: HeyLaneType.label(color: appearance.text)),
                                ]),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ],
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
      labelStyle: HeyLaneType.bodyS(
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

  Widget _buildStayControls({bool roomDetails = false}) {
    final appearance = context.heyLane;
    final hourly = _stayMode == 'HOURLY';
    final dates = MaterialLocalizations.of(context);
    final fullDayHours = _propertyCheckIn != null && _propertyCheckOut != null
        ? '${_propertyCheckIn!} in · ${_propertyCheckOut!} out'
        : context.tr('Choose check-in and checkout');

    return Column(
      key: roomDetails ? _detailStayAnchor : null,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(child: Text(context.tr(roomDetails ? 'Choose Your Stay' : 'Select Your Stay'), style: HeyLaneType.title2(color: appearance.text))),
          ],
        ),
        if (roomDetails && !_isHourlyOnlyMode && !_isFullDayOnlyMode) ...[
          const SizedBox(height: 10),
          Row(
            children: [
              if (_hourlyEnabled || widget.preferHourly || roomDetails) ...[
                Expanded(child: _stayOption(
                  title: context.tr('Hourly Stay'),
                  subtitle: _hourlyEnabled
                      ? context.tr('{0}-hour stay', {'0': _hourlyPackHours})
                      : context.tr('Unavailable at this hotel'),
                  icon: Icons.schedule_rounded,
                  selected: hourly,
                  onTap: !_hourlyEnabled ? null : () {
                    if (!hourly) _changeStay(() => _stayMode = 'HOURLY');
                  },
                )),
                const SizedBox(width: 8),
              ],
              Expanded(child: _stayOption(
                title: context.tr('Full Day Stay'),
                subtitle: fullDayHours,
                icon: Icons.event_outlined,
                selected: !hourly,
                onTap: () {
                  if (hourly) {
                    _changeStay(() {
                      _stayMode = 'NIGHTLY';
                      if (_nights < 1) {
                        _checkOutDate = DateUtils.addDaysToDate(_checkInDate, 1);
                      }
                    });
                  }
                },
              )),
            ],
          ),
        ],
        if (hourly && _hourlyTiers.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text(
            context.tr('Choose stay duration'),
            style: HeyLaneType.label(color: appearance.text),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (var i = 0; i < _hourlyTiers.length; i++) ...[
                if (i > 0) const SizedBox(width: 8),
                Expanded(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: () {
                      final tier = _hourlyTiers[i];
                      if (_hourlyPackHours == tier.packHours) return;
                      _changeStay(() {
                        _hourlyPackHours = tier.packHours;
                        _hourlyTariffRate = tier.tariffRate;
                      });
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                      decoration: BoxDecoration(
                        color: _hourlyPackHours == _hourlyTiers[i].packHours
                            ? appearance.accent.withValues(alpha: 0.12)
                            : appearance.surface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _hourlyPackHours == _hourlyTiers[i].packHours
                              ? appearance.accent
                              : appearance.border,
                          width: _hourlyPackHours == _hourlyTiers[i].packHours ? 1.6 : 1,
                        ),
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _catalogMoney(_hourlyTiers[i].tariffRate),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.label(
                              color: _hourlyPackHours == _hourlyTiers[i].packHours
                                  ? appearance.accent
                                  : appearance.text,
                            ).copyWith(fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${_hourlyTiers[i].packHours}Hrs',
                            style: HeyLaneType.caption(color: appearance.muted),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
        const SizedBox(height: 9),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 5,
              child: _stayFilter(
                icon: Icons.calendar_month_outlined,
                label: hourly
                    ? context.tr('Date: {0}', {'0': dates.formatShortMonthDay(_checkInDate)})
                    : _stayDatesLabel,
                onTap: () => hourly ? _selectHourlyDate(context) : _selectDates(context),
              ),
            ),
            const SizedBox(width: 6),
            Expanded(
              flex: hourly ? 4 : 3,
              child: _stayFilter(
                icon: Icons.people_outline_rounded,
                label: _roomsCount > 1
                    ? '${context.tr(_adultsCount == 1 ? '{0} Guest' : '{0} Guests', {'0': _adultsCount})} · $_roomsCount ${context.tr('Rooms')}'
                    : context.tr(_adultsCount == 1 ? '{0} Guest' : '{0} Guests', {'0': _adultsCount}),
                onTap: _editGuests,
              ),
            ),
          ],
        ),
        if (hourly) ...[
          const SizedBox(height: 12),
          Text(context.tr('Choose a start time'), style: HeyLaneType.label(color: appearance.text)),
          Text(context.tr('Times are shown in the hotel’s local time.'), style: HeyLaneType.caption(color: appearance.muted)),
          if (_availableHourlyStarts.isNotEmpty)
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final slot in _availableHourlyStarts)
                    Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: _roomChoice(
                        label: slot,
                        selected: slot == _hourlyCheckInTime,
                        onSelected: (selected) {
                          if (!selected) return;
                          setState(() => _hourlyCheckInTime = slot);
                          unawaited(_refreshQuote(refreshTimes: false));
                        },
                      ),
                    ),
                ],
              ),
            )
          else if (_isPricing)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 9),
              child: Text(context.tr('Checking available times…'), style: HeyLaneType.caption(color: appearance.muted)),
            ),
          if (_priceQuote?.hourlyCheckOutLocal case final String checkout)
            Text(context.tr('Checkout {0}', {'0': checkout}), style: HeyLaneType.caption(color: appearance.muted)),
        ],
        if (_priceError case final String error)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Row(
              children: [
                Expanded(child: Text(error, style: HeyLaneType.caption(color: Theme.of(context).colorScheme.error))),
                TextButton(
                  onPressed: _refreshQuote,
                  child: Text(context.tr(hourly ? 'Refresh times' : 'Retry')),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _stayOption({
    required String title,
    required String subtitle,
    required IconData icon,
    required bool selected,
    required VoidCallback? onTap,
  }) {
    final appearance = context.heyLane;
    final text = selected ? _roomActionText(appearance) : appearance.text;
    return Semantics(
      selected: selected,
      button: true,
      enabled: onTap != null,
      child: Material(
        color: selected ? _roomActionColor(appearance) : appearance.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: selected ? _roomActionColor(appearance) : appearance.border),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
            child: Row(
              children: [
                Icon(icon, size: 23, color: selected ? text : appearance.accent),
                const SizedBox(width: 7),
                Expanded(child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: HeyLaneType.label(color: text), maxLines: 2),
                    const SizedBox(height: 3),
                    Text(subtitle, style: HeyLaneType.caption(color: selected ? text : appearance.muted), maxLines: 2),
                  ],
                )),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _stayFilter({
    required IconData icon,
    required String label,
    VoidCallback? onTap,
  }) {
    final appearance = context.heyLane;
    return Material(
      color: appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(13),
        side: BorderSide(color: appearance.border),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(13),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
          child: Row(
            children: [
              Icon(icon, color: appearance.accent, size: 17),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  label,
                  style: HeyLaneType.caption(color: appearance.text).copyWith(fontWeight: FontWeight.w600),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              if (onTap != null) Icon(Icons.expand_more_rounded, size: 15, color: appearance.accent),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _editGuests() async {
    var adults = _adultsCount;
    var rooms = _roomsCount;
    final selected = await showModalBottomSheet<(int, int)>(
      context: context,
      useSafeArea: true,
      backgroundColor: context.heyLane.surface,
      builder: (context) => SafeArea(
        child: StatefulBuilder(
          builder: (context, update) => Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(context.tr('Guests and rooms'), style: HeyLaneType.title2(color: context.heyLane.text)),
                const SizedBox(height: 12),
                _guestStepper('Adult', 'Adults', adults, 10, (value) => update(() => adults = value)),
                _guestStepper('Room', 'Rooms', rooms, 5, (value) => update(() => rooms = value)),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () => Navigator.pop(context, (adults, rooms)),
                    child: Text(context.tr('Apply')),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    if (!mounted || selected == null) return;
    _changeStay(() {
      _adultsCount = selected.$1;
      _roomsCount = selected.$2;
    });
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

  Widget _buildRoomTile(MapEntry<int, Map<String, dynamic>> entry) {
    final room = entry.value;
    final selected = _selectedRoomIndex == entry.key;
    final hasRatePlan = room['ratePlanId']?.toString().isNotEmpty == true;
    return _HotelRoomTile(
      key: ValueKey('hotel-room-${room['roomId'] ?? room['id']}'),
      name: _roomName(room),
      room: room,
      selected: selected,
      hourly: _stayMode == 'HOURLY',
      hourlyRate: !_isFullDayOnlyMode && _hourlyEnabled && hasRatePlan && _hourlyTariffRate > 0 ? _hourlyTariffRate : null,
      packHours: _hourlyPackHours,
      hourlyTiers: !_isFullDayOnlyMode && _hourlyEnabled && hasRatePlan ? _hourlyTiers : const [],
      nightlyRate: !_isHourlyOnlyMode && hasRatePlan ? room['pricePerNight'] as num? : null,
      hideFullDay: _isHourlyOnlyMode,
      liveTotal: selected ? _priceQuote?.grandTotal : null,
      onOpen: () => _openRoom(entry.key),
      onSelect: () => _selectRoom(entry.key),
      onSelectTier: (tier) {
        _changeStay(() {
          _selectedRoomIndex = entry.key;
          _stayMode = 'HOURLY';
          _hourlyPackHours = tier.packHours;
          _hourlyTariffRate = tier.tariffRate;
        });
      },
    );
  }

  Widget _buildRoomFooter({bool roomDetails = false}) {
    final appearance = context.heyLane;
    final hourly = _stayMode == 'HOURLY';
    final room = _roomOptions[_selectedRoomIndex];
    final length = hourly
        ? context.tr('{0} hours', {'0': _hourlyPackHours})
        : context.tr(_nights == 1 ? '{0} night' : '{0} nights', {'0': _nights});
    final guests = context.tr(_adultsCount == 1 ? '{0} guest' : '{0} guests', {
      '0': _adultsCount,
    });
    final ready = _priceQuote != null && !_isPricing && _priceError == null;
    final bookingAction = FilledButton(
      onPressed: ready
          ? () {
              FocusScope.of(context).unfocus();
              setState(() => _showCheckout = true);
            }
          : null,
      style: FilledButton.styleFrom(
        backgroundColor: _roomActionColor(appearance),
        foregroundColor: _roomActionText(appearance),
        minimumSize: roomDetails ? const Size(0, 46) : null,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Flexible(
            child: Text(
              context.tr(roomDetails ? 'Book Now' : 'Continue to Book'),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (roomDetails || MediaQuery.sizeOf(context).width >= 385) ...[
            const SizedBox(width: 6),
            const Icon(Icons.arrow_forward_rounded, size: 17),
          ],
        ],
      ),
    );

    final summary = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          roomDetails
              ? context.tr('Total ({0})', {'0': length})
              : _roomName(room),
          style: HeyLaneType.bodyS(
            color: appearance.text,
          ).copyWith(fontWeight: FontWeight.w700),
        ),
        if (!roomDetails)
          Text(
            '$length · $guests',
            style: HeyLaneType.bodyS(color: appearance.muted),
          ),
        if (ready)
          Text(
            _formatMoney(_priceQuote!.grandTotal),
            style: HeyLaneType.title3(color: appearance.accent),
          )
        else if (_priceQuote == null)
          InkWell(
            onTap: _scrollToStay,
            child: Text(
              _isPricing
                  ? context.tr('Checking price?')
                  : _priceError != null
                  ? context.tr('Check availability')
                  : hourly
                  ? context.tr('Choose a start time')
                  : context.tr('Quote required'),
              style: HeyLaneType.bodyS(color: appearance.accent),
            ),
          ),
      ],
    );

    return _RoomActionBar(
      child: LayoutBuilder(
        builder: (context, constraints) {
          if (constraints.maxWidth <
              MediaQuery.textScalerOf(context).scale(266)) {
            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [summary, const SizedBox(height: 4), bookingAction],
            );
          }
          return Row(
            children: [
              Expanded(child: summary),
              const SizedBox(width: 12),
              Flexible(child: bookingAction),
            ],
          );
        },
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
        Material(
          color: appearance.surface,
          borderRadius: BorderRadius.circular(16),
          child: ListTile(
            leading: Icon(Icons.bed_outlined, color: appearance.accent),
            title: Text(_roomName(_roomOptions[_selectedRoomIndex])),
            subtitle: Text([
              _stayDatesLabel,
              if (_priceQuote?.hourlyCheckOutLocal case final String checkout)
                context.tr('Checkout {0}', {'0': checkout}),
              stayGuests,
            ].join('\n')),
            trailing: IconButton(
            tooltip: context.tr(widget._detail == null ? 'Change room' : 'Edit stay'),
              onPressed: _isSubmitting ? null : _backToRooms,
              icon: const Icon(Icons.edit_outlined),
            ),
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
          if (_stayMode == 'HOURLY') ...[
            _buildReceiptRow('Stay duration', '$_hourlyPackHours hours'),
            if (_priceQuote?.hourlyCheckOutLocal case final String checkout)
              _buildReceiptRow('Check-out', checkout),
          ]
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
              unawaited(_refreshQuote());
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
      padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 6),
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
              fontSize: 14,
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
    required this.selected,
    required this.hourly,
    required this.hourlyRate,
    required this.packHours,
    this.hourlyTiers = const [],
    required this.nightlyRate,
    this.hideFullDay = false,
    required this.liveTotal,
    required this.onOpen,
    required this.onSelect,
    this.onSelectTier,
  });

  final String name;
  final Map<String, dynamic> room;
  final bool selected;
  final bool hourly;
  final num? hourlyRate;
  final int packHours;
  final List<({int packHours, double tariffRate})> hourlyTiers;
  final num? nightlyRate;
  final bool hideFullDay;
  final num? liveTotal;
  final VoidCallback onOpen;
  final VoidCallback onSelect;
  final ValueChanged<({int packHours, double tariffRate})>? onSelectTier;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final photos = _roomPhotos(room);
    final facts = _roomFacts(context, room);
    final amenities =
        (room['amenities'] as List?)?.whereType<String>().take(3) ??
        const <String>[];
    final description = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(name, style: HeyLaneType.title3(color: appearance.text)),
        if (facts.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(
            facts.join(' · '),
            style: HeyLaneType.bodyS(color: appearance.secondaryText),
          ),
        ],
      ],
    );
    final amenityLabels = Wrap(
      spacing: 8,
      runSpacing: 6,
      children: [
        for (final amenity in amenities)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: appearance.selection,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  _AmenityIconTile._iconFor(amenity),
                  size: 16,
                  color: appearance.accent,
                ),
                const SizedBox(width: 5),
                Flexible(
                  child: Text(
                    amenity,
                    style: HeyLaneType.bodyS(color: appearance.text),
                  ),
                ),
              ],
            ),
          ),
      ],
    );

    final priceBoxes = <Widget>[
      if (hourlyTiers.isNotEmpty)
        for (final tier in hourlyTiers)
          Expanded(
            child: _priceBox(
              context,
              amount: selected && hourly && packHours == tier.packHours && liveTotal != null
                  ? liveTotal
                  : tier.tariffRate,
              label: '${tier.packHours}Hrs',
              highlighted: selected && hourly && packHours == tier.packHours,
              onTap: onSelectTier != null ? () => onSelectTier!(tier) : onOpen,
            ),
          )
      else if (hourlyRate != null)
        Expanded(
          child: _priceBox(
            context,
            amount: selected && hourly && liveTotal != null ? liveTotal : hourlyRate,
            label: '${packHours}Hrs',
            highlighted: selected && hourly,
            onTap: onOpen,
          ),
        ),
      if (!hideFullDay && nightlyRate != null)
        Expanded(
          child: _priceBox(
            context,
            amount: selected && !hourly && liveTotal != null ? liveTotal : nightlyRate,
            label: context.tr('Full Day'),
            highlighted: selected && !hourly,
            onTap: onSelect,
          ),
        ),
    ];

    return Material(
      color: appearance.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(
          color: selected ? appearance.accent : appearance.border,
          width: selected ? 1.8 : 1,
        ),
      ),
      elevation: 0,
      child: InkWell(
        onTap: onOpen,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Large full-width hero photo banner (reference-style card)
            SizedBox(
              height: 205,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (photos.isNotEmpty)
                    PageView.builder(
                      itemCount: photos.length,
                      itemBuilder: (_, idx) => HeyLaneNetworkImage(
                        url: photos[idx],
                        fit: BoxFit.cover,
                        fallbackIcon: HeyLaneIconName.catStay,
                      ),
                    )
                  else
                    ColoredBox(
                      color: appearance.surfaceMuted,
                      child: Center(
                        child: Icon(
                          Icons.bed_outlined,
                          size: 44,
                          color: appearance.muted,
                        ),
                      ),
                    ),
                  // Photo count badge (bottom-right)
                  if (photos.length > 1)
                    Positioned(
                      bottom: 10,
                      right: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.62),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.photo_library_outlined,
                              size: 12,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${photos.length}',
                              style: const TextStyle(
                                fontFamily: 'Geist',
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),

            // Room details & bordered side-by-side price boxes
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(child: description),
                      const SizedBox(width: 8),
                      InkWell(
                        onTap: onOpen,
                        borderRadius: BorderRadius.circular(8),
                        child: Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: appearance.border),
                          ),
                          child: Icon(
                            Icons.info_outline_rounded,
                            size: 18,
                            color: appearance.text,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (amenities.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    amenityLabels,
                  ],
                  if (priceBoxes.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        for (var i = 0; i < priceBoxes.length; i++) ...[
                          if (i > 0) const SizedBox(width: 8),
                          priceBoxes[i],
                        ],
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _priceBox(
    BuildContext context, {
    required num? amount,
    required String label,
    required bool highlighted,
    required VoidCallback onTap,
  }) {
    final appearance = context.heyLane;
    return Material(
      color: highlighted ? appearance.selection : appearance.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(
          color: highlighted ? appearance.accent : appearance.border,
          width: highlighted ? 1.5 : 1,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                amount != null ? _catalogMoney(amount) : '—',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: HeyLaneType.title3(
                  color: highlighted ? appearance.accent : appearance.text,
                ).copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: HeyLaneType.bodyS(color: appearance.muted),
              ),
            ],
          ),
        ),
      ),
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
