import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/maps/google_maps_availability.dart';
import 'package:scanloyal_customer/widgets/heylane_street_tile_map.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/screens/place/salon_services_screen.dart';
import 'package:scanloyal_customer/screens/visiting_history_screen.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

const Color _cafeCreamBg = Color(0xFFF7F5EF);
const Color _cafeForest = Color(0xFF0A4D38);
const Color _cafeInk = Color(0xFF0E241C);
const Color _cafeMuted = Color(0xFF53605A);
const Color _cafeBorder = Color(0xFFE6E2D8);
const Color _cafeFacilityBg = Color(0xFFF6F4EE);
const Color _cafeGoldCard = Color(0xFFFBF5DE);
const Color _cafeGoldBorder = Color(0xFFEDE0B3);
const Color _cafeCtaYellow = Color(0xFFFDF1BA);
const Color _cafeCtaYellowBorder = Color(0xFFEAD78E);

IconData cafeFacilityIcon(String rawName, Map<String, String> facilityIcons) {
  final key = (facilityIcons[rawName] ?? '').trim().toLowerCase();
  const byKey = <String, IconData>{
    'wifi': Icons.wifi_rounded,
    'laptop': Icons.laptop_mac_outlined,
    'groups': Icons.groups_outlined,
    'veg': Icons.eco_outlined,
    'parking': Icons.local_parking_rounded,
    'accessible': Icons.accessible_forward_rounded,
    'outdoor': Icons.wb_sunny_outlined,
    'ac': Icons.ac_unit_rounded,
    'music': Icons.music_note_outlined,
    'takeaway': Icons.shopping_bag_outlined,
    'pet': Icons.pets_outlined,
    'power': Icons.power_outlined,
    'payment': Icons.credit_card_outlined,
    'kitchen': Icons.restaurant_outlined,
    'delivery': Icons.local_shipping_outlined,
    'sparkles': Icons.auto_awesome_outlined,
    'security': Icons.verified_user_outlined,
    'coffee': Icons.coffee_outlined,
    'clock': Icons.access_time_rounded,
    'check': Icons.check_circle_outline_rounded,
  };
  if (byKey.containsKey(key)) return byKey[key]!;

  final lower = rawName.toLowerCase();
  if (RegExp(r'wi-?fi|internet').hasMatch(lower)) return Icons.wifi_rounded;
  if (RegExp(r'laptop|work friendly|workspace|desk|cowork').hasMatch(lower)) {
    return Icons.laptop_mac_outlined;
  }
  if (RegExp(r'group|family|walk-in|senior').hasMatch(lower)) {
    return Icons.groups_outlined;
  }
  if (RegExp(r'veg|vegan|gluten|herbal|organic|fresh daily').hasMatch(lower)) {
    return Icons.eco_outlined;
  }
  if (RegExp(r'parking|valet').hasMatch(lower)) {
    return Icons.local_parking_rounded;
  }
  if (RegExp(r'accessible|wheelchair').hasMatch(lower)) {
    return Icons.accessible_forward_rounded;
  }
  if (RegExp(r'outdoor|patio|rooftop|pool').hasMatch(lower)) {
    return Icons.wb_sunny_outlined;
  }
  if (RegExp(r'\bac\b|air[-\s]?condition|cold-chain').hasMatch(lower)) {
    return Icons.ac_unit_rounded;
  }
  if (RegExp(r'music|vibe|game').hasMatch(lower)) {
    return Icons.music_note_outlined;
  }
  if (RegExp(r'takeaway|pickup|bulk').hasMatch(lower)) {
    return Icons.shopping_bag_outlined;
  }
  if (RegExp(r'pet').hasMatch(lower)) return Icons.pets_outlined;
  if (RegExp(r'power|outlet|charging|backup').hasMatch(lower)) {
    return Icons.power_outlined;
  }
  if (RegExp(r'upi|card|payment|digital').hasMatch(lower)) {
    return Icons.credit_card_outlined;
  }
  if (RegExp(r'dining|kitchen|chef|breakfast|room service').hasMatch(lower)) {
    return Icons.restaurant_outlined;
  }
  if (RegExp(r'delivery|shuttle').hasMatch(lower)) {
    return Icons.local_shipping_outlined;
  }
  if (RegExp(r'cctv|sanitiz|security').hasMatch(lower)) {
    return Icons.verified_user_outlined;
  }
  if (RegExp(r'coffee|tea|brew|bakery').hasMatch(lower)) {
    return Icons.coffee_outlined;
  }
  if (RegExp(r'24\/7|emergency|front desk|hour|check-?in').hasMatch(lower)) {
    return Icons.access_time_rounded;
  }
  if (RegExp(r'gym|fitness|workout').hasMatch(lower)) {
    return Icons.fitness_center_rounded;
  }
  if (RegExp(r'spa|massage|sauna|steam|facial|salon|hair|groom|nail|manicure').hasMatch(lower)) {
    return Icons.spa_outlined;
  }
  if (RegExp(r'laundry|housekeeping|ironing|dry clean').hasMatch(lower)) {
    return Icons.local_laundry_service_outlined;
  }
  if (RegExp(r'elevator|lift').hasMatch(lower)) {
    return Icons.elevator_outlined;
  }
  if (RegExp(r'banquet|conference|meeting|event|hall').hasMatch(lower)) {
    return Icons.meeting_room_outlined;
  }
  if (RegExp(r'\btv\b|smart tv|cable|netflix').hasMatch(lower)) {
    return Icons.tv_rounded;
  }
  if (RegExp(r'locker|safe').hasMatch(lower)) {
    return Icons.lock_outline_rounded;
  }
  return Icons.check_circle_outline_rounded;
}

enum PlaceFrontKind { cafe, hotel, salon }

class CafePlaceFrontView extends ConsumerStatefulWidget {
  final PlaceFrontKind frontKind;
  final String businessId;
  final String? branchId;
  final String placeName;
  final String categoryLabel;
  final String tagline;
  final String? logoUrl;
  final String about;
  final String address;
  final String phone;
  final String website;
  final String? distanceLabel;
  final double? latitude;
  final double? longitude;
  final bool? isOpen;
  final String openingHours;
  final Map<String, String> weeklyHours;
  final List<String> photos;
  final List<String> highlightImages;
  final List<Map<String, dynamic>> resolvedMedia;
  final List<String> facilities;
  final Map<String, String> facilityIcons;
  final Map<String, dynamic>? vibeData;
  final Map<String, dynamic>? loyalty;
  final String? offerPrice;
  final String? offerText;
  final bool isSaved;
  final PageController photoPageController;
  final int currentPhotoIndex;
  final ValueChanged<int> onPhotoPageChanged;
  final VoidCallback onBack;
  final VoidCallback onToggleSave;
  final VoidCallback onShare;
  final VoidCallback onCall;
  final VoidCallback onDirections;
  final VoidCallback onOpenChat;
  final VoidCallback onOpenHoursSheet;
  final void Function(int initialIndex) onOpenMediaGallery;
  final VoidCallback onOpenFullMap;
  final Widget reviewSection;
  final Widget highlightsSection;
  final Widget policiesSection;
  final VoidCallback? onBookPrimary;
  final VoidCallback? onOpenFullCatalog;
  final List<Map<String, dynamic>> initialSalonServices;

  const CafePlaceFrontView({
    super.key,
    this.frontKind = PlaceFrontKind.cafe,
    required this.businessId,
    this.branchId,
    required this.placeName,
    required this.categoryLabel,
    required this.tagline,
    this.logoUrl,
    required this.about,
    required this.address,
    required this.phone,
    required this.website,
    this.distanceLabel,
    this.latitude,
    this.longitude,
    this.isOpen,
    required this.openingHours,
    this.weeklyHours = const {},
    required this.photos,
    this.highlightImages = const [],
    required this.resolvedMedia,
    required this.facilities,
    required this.facilityIcons,
    this.vibeData,
    this.loyalty,
    this.offerPrice,
    this.offerText,
    required this.isSaved,
    required this.photoPageController,
    required this.currentPhotoIndex,
    required this.onPhotoPageChanged,
    required this.onBack,
    required this.onToggleSave,
    required this.onShare,
    required this.onCall,
    required this.onDirections,
    required this.onOpenChat,
    required this.onOpenHoursSheet,
    required this.onOpenMediaGallery,
    required this.onOpenFullMap,
    required this.reviewSection,
    required this.highlightsSection,
    required this.policiesSection,
    this.onBookPrimary,
    this.onOpenFullCatalog,
    this.initialSalonServices = const [],
  });

  @override
  ConsumerState<CafePlaceFrontView> createState() => _CafePlaceFrontViewState();
}

class _CafePlaceFrontViewState extends ConsumerState<CafePlaceFrontView> {
  final GlobalKey _tabsAnchorKey = GlobalKey();
  final GlobalKey _overviewSectionKey = GlobalKey();
  final GlobalKey _catalogSectionKey = GlobalKey();
  final GlobalKey _photosSectionKey = GlobalKey();
  final GlobalKey _vibeSectionKey = GlobalKey();
  final GlobalKey _passesSectionKey = GlobalKey();
  final ValueNotifier<bool> _showStickyNavbar = ValueNotifier<bool>(false);
  final ValueNotifier<int> _selectedTabNotifier = ValueNotifier<int>(0);
  bool _programmaticScroll = false;
  bool _hoursExpanded = false;
  DateTime _lastScrollSpyAt = DateTime.fromMillisecondsSinceEpoch(0);
  int get _selectedTab => _selectedTabNotifier.value; // 0: Overview, 1: Menu/Rooms/Services, 2: Photos, 3: Lane Vibe, 4: Passes

  GlobalKey _sectionKeyFor(int index) => switch (index) {
        1 => _catalogSectionKey,
        2 => _photosSectionKey,
        3 => _vibeSectionKey,
        4 => _passesSectionKey,
        _ => _overviewSectionKey,
      };
  bool _aboutExpanded = false;
  List<Map<String, dynamic>> _menuItems = const [];
  bool _menuLoading = true;
  bool _menuLoadFailed = false;
  String? _menuBranchId;
  String _menuCategoryFilter = 'All';
  List<Map<String, dynamic>> _hotelRooms = const [];
  bool _hotelRoomsLoading = false;
  bool _hotelRoomsFailed = false;
  bool _hotelRoomsFull = false;
  String? _hotelAnnouncement;
  List<Map<String, dynamic>> _salonServices = const [];
  bool _salonLoading = true;
  bool _salonLoadFailed = false;
  String _salonCategoryFilter = 'All';
  CancelToken? _cancelToken;

  @override
  void initState() {
    super.initState();
    if (widget.initialSalonServices.isNotEmpty) {
      _salonServices = List<Map<String, dynamic>>.from(widget.initialSalonServices);
      _salonLoading = false;
    }
    _loadCatalog();
  }

  @override
  void didUpdateWidget(covariant CafePlaceFrontView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.businessId != widget.businessId ||
        oldWidget.branchId != widget.branchId ||
        oldWidget.frontKind != widget.frontKind) {
      _loadCatalog();
    } else if (widget.frontKind == PlaceFrontKind.salon &&
        widget.initialSalonServices.isNotEmpty &&
        _salonServices.isEmpty) {
      setState(() {
        _salonServices = List<Map<String, dynamic>>.from(widget.initialSalonServices);
        _salonLoading = false;
      });
    }
  }

  @override
  void dispose() {
    _showStickyNavbar.dispose();
    _selectedTabNotifier.dispose();
    _cancelToken?.cancel();
    super.dispose();
  }

  Future<void> _loadCatalog() async {
    switch (widget.frontKind) {
      case PlaceFrontKind.hotel:
        await _loadHotelRooms();
        break;
      case PlaceFrontKind.salon:
        await _loadSalonServices();
        break;
      case PlaceFrontKind.cafe:
        await _loadMenu();
        break;
    }
  }

  Future<void> _loadHotelRooms() async {
    if (widget.businessId.trim().isEmpty) return;
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    if (mounted) {
      setState(() {
        _hotelRoomsLoading = _hotelRooms.isEmpty;
        _hotelRoomsFailed = false;
      });
    }
    final api = ref.read(diningApiProvider);
    try {
      dynamic matched;
      final branchId = widget.branchId?.trim();
      try {
        final res = await api.dio.get<dynamic>(
          '/public/hotels/properties/${widget.businessId}/rooms',
          queryParameters: (branchId != null && branchId.isNotEmpty)
              ? {'branchId': branchId}
              : null,
          cancelToken: _cancelToken,
        );
        if (res.data is Map && (res.data as Map).isNotEmpty) {
          matched = res.data;
        }
      } on DioException catch (e) {
        if (e.response?.statusCode == 404) {
          final res = await api.dio.get<dynamic>(
            '/public/hotels/properties',
            cancelToken: _cancelToken,
          );
          if (res.data is List) {
            for (final p in res.data as List) {
              if (p is Map &&
                  p['businessId'] == widget.businessId &&
                  (branchId == null || branchId.isEmpty || p['branchId'] == branchId)) {
                matched = p;
                break;
              }
            }
          }
        } else {
          rethrow;
        }
      }
      if (!mounted) return;
      if (matched is Map) {
        final roomTypes = (matched['roomTypes'] as List? ?? []).whereType<Map>();
        final parsed = <Map<String, dynamic>>[];
        List<String> parseImgs(List rawMedia) => rawMedia
            .whereType<Map>()
            .where((m) =>
                m['tag']?.toString().toUpperCase() != 'VIDEO' &&
                (m['mediaType']?.toString().toUpperCase() ?? 'IMAGE') != 'VIDEO')
            .map((m) => m['url']?.toString().trim() ?? '')
            .where((u) => u.isNotEmpty)
            .toList();
        List<String> parseAmens(List raw) => raw
            .whereType<Map>()
            .map((a) => (a['amenity'] is Map ? a['amenity']['name'] : a['name'])?.toString().trim() ?? '')
            .where((s) => s.isNotEmpty)
            .toList();

        for (final rt in roomTypes) {
          final plans = rt['ratePlans'] as List? ?? [];
          final firstPlan = plans.isNotEmpty ? plans.first : null;
          final nestedPlan = firstPlan is Map ? (firstPlan['ratePlan'] ?? firstPlan) : null;
          final rawPrice = rt['basePrice'] ??
              rt['baseRate'] ??
              (firstPlan is Map ? (firstPlan['basePrice'] ?? firstPlan['price']) : null) ??
              (nestedPlan is Map ? (nestedPlan['basePrice'] ?? nestedPlan['price']) : null);
          final price = rawPrice is num ? rawPrice : num.tryParse(rawPrice?.toString() ?? '');
          final catImages = parseImgs(rt['mediaAssets'] as List? ?? []);
          final rooms = (rt['rooms'] as List? ?? []).whereType<Map>().toList();
          String? fallbackRoomImg;
          if (catImages.isEmpty) {
            for (final r in rooms) {
              final rImgs = parseImgs(r['mediaAssets'] as List? ?? []);
              if (rImgs.isNotEmpty) {
                fallbackRoomImg = rImgs.first;
                break;
              }
            }
          }
          final rawDesc = (rt['description'] ?? '').toString();
          final cleanDesc = rawDesc.replaceAll(RegExp(r'\n?<!--PRICING_CONFIG:.*?-->'), '').trim();
          parsed.add({
            'id': rt['id']?.toString() ?? '',
            'name': (rt['name'] ?? 'Room').toString().trim(),
            'description': cleanDesc,
            'bedType': (rt['bedType'] ?? '').toString().trim(),
            'sizeSqft': rt['sizeSqft'],
            'maxAdults': rt['maxAdults'],
            'maxOccupancy': rt['maxOccupancy'],
            'pricePerNight': price,
            'images': catImages.isNotEmpty
                ? catImages
                : (fallbackRoomImg != null ? [fallbackRoomImg] : <String>[]),
            'amenities': parseAmens(rt['amenities'] as List? ?? []),
            'roomCount': rooms.length,
          });
        }
        final promos = (matched['promotions'] as List? ?? []).whereType<Map>().toList();
        final announcement = (matched['hotelAnnouncement'] ??
                (promos.isNotEmpty ? promos.first['announcement'] : null) ??
                '')
            .toString()
            .trim();
        setState(() {
          _hotelRooms = parsed;
          _hotelRoomsLoading = false;
          _hotelRoomsFailed = false;
          _hotelRoomsFull = matched['manualRoomsFull'] == true || matched['roomsFull'] == true;
          _hotelAnnouncement = announcement.isEmpty ? null : announcement;
        });
      } else if (mounted) {
        setState(() {
          _hotelRoomsLoading = false;
          _hotelRoomsFailed = false;
        });
      }
    } catch (err) {
      if (err is DioException && CancelToken.isCancel(err)) return;
      if (mounted) {
        setState(() {
          _hotelRoomsLoading = false;
          _hotelRoomsFailed = _hotelRooms.isEmpty;
        });
      }
    }
  }

  void _selectSection(int index) {
    FocusScope.of(context).unfocus();
    _selectedTabNotifier.value = index;
    final ctx = _sectionKeyFor(index).currentContext;
    if (ctx != null) {
      _programmaticScroll = true;
      Scrollable.ensureVisible(
        ctx,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
        alignment: 0.14,
      ).whenComplete(() {
        _programmaticScroll = false;
      });
    }
  }

  Future<void> _loadSalonServices() async {
    if (widget.businessId.trim().isEmpty) {
      if (mounted) setState(() => _salonLoading = false);
      return;
    }
    _cancelToken?.cancel();
    final token = CancelToken();
    _cancelToken = token;
    if (mounted) {
      setState(() {
        _salonLoading = _salonServices.isEmpty;
        _salonLoadFailed = false;
      });
    }
    try {
      final api = ref.read(diningApiProvider);
      final res = await api.dio.get<dynamic>(
        '/customer/salon/services',
        queryParameters: {'businessId': widget.businessId},
        cancelToken: token,
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['services'] is List
                ? raw['services'] as List
                : const []);
      if (!mounted || token.isCancelled) return;
      setState(() {
        _salonServices = list
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .where(
              (s) =>
                  (s['status'] ?? 'AVAILABLE').toString().toUpperCase() !=
                  'INACTIVE',
            )
            .toList();
        _salonLoading = false;
      });
    } catch (_) {
      if (mounted && !token.isCancelled) {
        setState(() {
          _salonLoading = false;
          _salonLoadFailed = true;
        });
      }
    }
  }

  IconData get _brandIcon => switch (widget.frontKind) {
    PlaceFrontKind.hotel => Icons.hotel_rounded,
    PlaceFrontKind.salon => Icons.spa_rounded,
    PlaceFrontKind.cafe => Icons.coffee_rounded,
  };

  IconData get _heroPlaceholderIcon => switch (widget.frontKind) {
    PlaceFrontKind.hotel => Icons.hotel_outlined,
    PlaceFrontKind.salon => Icons.content_cut_rounded,
    PlaceFrontKind.cafe => Icons.local_cafe_outlined,
  };

  String get _placeNoun => switch (widget.frontKind) {
    PlaceFrontKind.hotel => 'hotel',
    PlaceFrontKind.salon => 'salon',
    PlaceFrontKind.cafe => 'café',
  };

  String get _primaryTabTitle => switch (widget.frontKind) {
    PlaceFrontKind.hotel => context.tr('Rooms'),
    PlaceFrontKind.salon => context.tr('Services'),
    PlaceFrontKind.cafe => context.tr('Menu'),
  };

  Future<void> _loadMenu() async {
    if (widget.businessId.trim().isEmpty) {
      if (mounted) setState(() => _menuLoading = false);
      return;
    }
    _cancelToken?.cancel();
    final token = CancelToken();
    _cancelToken = token;
    if (mounted) {
      setState(() {
        _menuLoading = _menuItems.isEmpty;
        _menuLoadFailed = false;
      });
    }
    try {
      final api = ref.read(diningApiProvider);
      final res = await api.dio.get<Map<String, dynamic>>(
        '/customer/dining/businesses/${widget.businessId}/menu',
        queryParameters: {
          if (widget.branchId != null && widget.branchId!.isNotEmpty)
            'branchId': widget.branchId,
        },
        cancelToken: token,
      );
      final data = res.data ?? const <String, dynamic>{};
      final items =
          ((data['items'] as List?)?.whereType<Map>() ?? const <Map>[])
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
      if (!mounted || token.isCancelled) return;
      setState(() {
        _menuItems = items;
        _menuBranchId = data['branchId']?.toString() ?? widget.branchId;
        _menuLoading = false;
      });
    } catch (_) {
      if (mounted && !token.isCancelled) {
        setState(() {
          _menuLoading = false;
          _menuLoadFailed = true;
        });
      }
    }
  }

  void _openTableMenu({required bool order}) {
    if (widget.businessId.trim().isEmpty) return;
    TableMenuOrderingScreen.open(
      context,
      ref,
      businessId: widget.businessId,
      branchId: widget.branchId ?? _menuBranchId,
      businessName: widget.placeName,
      order: order,
    );
  }

  String _shortAddress(String raw) {
    final clean = raw.trim();
    if (clean.isEmpty || clean == 'Address not provided') return '';
    final parts = clean
        .split(',')
        .map((p) => p.trim())
        .where((p) => p.isNotEmpty)
        .toList();
    if (parts.length <= 2) return parts.join(', ');
    // Show last 2 meaningful locality parts (e.g. "Chandaka, Bhubaneswar" or first + city)
    final cityLike = parts.where((p) => !RegExp(r'^\d{5,6}$').hasMatch(p) && !RegExp(r'^india$', caseSensitive: false).hasMatch(p)).toList();
    if (cityLike.length >= 2) {
      return '${cityLike.first}, ${cityLike[1]}';
    }
    return parts.take(2).join(', ');
  }

  String _cleanWebsiteLabel(String raw) {
    var s = raw.trim();
    if (s.isEmpty) return '';
    s = s.replaceFirst(RegExp(r'^https?://', caseSensitive: false), '');
    s = s.replaceFirst(RegExp(r'/$'), '');
    return s;
  }

  Future<void> _openWebsite() async {
    var raw = widget.website.trim();
    if (raw.isEmpty) return;
    if (!RegExp(r'^https?://', caseSensitive: false).hasMatch(raw)) {
      raw = 'https://$raw';
    }
    final uri = Uri.tryParse(raw);
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _showMoreActionsSheet() {
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      backgroundColor: context.heyLane.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 10),
            Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: context.heyLane.border,
                borderRadius: BorderRadius.circular(99),
              ),
            ),
            const SizedBox(height: 10),
            ListTile(
              leading: const Icon(Icons.access_time_rounded, color: _cafeForest),
              title: Text(context.tr('Hours & Days')),
              onTap: () {
                Navigator.pop(ctx);
                widget.onOpenHoursSheet();
              },
            ),
            ListTile(
              leading: const Icon(Icons.chat_bubble_outline_rounded, color: _cafeForest),
              title: Text(context.tr('Message {0}', {'0': widget.placeName})),
              onTap: () {
                Navigator.pop(ctx);
                widget.onOpenChat();
              },
            ),
            ListTile(
              leading: const Icon(Icons.receipt_long_outlined, color: _cafeForest),
              title: Text(context.tr('Visiting & Order History')),
              onTap: () {
                Navigator.pop(ctx);
                Navigator.of(context, rootNavigator: true).push(
                  MaterialPageRoute(
                    builder: (_) => VisitingHistoryScreen(
                      title: widget.placeName,
                      loadAllDigitalBills: true,
                    ),
                  ),
                );
              },
            ),
            ListTile(
              leading: const Icon(Icons.copy_outlined, color: _cafeForest),
              title: Text(context.tr('Copy Address')),
              onTap: () {
                Navigator.pop(ctx);
                Clipboard.setData(ClipboardData(text: widget.address));
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(context.tr('Address copied to clipboard'))),
                );
              },
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }

  void _updateStickyNavbar(double topThreshold) {
    final ctx = _tabsAnchorKey.currentContext;
    if (ctx != null) {
      final box = ctx.findRenderObject() as RenderBox?;
      if (box != null && box.hasSize) {
        final topY = box.localToGlobal(Offset.zero).dy;
        final shouldPin = topY <= topThreshold;
        if (_showStickyNavbar.value != shouldPin) {
          _showStickyNavbar.value = shouldPin;
        }
      }
    }

    // Throttled zero-setState scroll-spy: updates only the tab bar ValueListenableBuilder
    if (_programmaticScroll) return;
    final now = DateTime.now();
    if (now.difference(_lastScrollSpyAt).inMilliseconds < 70) return;
    _lastScrollSpyAt = now;

    final probeY = topThreshold + 90;
    var active = 0;
    for (var i = 0; i <= 4; i++) {
      final secCtx = _sectionKeyFor(i).currentContext;
      if (secCtx == null) continue;
      final secBox = secCtx.findRenderObject() as RenderBox?;
      if (secBox == null || !secBox.hasSize) continue;
      final y = secBox.localToGlobal(Offset.zero).dy;
      if (y <= probeY) {
        active = i;
      }
    }
    if (_selectedTabNotifier.value != active) {
      _selectedTabNotifier.value = active;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final bgColor = isDark ? context.heyLane.background : _cafeCreamBg;
    final cardSurface = isDark ? context.heyLane.surface : Colors.white;
    final primaryText = isDark ? context.heyLane.text : _cafeInk;
    final mutedText = isDark ? context.heyLane.muted : _cafeMuted;
    final borderColor = isDark ? context.heyLane.border : _cafeBorder;
    final topPad = MediaQuery.paddingOf(context).top;
    final bottomPadding = MediaQuery.paddingOf(context).bottom + 110;
    final heroHeight = 250 + topPad;
    final stickyThreshold = topPad + 54;

    return ColoredBox(
      color: bgColor,
      child: Stack(
        children: [
          // Fixed hero highlight carousel stays pinned at top
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: heroHeight,
            child: RepaintBoundary(
              child: _buildHeroCarousel(context, heroHeight: heroHeight),
            ),
          ),

          // Scrollable details sheet slides smoothly UP over the fixed hero
          NotificationListener<ScrollNotification>(
            onNotification: (notification) {
              if (notification.metrics.axis == Axis.vertical) {
                _updateStickyNavbar(stickyThreshold);
              }
              return false;
            },
            child: SingleChildScrollView(
              hitTestBehavior: HitTestBehavior.translucent,
              physics: const BouncingScrollPhysics(
                parent: AlwaysScrollableScrollPhysics(),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(height: heroHeight - 24),
                  Container(
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: const BorderRadius.vertical(top: Radius.circular(26)),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x1F000000),
                          blurRadius: 20,
                          offset: Offset(0, -4),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _buildIdentityAndActions(
                          context,
                          primaryText: primaryText,
                          mutedText: mutedText,
                          borderColor: borderColor,
                          cardSurface: cardSurface,
                        ),
                        KeyedSubtree(
                          key: _tabsAnchorKey,
                          child: _buildSectionTabs(
                            context,
                            primaryText: primaryText,
                            mutedText: mutedText,
                            borderColor: borderColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                  ColoredBox(
                    color: bgColor,
                    child: Padding(
                      padding: EdgeInsets.only(bottom: bottomPadding),
                      child: _buildSelectedTabBody(
                        context,
                        bgColor: bgColor,
                        cardSurface: cardSurface,
                        primaryText: primaryText,
                        mutedText: mutedText,
                        borderColor: borderColor,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Sticky top navbar (Back · Business Name · More + Section Tabs) when scrolled past tabs
          ValueListenableBuilder<bool>(
            valueListenable: _showStickyNavbar,
            builder: (context, pinned, _) {
              return Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: RepaintBoundary(
                  child: IgnorePointer(
                    ignoring: !pinned,
                    child: AnimatedOpacity(
                      opacity: pinned ? 1.0 : 0.0,
                      duration: const Duration(milliseconds: 160),
                      curve: Curves.easeOutCubic,
                      child: Container(
                      padding: EdgeInsets.only(top: topPad),
                      decoration: BoxDecoration(
                        color: cardSurface,
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x14000000),
                            blurRadius: 12,
                            offset: Offset(0, 3),
                          ),
                        ],
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          SizedBox(
                            height: 54,
                            child: Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 58),
                              child: Center(
                                child: Text(
                                  widget.placeName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    color: primaryText,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          _buildSectionTabs(
                            context,
                            primaryText: primaryText,
                            mutedText: mutedText,
                            borderColor: borderColor,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                ),
              );
            },
          ),

          // Persistent top action buttons remain accessible even when scrolled up
          Positioned(
            top: topPad + 8,
            left: 14,
            right: 14,
            child: Row(
              children: [
                _heroCircleBtn(
                  icon: Icons.arrow_back_ios_new_rounded,
                  iconSize: 17,
                  onTap: widget.onBack,
                ),
                const Spacer(),
                _heroCircleBtn(
                  icon: Icons.more_horiz_rounded,
                  iconSize: 20,
                  onTap: _showMoreActionsSheet,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeroCarousel(BuildContext context, {required double heroHeight}) {
    final photos = widget.photos;
    final total = photos.length;
    final heroWidth = MediaQuery.sizeOf(context).width;

    return SizedBox(
      height: heroHeight,
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (total > 0)
            PageView.builder(
              controller: widget.photoPageController,
              onPageChanged: widget.onPhotoPageChanged,
              itemBuilder: (_, index) {
                final url = photos[index % total];
                if (url.startsWith('asset:')) {
                  return Image.asset(
                    url.substring('asset:'.length),
                    fit: BoxFit.cover,
                  );
                }
                return HeyLaneNetworkImage(
                  url: url,
                  width: heroWidth,
                  height: heroHeight,
                  category: ImageCategory.heroBanner,
                  fit: BoxFit.cover,
                  fallback: Container(
                    color: _cafeForest,
                    alignment: Alignment.center,
                    child: Icon(_brandIcon, size: 54, color: Colors.white54),
                  ),
                );
              },
            )
          else
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [_cafeForest, Color(0xFF17664C)],
                ),
              ),
              alignment: Alignment.center,
              child: Icon(_heroPlaceholderIcon, size: 54, color: Colors.white54),
            ),

          // Subtle top/bottom gradient
          IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black.withValues(alpha: 0.30),
                    Colors.transparent,
                    Colors.black.withValues(alpha: 0.36),
                  ],
                  stops: const [0.0, 0.45, 1.0],
                ),
              ),
            ),
          ),

          // Photo carousel dots
          if (total > 1)
            Positioned(
              left: 0,
              right: 0,
              bottom: 34,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(total.clamp(0, 6), (i) {
                  final active = i == (widget.currentPhotoIndex % total);
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    margin: const EdgeInsets.symmetric(horizontal: 2.5),
                    width: active ? 16 : 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: active ? Colors.white : Colors.white.withValues(alpha: 0.55),
                      borderRadius: BorderRadius.circular(999),
                    ),
                  );
                }),
              ),
            ),

          // Bottom-right photo count pill
          if (total > 0 || widget.resolvedMedia.isNotEmpty)
            Positioned(
              right: 12,
              bottom: 32,
              child: GestureDetector(
                onTap: () => widget.onOpenMediaGallery(0),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: _cafeForest.withValues(alpha: 0.94),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.22)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.photo_camera_outlined, size: 13, color: Colors.white),
                      const SizedBox(width: 5),
                      Text(
                        '${total > 0 ? total : widget.resolvedMedia.length} photos',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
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

  Widget _heroCircleBtn({
    required IconData icon,
    required double iconSize,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.white.withValues(alpha: 0.94),
      shape: const CircleBorder(),
      elevation: 2,
      shadowColor: Colors.black26,
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(
          width: 38,
          height: 38,
          child: Icon(icon, size: iconSize, color: _cafeForest),
        ),
      ),
    );
  }

  Widget _buildIdentityAndActions(
    BuildContext context, {
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
    required Color cardSurface,
  }) {
    final vibe = widget.vibeData ?? const <String, dynamic>{};
    final scoreRaw = vibe['overallScore'] ?? vibe['score'] ?? vibe['rating'];
    final score = scoreRaw is num
        ? scoreRaw.toDouble()
        : (double.tryParse(scoreRaw?.toString() ?? '') ?? 0.0);
    final totalReviews = ((vibe['totalReviews'] ?? vibe['reviewCount'] ?? 0) as num).toInt();
    final shortAddr = _shortAddress(widget.address);
    final defaultCatLabel = switch (widget.frontKind) {
      PlaceFrontKind.hotel => context.tr('Hotel & Stay'),
      PlaceFrontKind.salon => context.tr('Salon & Spa'),
      PlaceFrontKind.cafe => 'Café',
    };
    final catText = widget.categoryLabel.trim().isNotEmpty ? widget.categoryLabel.trim() : defaultCatLabel;
    final subLine = widget.tagline.trim().isNotEmpty ? '$catText · ${widget.tagline.trim()}' : catText;

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Rounded-rectangle Logo with smooth corners
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  color: _cafeForest,
                  border: Border.all(color: borderColor, width: 1.5),
                ),
                clipBehavior: Clip.antiAlias,
                child: HeyLaneNetworkImage(
                  url: widget.logoUrl?.trim(),
                  width: 72,
                  height: 72,
                  fit: BoxFit.contain,
                  semanticLabel: '${widget.placeName} logo',
                  fallback: Icon(_brandIcon, size: 32, color: Colors.white),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (score >= 4.5 && totalReviews > 0) ...[
                      Container(
                        margin: const EdgeInsets.only(bottom: 4),
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: _cafeForest,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.star_rounded, size: 12, color: Color(0xFFF5B321)),
                            SizedBox(width: 3),
                            Text(
                              'Top Pick',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    Text(
                      widget.placeName,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 26,
                        height: 1.15,
                        fontWeight: FontWeight.w800,
                        color: primaryText,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      subLine,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 15, color: mutedText, height: 1.3),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 7,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        GestureDetector(
                          onTap: () => _selectSection(3),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF5D3),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.star_rounded, size: 14, color: Color(0xFFF5B321)),
                                const SizedBox(width: 4),
                                Text(
                                  score > 0
                                      ? 'Lane Vibe ${score.toStringAsFixed(1)}'
                                      : 'Lane Vibe · New',
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: _cafeInk,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        if (totalReviews > 0)
                          Text(
                            '($totalReviews)',
                            style: TextStyle(
                              fontSize: 15,
                              color: mutedText,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        if (widget.isOpen != null) ...[
                          Container(
                            width: 7,
                            height: 7,
                            decoration: BoxDecoration(
                              color: widget.isOpen!
                                  ? const Color(0xFF16A34A)
                                  : const Color(0xFFDC2626),
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 5),
                          Text(
                            widget.isOpen! ? context.tr('Open now') : context.tr('Closed'),
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: widget.isOpen!
                                  ? const Color(0xFF16A34A)
                                  : const Color(0xFFDC2626),
                            ),
                          ),
                          if (widget.openingHours.isNotEmpty)
                            Text(' · ', style: TextStyle(fontSize: 15, color: mutedText)),
                        ],
                        Expanded(
                          child: Text(
                            widget.openingHours,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: primaryText,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 14),

          // Primary actions get a full row so their labels can wrap.
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  flex: 11,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 56),
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(999),
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            _cafeForest.withValues(alpha: 0.88),
                            const Color(0xFF0A6A4E).withValues(alpha: 0.78),
                          ],
                        ),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.45),
                          width: 1.2,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _cafeForest.withValues(alpha: 0.24),
                            blurRadius: 14,
                            offset: const Offset(0, 5),
                          ),
                        ],
                      ),
                      child: Material(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(999),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: () {
                            if (widget.frontKind == PlaceFrontKind.hotel) {
                              widget.onBookPrimary?.call();
                              return;
                            }
                            if (widget.frontKind == PlaceFrontKind.cafe) {
                              _openTableMenu(order: false);
                              return;
                            }
                            if (_selectedTab == 1) {
                              widget.onOpenFullCatalog?.call();
                            } else {
                              _selectSection(1);
                            }
                          },
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 10,
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  switch (widget.frontKind) {
                                    PlaceFrontKind.hotel => Icons.bed_outlined,
                                    PlaceFrontKind.salon =>
                                      Icons.content_cut_rounded,
                                    PlaceFrontKind.cafe =>
                                      Icons.menu_book_outlined,
                                  },
                                  size: 17,
                                  color: Colors.white,
                                ),
                                const SizedBox(width: 6),
                                Flexible(
                                  child: Text(
                                    switch (widget.frontKind) {
                                      PlaceFrontKind.hotel => context.tr(
                                        'View Rooms',
                                      ),
                                      PlaceFrontKind.salon => context.tr(
                                        'View Services',
                                      ),
                                      PlaceFrontKind.cafe => context.tr(
                                        'View Menu',
                                      ),
                                    },
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                if (widget.frontKind != PlaceFrontKind.cafe) ...[
                  const SizedBox(width: 6),
                  Expanded(
                    flex: 13,
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 56),
                      child: Material(
                        color: _cafeCtaYellow,
                        borderRadius: BorderRadius.circular(999),
                        child: InkWell(
                          onTap: () {
                            switch (widget.frontKind) {
                              case PlaceFrontKind.hotel:
                                _selectSection(1);
                                break;
                              case PlaceFrontKind.salon:
                                (widget.onBookPrimary ??
                                        widget.onOpenFullCatalog)
                                    ?.call();
                                break;
                              case PlaceFrontKind.cafe:
                                _openTableMenu(order: true);
                                break;
                            }
                          },
                          borderRadius: BorderRadius.circular(999),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: _cafeCtaYellowBorder),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  switch (widget.frontKind) {
                                    PlaceFrontKind.hotel =>
                                      Icons.king_bed_outlined,
                                    PlaceFrontKind.salon =>
                                      Icons.event_available_rounded,
                                    PlaceFrontKind.cafe =>
                                      Icons.qr_code_2_rounded,
                                  },
                                  size: 19,
                                  color: _cafeInk,
                                ),
                                const SizedBox(width: 5),
                                Flexible(
                                  child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        switch (widget.frontKind) {
                                          PlaceFrontKind.hotel => context.tr(
                                            'Book Room',
                                          ),
                                          PlaceFrontKind.salon => context.tr(
                                            'Book Slot',
                                          ),
                                          PlaceFrontKind.cafe => context.tr(
                                            'Scan QR',
                                          ),
                                        },
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w800,
                                          color: _cafeInk,
                                          height: 1.05,
                                        ),
                                      ),
                                      Text(
                                        switch (widget.frontKind) {
                                          PlaceFrontKind.hotel => context.tr(
                                            'Check Dates & Book',
                                          ),
                                          PlaceFrontKind.salon => context.tr(
                                            'Instant Appointment',
                                          ),
                                          PlaceFrontKind.cafe => context.tr(
                                            'Order at Table',
                                          ),
                                        },
                                        style: const TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w600,
                                          color: Color(0xFF3E4C44),
                                          height: 1.05,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: _compactContactAction(
                  icon: Icons.phone_outlined,
                  label: context.tr('Call'),
                  cardSurface: cardSurface,
                  borderColor: borderColor,
                  primaryText: primaryText,
                  onTap: widget.onCall,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _compactContactAction(
                  icon: widget.isSaved
                      ? Icons.bookmark_rounded
                      : Icons.bookmark_border_rounded,
                  label: context.tr('Save'),
                  cardSurface: cardSurface,
                  borderColor: borderColor,
                  primaryText: widget.isSaved ? _cafeForest : primaryText,
                  onTap: widget.onToggleSave,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _compactContactAction(
                  icon: Icons.share_outlined,
                  label: context.tr('Share'),
                  cardSurface: cardSurface,
                  borderColor: borderColor,
                  primaryText: primaryText,
                  onTap: widget.onShare,
                ),
              ),
              if (widget.frontKind == PlaceFrontKind.cafe) ...[
                const SizedBox(width: 8),
                Expanded(
                  child: _compactContactAction(
                    icon: Icons.qr_code_2_rounded,
                    label: context.tr('Order'),
                    cardSurface: cardSurface,
                    borderColor: borderColor,
                    primaryText: _cafeForest,
                    onTap: () => _openTableMenu(order: true),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _compactContactAction({
    required IconData icon,
    required String label,
    required Color cardSurface,
    required Color borderColor,
    required Color primaryText,
    required VoidCallback onTap,
  }) {
    return Material(
      color: cardSurface,
      borderRadius: BorderRadius.circular(11),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(11),
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 7),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: primaryText),
              const SizedBox(height: 1.5),
              Text(
                label,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: primaryText,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionTabs(
    BuildContext context, {
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    final tabs = [
      context.tr('Overview'),
      _primaryTabTitle,
      context.tr('Photos'),
      context.tr('Lane Vibe'),
      context.tr('Passes'),
    ];
    return Container(
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: borderColor)),
      ),
      child: ValueListenableBuilder<int>(
        valueListenable: _selectedTabNotifier,
        builder: (context, selectedIdx, _) {
          return SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(
              children: List.generate(tabs.length, (idx) {
                final active = selectedIdx == idx;
                return InkWell(
                  onTap: () => _selectSection(idx),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
                    decoration: BoxDecoration(
                      border: Border(
                        bottom: BorderSide(
                          color: active ? _cafeForest : Colors.transparent,
                          width: 2.5,
                        ),
                      ),
                    ),
                    child: Text(
                      tabs[idx],
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                        color: active ? _cafeForest : mutedText,
                      ),
                    ),
                  ),
                );
              }),
            ),
          );
        },
      ),
    );
  }

  Widget _buildSelectedTabBody(
    BuildContext context, {
    required Color bgColor,
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // 0: Overview (includes horizontal Rooms strip for hotels, Menu/Services preview)
        KeyedSubtree(
          key: _overviewSectionKey,
          child: _buildOverviewTab(
            context,
            bgColor: bgColor,
            cardSurface: cardSurface,
            primaryText: primaryText,
            mutedText: mutedText,
            borderColor: borderColor,
          ),
        ),

        // 1: Full Catalog section inline (Salon Services / Café Menu; Hotels use the Rooms horizontal strip above anchored by _catalogSectionKey)
        if (widget.frontKind == PlaceFrontKind.salon)
          KeyedSubtree(
            key: _catalogSectionKey,
            child: _buildSalonServicesTab(
              context,
              cardSurface: cardSurface,
              primaryText: primaryText,
              mutedText: mutedText,
              borderColor: borderColor,
            ),
          )
        else if (widget.frontKind == PlaceFrontKind.cafe)
          KeyedSubtree(
            key: _catalogSectionKey,
            child: _buildMenuTab(
              context,
              cardSurface: cardSurface,
              primaryText: primaryText,
              mutedText: mutedText,
              borderColor: borderColor,
            ),
          ),

        // 2: Photos section inline
        KeyedSubtree(
          key: _photosSectionKey,
          child: _buildPhotosTab(context, primaryText: primaryText, mutedText: mutedText),
        ),

        // 3: Lane Vibe section inline
        KeyedSubtree(
          key: _vibeSectionKey,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
            child: widget.reviewSection,
          ),
        ),

        // 4: Passes section inline
        KeyedSubtree(
          key: _passesSectionKey,
          child: _buildPassesTab(
            context,
            cardSurface: cardSurface,
            primaryText: primaryText,
            mutedText: mutedText,
            borderColor: borderColor,
          ),
        ),

        // About section at the bottom of the business profile (4 lines + Show more)
        if (widget.about.trim().isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: borderColor),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    context.tr('About'),
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: primaryText,
                    ),
                  ),
                  const SizedBox(height: 8),
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final textStyle = TextStyle(
                        fontSize: 14.5,
                        height: 1.5,
                        color: primaryText.withValues(alpha: 0.88),
                      );
                      final painter = TextPainter(
                        text: TextSpan(text: widget.about.trim(), style: textStyle),
                        maxLines: 4,
                        textDirection: Directionality.of(context),
                      )..layout(maxWidth: constraints.maxWidth);
                      final overflows = painter.didExceedMaxLines;
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.about.trim(),
                            maxLines: _aboutExpanded ? null : 4,
                            overflow: _aboutExpanded
                                ? TextOverflow.visible
                                : TextOverflow.ellipsis,
                            style: textStyle,
                          ),
                          if (overflows) ...[
                            const SizedBox(height: 8),
                            InkWell(
                              onTap: () =>
                                  setState(() => _aboutExpanded = !_aboutExpanded),
                              borderRadius: BorderRadius.circular(6),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 2),
                                child: Text(
                                  context.tr(
                                    _aboutExpanded ? 'Show less' : 'Show more',
                                  ),
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: _cafeForest,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ],
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  void _showAllFacilitiesSheet(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final sheetBg = isDark ? context.heyLane.surface : Colors.white;
    final primaryText = isDark ? context.heyLane.text : _cafeInk;
    final borderColor = isDark ? context.heyLane.border : _cafeBorder;

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: sheetBg,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 12, 18, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: borderColor,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                context.tr('Facilities & Amenities ({0})', {'0': widget.facilities.length}),
                style: HeyLaneType.title3(color: primaryText),
              ),
              const SizedBox(height: 14),
              Flexible(
                child: SingleChildScrollView(
                  child: Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: widget.facilities.map((label) {
                      final iconData = cafeFacilityIcon(label, widget.facilityIcons);
                      return Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        decoration: BoxDecoration(
                          color: isDark ? context.heyLane.background : _cafeFacilityBg,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: borderColor),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(iconData, size: 18, color: _cafeForest),
                            const SizedBox(width: 7),
                            Text(
                              label,
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: primaryText,
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildOverviewTab(
    BuildContext context, {
    required Color bgColor,
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    final websiteText = _cleanWebsiteLabel(widget.website);
    final shortAddr = _shortAddress(widget.address);
    final loyaltyMap = widget.loyalty;
    final loyaltyPts = (loyaltyMap?['userPoints'] as num?)?.toInt() ?? 0;
    final loyaltySubtitle = loyaltyMap != null && loyaltyMap['isActive'] == true
        ? (loyaltyPts > 0
            ? 'You have $loyaltyPts pts · Tap to view rewards & passes.'
            : 'Unlock exclusive offers and benefits at this $_placeNoun.')
        : 'Unlock exclusive offers and benefits at this $_placeNoun.';
    final visibleFacilities = widget.facilities.take(6).toList();
    final hasMoreFacilities = widget.facilities.length > 6;
    final visibleMenu = _menuItems.take(5).toList();
    final visibleRooms = _hotelRooms;
    final visibleServices = _salonServices.take(5).toList();
    final visibleHighlights = widget.highlightImages;
    final hasMoreHighlights = widget.highlightImages.length > 4;

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 1. Facilities & Amenities Compact Strip (max 6 + View all > popup)
          if (visibleFacilities.isNotEmpty) ...[
            SizedBox(
              height: 35 + MediaQuery.textScalerOf(context).scale(30),
              child: ListView.separated(
                key: const ValueKey('profile-amenities'),
                scrollDirection: Axis.horizontal,
                itemCount: visibleFacilities.length + (hasMoreFacilities ? 1 : 0),
                separatorBuilder: (_, __) => const SizedBox(width: 7),
                itemBuilder: (_, idx) {
                  if (idx == visibleFacilities.length) {
                    return Material(
                      color: const Color(0xFFEAF3EE),
                      borderRadius: BorderRadius.circular(10),
                      child: InkWell(
                        onTap: () => _showAllFacilitiesSheet(context),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          constraints: const BoxConstraints(minWidth: 62, maxWidth: 74),
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFC5DFD0)),
                          ),
                          child: const Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.arrow_forward_rounded, size: 18, color: _cafeForest),
                              SizedBox(height: 4),
                              Text(
                                'View all',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                  color: _cafeForest,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }
                  final label = visibleFacilities[idx];
                  final iconData = cafeFacilityIcon(label, widget.facilityIcons);
                  return Container(
                    constraints: const BoxConstraints(minWidth: 58, maxWidth: 74),
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                    decoration: BoxDecoration(
                      color: context.heyLane.isDark ? cardSurface : _cafeFacilityBg,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: borderColor),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(iconData, size: 18, color: _cafeForest),
                        const SizedBox(height: 4),
                        Text(
                          label,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            height: 1.1,
                            fontWeight: FontWeight.w600,
                            color: primaryText,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
          ],

          // 2a. Google-style Address (Left) + Mini Map (Right) Card
          Material(
            color: cardSurface,
            borderRadius: BorderRadius.circular(14),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: widget.onDirections,
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: borderColor),
                ),
                clipBehavior: Clip.antiAlias,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(12, 12, 10, 12),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 34,
                              height: 34,
                              decoration: BoxDecoration(
                                color: _cafeForest.withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              alignment: Alignment.center,
                              child: const Icon(
                                Icons.location_on_rounded,
                                size: 19,
                                color: _cafeForest,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    widget.address.trim().isNotEmpty
                                        ? widget.address.trim()
                                        : (shortAddr.isNotEmpty
                                              ? shortAddr
                                              : context.tr('Open map')),
                                    maxLines: 3,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w600,
                                      height: 1.32,
                                      color: primaryText,
                                    ),
                                  ),
                                  if (widget.distanceLabel != null &&
                                      widget.distanceLabel!.isNotEmpty) ...[
                                    const SizedBox(height: 5),
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.directions_rounded,
                                          size: 13,
                                          color: mutedText,
                                        ),
                                        const SizedBox(width: 4),
                                        Flexible(
                                          child: Text(
                                            widget.distanceLabel!.replaceFirst(
                                              ' from you',
                                              '',
                                            ),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              fontSize: 12.5,
                                              fontWeight: FontWeight.w600,
                                              color: mutedText,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 118,
                      height: 104,
                      child: Builder(
                        builder: (context) {
                          final hasValidCoords = widget.latitude != null &&
                              widget.longitude != null &&
                              !(widget.latitude == 0 && widget.longitude == 0);
                          final mapsConfigured =
                              (ref
                                      .watch(googleMapsConfiguredProvider)
                                      .value ??
                                  false) ||
                              kGoogleMapsKey.isNotEmpty;
                          final isDark = context.heyLane.isDark;
                          return ColoredBox(
                            color: isDark
                                ? const Color(0xFF19221F)
                                : const Color(0xFFECEFE9),
                            child: hasValidCoords && mapsConfigured
                                ? GoogleMap(
                                    key: ValueKey(
                                      'cafe-mini-map-${widget.latitude}-${widget.longitude}-${isDark ? 'dark' : 'day'}',
                                    ),
                                    initialCameraPosition: CameraPosition(
                                      target: LatLng(
                                        widget.latitude!,
                                        widget.longitude!,
                                      ),
                                      zoom: 14.8,
                                    ),
                                    style: isDark
                                        ? heylaneGoogleMapNightStyle
                                        : heylaneGoogleMapDayStyle,
                                    gestureRecognizers:
                                        <Factory<OneSequenceGestureRecognizer>>{
                                      Factory<OneSequenceGestureRecognizer>(
                                        EagerGestureRecognizer.new,
                                      ),
                                    },
                                    zoomControlsEnabled: false,
                                    scrollGesturesEnabled: false,
                                    zoomGesturesEnabled: false,
                                    rotateGesturesEnabled: false,
                                    tiltGesturesEnabled: false,
                                    myLocationButtonEnabled: false,
                                    mapToolbarEnabled: false,
                                    onTap: (_) => widget.onOpenFullMap(),
                                    markers: {
                                      Marker(
                                        markerId: const MarkerId('cafe-pin'),
                                        position: LatLng(
                                          widget.latitude!,
                                          widget.longitude!,
                                        ),
                                        icon: BitmapDescriptor
                                            .defaultMarkerWithHue(
                                              BitmapDescriptor.hueGreen,
                                            ),
                                      ),
                                    },
                                  )
                                : HeyLaneStreetTileMap(
                                    center: hasValidCoords
                                        ? LatLng(
                                            widget.latitude!,
                                            widget.longitude!,
                                          )
                                        : null,
                                    zoom: 14.8,
                                    isDark: isDark,
                                    onMapTap: hasValidCoords
                                        ? widget.onOpenFullMap
                                        : widget.onDirections,
                                  ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          const SizedBox(height: 10),

          // 2b. Separate Full-width Timings, Phone & Website Card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: cardSurface,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: borderColor),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                InkWell(
                  onTap: () =>
                      setState(() => _hoursExpanded = !_hoursExpanded),
                  borderRadius: BorderRadius.circular(8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      children: [
                        Icon(
                          Icons.access_time_rounded,
                          size: 18,
                          color: primaryText,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Row(
                            children: [
                              Text(
                                context.tr('Today'),
                                style: TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w700,
                                  color: primaryText,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Flexible(
                                child: Text(
                                  widget.openingHours,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600,
                                    color: mutedText,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        AnimatedRotation(
                          turns: _hoursExpanded ? 0.5 : 0.0,
                          duration: const Duration(milliseconds: 200),
                          child: Icon(
                            Icons.keyboard_arrow_down_rounded,
                            size: 20,
                            color: mutedText,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                AnimatedSize(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOutCubic,
                  alignment: Alignment.topCenter,
                  child: !_hoursExpanded
                      ? const SizedBox.shrink()
                      : Padding(
                          padding: const EdgeInsets.only(top: 6, left: 28),
                          child: Column(
                            children: [
                              for (var i = 0; i < 7; i++)
                                () {
                                  const days = [
                                    'Monday',
                                    'Tuesday',
                                    'Wednesday',
                                    'Thursday',
                                    'Friday',
                                    'Saturday',
                                    'Sunday',
                                  ];
                                  final day = days[i];
                                  final isToday =
                                      i == DateTime.now().weekday - 1;
                                  final hours = widget.weeklyHours[day] ??
                                      widget.openingHours;
                                  return Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: isToday
                                          ? _cafeForest.withValues(alpha: 0.09)
                                          : Colors.transparent,
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            isToday
                                                ? '$day · ${context.tr('Today')}'
                                                : day,
                                            style: TextStyle(
                                              fontSize: 13.5,
                                              fontWeight: isToday
                                                  ? FontWeight.w700
                                                  : FontWeight.w500,
                                              color: isToday
                                                  ? _cafeForest
                                                  : primaryText,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Text(
                                          hours,
                                          style: TextStyle(
                                            fontSize: 13,
                                            fontWeight: isToday
                                                ? FontWeight.w700
                                                : FontWeight.w600,
                                            color: isToday
                                                ? _cafeForest
                                                : mutedText,
                                          ),
                                        ),
                                      ],
                                    ),
                                  );
                                }(),
                            ],
                          ),
                        ),
                ),
                if (widget.phone.isNotEmpty) ...[
                  Divider(height: 16, thickness: 1, color: borderColor),
                  InkWell(
                    onTap: widget.onCall,
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          Icon(
                            Icons.phone_outlined,
                            size: 18,
                            color: primaryText,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              widget.phone,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w600,
                                color: primaryText,
                              ),
                            ),
                          ),
                          Icon(
                            Icons.chevron_right_rounded,
                            size: 18,
                            color: mutedText,
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                Divider(height: 16, thickness: 1, color: borderColor),
                if (websiteText.isNotEmpty)
                  InkWell(
                    onTap: _openWebsite,
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          Icon(
                            Icons.language_outlined,
                            size: 18,
                            color: primaryText,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              websiteText,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w600,
                                color: _cafeForest,
                              ),
                            ),
                          ),
                          Icon(
                            Icons.open_in_new_rounded,
                            size: 16,
                            color: mutedText,
                          ),
                        ],
                      ),
                    ),
                  )
                else
                  InkWell(
                    onTap: widget.onOpenChat,
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.chat_bubble_outline_rounded,
                            size: 18,
                            color: _cafeForest,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              switch (widget.frontKind) {
                                PlaceFrontKind.hotel =>
                                  context.tr('Message Hotel'),
                                PlaceFrontKind.salon =>
                                  context.tr('Message Salon'),
                                PlaceFrontKind.cafe =>
                                  context.tr('Message Café'),
                              },
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w700,
                                color: _cafeForest,
                              ),
                            ),
                          ),
                          Icon(
                            Icons.chevron_right_rounded,
                            size: 18,
                            color: mutedText,
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),

          const SizedBox(height: 12),

          // 3. HeyLane Passes Available Banner
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            decoration: BoxDecoration(
              color: _cafeGoldCard,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: _cafeGoldBorder),
            ),
            child: Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF6E7B0),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.confirmation_number_outlined,
                    size: 20,
                    color: Color(0xFFC08610),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        context.tr('HeyLane Passes Available'),
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: _cafeInk,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        loyaltySubtitle,
                        style: const TextStyle(
                          fontSize: 14,
                          color: Color(0xFF47524C),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Material(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(999),
                  child: InkWell(
                    onTap: () => _selectSection(4),
                    borderRadius: BorderRadius.circular(999),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: const Color(0xFFE0D4A8)),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'View Passes',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: _cafeInk,
                            ),
                          ),
                          SizedBox(width: 2),
                          Icon(Icons.chevron_right_rounded, size: 14, color: _cafeInk),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // 3b. Catalog Preview before Highlights (Menu for Cafe, Rooms for Hotel, Services for Salon)
          if (widget.frontKind == PlaceFrontKind.hotel &&
              (_hotelRoomsFull || (_hotelAnnouncement?.isNotEmpty ?? false))) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: _hotelRoomsFull ? const Color(0xFFFEE2E2) : const Color(0xFFEAF3EE),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: _hotelRoomsFull ? const Color(0xFFFCA5A5) : const Color(0xFFC5DFD0),
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    _hotelRoomsFull ? Icons.block_rounded : Icons.campaign_outlined,
                    size: 18,
                    color: _hotelRoomsFull ? const Color(0xFFB91C1C) : _cafeForest,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _hotelRoomsFull
                          ? context.tr('Online room sales are currently paused by the hotel.')
                          : _hotelAnnouncement!,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: _hotelRoomsFull ? const Color(0xFF991B1B) : _cafeInk,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (widget.frontKind == PlaceFrontKind.hotel) ...[
            const SizedBox(height: 16),
            KeyedSubtree(
              key: _catalogSectionKey,
              child: _buildCatalogStripHeader(
                title: context.tr('Rooms & Stays'),
                onViewAll: () => widget.onBookPrimary?.call(),
                primaryText: primaryText,
              ),
            ),
            const SizedBox(height: 10),
            if (_hotelRoomsLoading)
              SizedBox(
                height: 154,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: 3,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (_, __) => Container(
                    width: 164,
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                  ),
                ),
              )
            else if (_hotelRoomsFailed)
              InkWell(
                onTap: _loadHotelRooms,
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: cardSurface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: borderColor),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.refresh_rounded, size: 18, color: _cafeForest),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          context.tr('Could not load rooms. Tap to retry.'),
                          style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: primaryText),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else if (visibleRooms.isEmpty)
              InkWell(
                onTap: () => widget.onBookPrimary?.call(),
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: cardSurface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: borderColor),
                  ),
                  child: Text(
                    context.tr('Rooms will appear here once published. Tap to check booking.'),
                    style: TextStyle(fontSize: 13.5, color: mutedText),
                  ),
                ),
              )
            else
              SizedBox(
                height: 114 + MediaQuery.textScalerOf(context).scale(94),
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: visibleRooms.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (_, idx) {
                    final room = visibleRooms[idx];
                    final imgs = (room['images'] as List?)?.whereType<String>().toList() ?? const <String>[];
                    final img = imgs.isNotEmpty ? imgs.first : '';
                    final name = room['name']?.toString() ?? 'Room';
                    final price = room['pricePerNight'];
                    final bed = room['bedType']?.toString() ?? '';
                    return _buildPreviewSquareCard(
                      imageUrl: img,
                      title: name,
                      subtitle: price is num
                          ? '₹${price.toStringAsFixed(0)}/night'
                          : (bed.isNotEmpty ? bed : context.tr('View details')),
                      subtitleIsPrice: price is num,
                      fallbackIcon: Icons.bed_outlined,
                      cardSurface: cardSurface,
                      primaryText: primaryText,
                      mutedText: mutedText,
                      borderColor: borderColor,
                      onTap: () => widget.onBookPrimary?.call(),
                    );
                  },
                ),
              ),
          ] else if (widget.frontKind == PlaceFrontKind.salon && visibleServices.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildCatalogStripHeader(
              title: context.tr('Popular Services'),
              onViewAll: () => _selectSection(1),
              primaryText: primaryText,
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 114 + MediaQuery.textScalerOf(context).scale(94),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleServices.length + 1,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleServices.length) {
                    return _buildViewAllStripCard(
                      subtitle: '${_salonServices.length} services',
                      onTap: () => _selectSection(1),
                      mutedText: mutedText,
                    );
                  }
                  final srv = visibleServices[idx];
                  final img = _extractSalonServiceImage(srv);
                  final name = srv['name']?.toString() ?? 'Service';
                  final base = (srv['price'] as num?)?.toDouble();
                  final offer = (srv['offerPrice'] as num?)?.toDouble();
                  final eff = (offer != null && offer > 0 && base != null && offer < base) ? offer : base;
                  final duration = (srv['durationMinutes'] as num?)?.toInt();
                  return _buildPreviewSquareCard(
                    imageUrl: img,
                    title: name,
                    subtitle: eff != null
                        ? '₹${eff.toStringAsFixed(0)}${duration != null ? ' · ${duration}m' : ''}'
                        : (duration != null ? '$duration min' : context.tr('Book now')),
                    subtitleIsPrice: eff != null,
                    fallbackIcon: Icons.spa_outlined,
                    cardSurface: cardSurface,
                    primaryText: primaryText,
                    mutedText: mutedText,
                    borderColor: borderColor,
                    onTap: () => _selectSection(1),
                  );
                },
              ),
            ),
          ] else if (widget.frontKind == PlaceFrontKind.cafe && visibleMenu.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildCatalogStripHeader(
              title: context.tr('Menu Highlights'),
              onViewAll: () => _openTableMenu(order: false),
              primaryText: primaryText,
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 114 + MediaQuery.textScalerOf(context).scale(94),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleMenu.length,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  final item = visibleMenu[idx];
                  final price = _menuPriceLabel(item['price']);
                  final category = item['categoryName']?.toString().trim() ?? '';
                  return _buildPreviewSquareCard(
                    imageUrl: (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '').toString().trim(),
                    title: item['name']?.toString() ?? '',
                    subtitle: [price, if (category.isNotEmpty) category].whereType<String>().join(' · '),
                    subtitleIsPrice: price != null,
                    fallbackIcon: Icons.restaurant_menu_rounded,
                    cardSurface: cardSurface,
                    primaryText: primaryText,
                    mutedText: mutedText,
                    borderColor: borderColor,
                    onTap: () => _selectSection(1),
                  );
                },
              ),
            ),
          ],

          // 4. Highlights (max 4 + View all > opens Photos tab)
          if (visibleHighlights.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildCatalogStripHeader(
              title: context.tr('Highlights'),
              onViewAll: hasMoreHighlights ? () => _selectSection(2) : null,
              primaryText: primaryText,
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 100 + MediaQuery.textScalerOf(context).scale(52),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                physics: const BouncingScrollPhysics(),
                itemCount: visibleHighlights.length,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleHighlights.length) {
                    return Material(
                      color: const Color(0xFFEAF3EE),
                      borderRadius: BorderRadius.circular(14),
                      child: InkWell(
                        onTap: () => _selectSection(2),
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          width: 126,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: const Color(0xFFC5DFD0)),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Container(
                                width: 34,
                                height: 34,
                                decoration: const BoxDecoration(
                                  color: _cafeForest,
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.arrow_forward_rounded,
                                  size: 18,
                                  color: Colors.white,
                                ),
                              ),
                              const SizedBox(height: 7),
                              Text(
                                context.tr('View all'),
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: _cafeForest,
                                ),
                              ),
                              Text(
                                '${widget.highlightImages.length} photos',
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w500,
                                  color: mutedText,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }
                  return GestureDetector(
                    onTap: () => widget.onOpenMediaGallery(idx),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: SizedBox(
                        width: 164,
                        height: 132,
                        child: HeyLaneNetworkImage(
                          url: visibleHighlights[idx],
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],

          const SizedBox(height: 16),
          widget.policiesSection,
        ],
      ),
    );
  }

  Widget _buildCatalogStripHeader({
    required String title,
    required VoidCallback? onViewAll,
    required Color primaryText,
  }) {
    return SizedBox(
      width: double.infinity,
      child: Wrap(
        alignment: WrapAlignment.spaceBetween,
        crossAxisAlignment: WrapCrossAlignment.center,
        spacing: 8,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: primaryText,
            ),
          ),
          if (onViewAll != null)
            TextButton.icon(
              onPressed: onViewAll,
              iconAlignment: IconAlignment.end,
              icon: const Icon(Icons.chevron_right_rounded, size: 18),
              label: Text(context.tr('View all')),
              style: TextButton.styleFrom(
                foregroundColor: context.heyLane.accent,
                padding: const EdgeInsets.symmetric(horizontal: 6),
                textStyle: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildViewAllStripCard({
    required String subtitle,
    required VoidCallback onTap,
    required Color mutedText,
  }) {
    return Material(
      color: const Color(0xFFEAF3EE),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          width: 126,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFC5DFD0)),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: const BoxDecoration(
                  color: _cafeForest,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.arrow_forward_rounded,
                  size: 18,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 7),
              Text(
                context.tr('View all'),
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: _cafeForest,
                ),
              ),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: mutedText,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPreviewSquareCard({
    required String imageUrl,
    required String title,
    required String subtitle,
    required bool subtitleIsPrice,
    required IconData fallbackIcon,
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
    required VoidCallback onTap,
  }) {
    return Material(
      color: cardSurface,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          width: MediaQuery.textScalerOf(context).scale(156).clamp(156.0, 230.0),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: borderColor),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipRRect(
                borderRadius: const BorderRadius.vertical(top: Radius.circular(13)),
                child: SizedBox(
                  width: double.infinity,
                  height: 96,
                  child: imageUrl.isNotEmpty
                      ? HeyLaneNetworkImage(url: imageUrl, fit: BoxFit.cover)
                      : Container(
                          color: const Color(0xFFF0EDE4),
                          alignment: Alignment.center,
                          child: Icon(fallbackIcon, color: _cafeForest, size: 26),
                        ),
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(9, 6, 9, 6),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 17,
                          height: 1.25,
                          fontWeight: FontWeight.w700,
                          color: primaryText,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: subtitleIsPrice ? 16 : 14,
                          height: 1.25,
                          fontWeight: subtitleIsPrice ? FontWeight.w800 : FontWeight.w500,
                          color: subtitleIsPrice ? _cafeForest : mutedText,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _extractSalonServiceImage(Map<String, dynamic> s) {
    final direct = (s['imageUrl'] ?? s['image'] ?? s['photoUrl'] ?? '').toString().trim();
    if (direct.isNotEmpty) return direct;
    final media = s['media'];
    if (media is List) {
      for (final m in media) {
        if (m is Map && (m['kind'] ?? 'IMAGE') != 'VIDEO') {
          final u = (m['url'] ?? '').toString().trim();
          if (u.isNotEmpty) return u;
        }
      }
    }
    return '';
  }

  Widget _catalogActions({required Widget browse, required Widget primary}) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth <
            MediaQuery.textScalerOf(context).scale(320)) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [browse, const SizedBox(height: 6), primary],
          );
        }
        return Row(
          children: [
            Expanded(child: browse),
            const SizedBox(width: 8),
            Expanded(child: primary),
          ],
        );
      },
    );
  }

  Widget _buildSalonServicesTab(
    BuildContext context, {
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    final categories = <String>{'All'};
    for (final s in _salonServices) {
      final c = s['category']?.toString().trim() ?? '';
      if (c.isNotEmpty) categories.add(c);
    }
    final filtered = _salonCategoryFilter == 'All'
        ? _salonServices
        : _salonServices
              .where(
                (s) =>
                    (s['category']?.toString().trim() ?? '') ==
                    _salonCategoryFilter,
              )
              .toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _catalogActions(
            browse: OutlinedButton.icon(
              onPressed: widget.onOpenFullCatalog,
              style: OutlinedButton.styleFrom(
                foregroundColor: _cafeForest,
                side: BorderSide(color: borderColor),
                backgroundColor: cardSurface,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.grid_view_rounded, size: 17),
              label: Text(context.tr('Full Service Catalogue')),
            ),
            primary: FilledButton.icon(
              onPressed: widget.onBookPrimary ?? widget.onOpenFullCatalog,
              style: FilledButton.styleFrom(
                backgroundColor: _cafeForest,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.event_available_rounded, size: 17),
              label: Text(context.tr('Book Appointment')),
            ),
          ),
          if (categories.length > 1) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 30 + MediaQuery.textScalerOf(context).scale(18),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: categories.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final cat = categories.elementAt(idx);
                  final selected = cat == _salonCategoryFilter;
                  return ChoiceChip(
                    label: Text(cat),
                    selected: selected,
                    onSelected: (_) =>
                        setState(() => _salonCategoryFilter = cat),
                    selectedColor: _cafeForest,
                    backgroundColor: cardSurface,
                    labelStyle: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: selected ? Colors.white : primaryText,
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 12),
          if (_salonLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (filtered.isEmpty && _salonLoadFailed)
            _catalogLoadError(
              context.tr('Could not load services.'),
              _loadSalonServices,
            )
          else if (filtered.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: borderColor),
              ),
              child: Text(
                context.tr('No salon services available yet.'),
                style: TextStyle(color: mutedText),
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: filtered.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (_, idx) {
                final service = filtered[idx];
                return SalonServiceRowCard(
                  service: service,
                  onBook: () => showSalonBookingSheet(
                    context,
                    businessId: widget.businessId,
                    businessName: widget.placeName,
                    service: service,
                    allServices: _salonServices,
                  ),
                );
              },
            ),
        ],
      ),
    );
  }

  Widget _buildMenuTab(
    BuildContext context, {
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    final categories = <String>{'All'};
    for (final item in _menuItems) {
      final c = item['categoryName']?.toString().trim() ?? '';
      if (c.isNotEmpty) categories.add(c);
    }
    final filtered = _menuCategoryFilter == 'All'
        ? _menuItems
        : _menuItems
              .where(
                (it) =>
                    (it['categoryName']?.toString().trim() ?? '') ==
                    _menuCategoryFilter,
              )
              .toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 4, 14, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
              context.tr('Menu'),
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: primaryText,
              ),
            ),
          ),
          if (categories.length > 1) ...[
            SizedBox(
              height: 30 + MediaQuery.textScalerOf(context).scale(18),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: categories.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final cat = categories.elementAt(idx);
                  final selected = cat == _menuCategoryFilter;
                  return ChoiceChip(
                    label: Text(cat),
                    selected: selected,
                    onSelected: (_) =>
                        setState(() => _menuCategoryFilter = cat),
                    selectedColor: _cafeForest,
                    backgroundColor: cardSurface,
                    labelStyle: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: selected ? Colors.white : primaryText,
                    ),
                  );
                },
              ),
            ),
          ],
          if (categories.length > 1) const SizedBox(height: 8),
          if (_menuLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (filtered.isEmpty && _menuLoadFailed)
            _catalogLoadError(context.tr('Could not load the menu.'), _loadMenu)
          else if (filtered.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: borderColor),
              ),
              child: Text(
                context.tr('No menu items available yet.'),
                style: TextStyle(color: mutedText),
              ),
            )
          else
            () {
              final previewItems = filtered.take(4).toList();
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  GridView.builder(
                    padding: EdgeInsets.zero,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: previewItems.length,
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          crossAxisSpacing: 10,
                          mainAxisSpacing: 10,
                          childAspectRatio: 0.78,
                        ),
                    itemBuilder: (_, idx) {
                      final item = previewItems[idx];
                      final img = (item['imageUrl'] ??
                              item['image'] ??
                              item['photoUrl'] ??
                              '')
                          .toString()
                          .trim();
                      final name = item['name']?.toString() ?? '';
                      final desc = item['description']?.toString().trim() ?? '';
                      final cat = item['categoryName']?.toString().trim() ?? '';
                      final price = _menuPriceLabel(item['price']);
                      return InkWell(
                        onTap: () => _openTableMenu(order: false),
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          decoration: BoxDecoration(
                            color: cardSurface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: borderColor),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: SizedBox(
                                  width: double.infinity,
                                  child: img.isNotEmpty
                                      ? HeyLaneNetworkImage(
                                          url: img,
                                          fit: BoxFit.cover,
                                        )
                                      : Container(
                                          color: const Color(0xFFF0EDE4),
                                          alignment: Alignment.center,
                                          child: const Icon(
                                            Icons.restaurant_menu_rounded,
                                            color: _cafeForest,
                                            size: 32,
                                          ),
                                        ),
                                ),
                              ),
                              Padding(
                                padding: const EdgeInsets.fromLTRB(
                                  10,
                                  8,
                                  10,
                                  10,
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w700,
                                        color: primaryText,
                                      ),
                                    ),
                                    if (cat.isNotEmpty || desc.isNotEmpty) ...[
                                      const SizedBox(height: 2),
                                      Text(
                                        cat.isNotEmpty ? cat : desc,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 12.5,
                                          color: mutedText,
                                        ),
                                      ),
                                    ],
                                    if (price != null) ...[
                                      const SizedBox(height: 4),
                                      Text(
                                        price,
                                        style: TextStyle(
                                          fontSize: 15,
                                          fontWeight: FontWeight.w800,
                                          color: context.heyLane.accent,
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: OutlinedButton.icon(
                      onPressed: () => _openTableMenu(order: false),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: _cafeForest,
                        side: BorderSide(color: borderColor),
                        backgroundColor: cardSurface,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 10,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                      icon: const Icon(Icons.menu_book_outlined, size: 17),
                      label: Text(
                        context.tr('View Full Menu'),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              );
            }(),
        ],
      ),
    );
  }

  String? _menuPriceLabel(dynamic value) {
    final amount = num.tryParse(value?.toString() ?? '');
    if (amount == null || !amount.isFinite) return null;
    return '₹${amount.toStringAsFixed(amount == amount.roundToDouble() ? 0 : 2)}';
  }

  Widget _catalogLoadError(String message, VoidCallback onRetry) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(message, style: HeyLaneType.body(color: context.heyLane.text)),
        TextButton(onPressed: onRetry, child: Text(context.tr('Retry'))),
      ],
    );
  }

  Widget _buildPhotosTab(
    BuildContext context, {
    required Color primaryText,
    required Color mutedText,
  }) {
    final galleryMedia = widget.resolvedMedia.isNotEmpty
        ? widget.resolvedMedia
        : widget.photos.map((u) => <String, dynamic>{'url': u, 'type': 'IMAGE'}).toList();
    if (galleryMedia.isEmpty) {
      return Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: Text(
            context.tr('No photos or videos uploaded yet.'),
            style: TextStyle(color: mutedText, fontSize: 16),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            context.tr('Photos'),
            style: TextStyle(
              fontFamily: 'Bricolage Grotesque',
              fontSize: 18,
              fontWeight: FontWeight.w700,
              color: primaryText,
            ),
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 180,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              itemCount: galleryMedia.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (_, idx) {
                final url = galleryMedia[idx]['url']?.toString() ?? '';
                return GestureDetector(
                  onTap: () => widget.onOpenMediaGallery(idx),
                  child: RepaintBoundary(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: SizedBox(
                        width: 220,
                        height: 180,
                        child: HeyLaneNetworkImage(
                          url: url,
                          fit: BoxFit.cover,
                          width: 220,
                          height: 180,
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 10),
          Align(
            alignment: Alignment.centerRight,
            child: OutlinedButton(
              onPressed: () => widget.onOpenMediaGallery(0),
              style: OutlinedButton.styleFrom(
                foregroundColor: _cafeForest,
                side: const BorderSide(color: _cafeBorder),
                backgroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 9,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
              child: Text(
                context.tr('View all'),
                style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPassesTab(
    BuildContext context, {
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    final loyalty = widget.loyalty;
    final hasLoyalty = loyalty != null && loyalty['isActive'] == true;
    final points = (loyalty?['userPoints'] as num?)?.toInt() ?? 0;
    final ptsPer100 = loyalty?['pointsPer100'];
    final rewards = (loyalty?['rewards'] as List?)?.whereType<Map>().toList() ?? const [];
    final coupons = (loyalty?['coupons'] as List?)?.whereType<Map>().toList() ?? const [];
    final hasOffer = (widget.offerText?.trim().isNotEmpty == true) ||
        (widget.offerPrice?.trim().isNotEmpty == true);

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (hasLoyalty) ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: _cafeGoldCard,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _cafeGoldBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          (loyalty['programName'] ?? 'Loyalty Pass').toString(),
                          style: const TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            color: _cafeInk,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: _cafeForest,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '$points pts',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (ptsPer100 is num && ptsPer100 > 0) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Earn $ptsPer100 pts on every ₹100 spent here.',
                      style: const TextStyle(fontSize: 15, color: _cafeMuted),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 12),
          ],
          if (hasOffer) ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: borderColor),
              ),
              child: Row(
                children: [
                  const Icon(Icons.local_offer_outlined, color: _cafeForest),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      [
                        if (widget.offerPrice?.trim().isNotEmpty == true) widget.offerPrice!.trim(),
                        if (widget.offerText?.trim().isNotEmpty == true) widget.offerText!.trim(),
                      ].join(' · '),
                      style: HeyLaneType.label(color: primaryText),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
          ],
          if (rewards.isNotEmpty) ...[
            Text(context.tr('Rewards'), style: HeyLaneType.title3(color: primaryText)),
            const SizedBox(height: 8),
            ...rewards.map((r) => Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: cardSurface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: borderColor),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          (r['title'] ?? r['name'] ?? 'Reward').toString(),
                          style: TextStyle(fontWeight: FontWeight.w700, color: primaryText),
                        ),
                      ),
                      if (r['pointsRequired'] != null)
                        Text(
                          '${r['pointsRequired']} pts',
                          style: const TextStyle(fontWeight: FontWeight.w700, color: _cafeForest),
                        ),
                    ],
                  ),
                )),
          ],
          if (coupons.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(context.tr('Coupons'), style: HeyLaneType.title3(color: primaryText)),
            const SizedBox(height: 8),
            ...coupons.map((c) => Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: cardSurface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: borderColor),
                  ),
                  child: Text(
                    (c['title'] ?? c['code'] ?? 'Coupon').toString(),
                    style: TextStyle(fontWeight: FontWeight.w700, color: primaryText),
                  ),
                )),
          ],
          if (!hasLoyalty && !hasOffer && rewards.isEmpty && coupons.isEmpty)
            const SizedBox.shrink(),
        ],
      ),
    );
  }
}
