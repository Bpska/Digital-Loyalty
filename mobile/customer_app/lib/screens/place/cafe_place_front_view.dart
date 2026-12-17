import 'dart:async';
import 'dart:math' as math;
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
  int _selectedTab = 0; // 0: Overview, 1: Menu/Rooms/Services, 2: Photos, 3: Lane Vibe, 4: Passes
  bool _aboutExpanded = false;
  List<Map<String, dynamic>> _menuItems = const [];
  bool _menuLoading = true;
  String? _menuBranchId;
  String _menuCategoryFilter = 'All';
  List<Map<String, dynamic>> _hotelRooms = const [];
  bool _hotelLoading = true;
  bool _hotelRoomsFull = false;
  String? _hotelAnnouncement;
  List<Map<String, dynamic>> _salonServices = const [];
  bool _salonLoading = true;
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
    if (widget.businessId.trim().isEmpty) {
      if (mounted) setState(() => _hotelLoading = false);
      return;
    }
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    if (mounted) setState(() => _hotelLoading = true);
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
          _hotelRoomsFull = matched['manualRoomsFull'] == true || matched['roomsFull'] == true;
          _hotelAnnouncement = announcement.isEmpty ? null : announcement;
          _hotelLoading = false;
        });
      } else {
        setState(() => _hotelLoading = false);
      }
    } catch (_) {
      if (mounted) setState(() => _hotelLoading = false);
    }
  }

  Future<void> _loadSalonServices() async {
    if (widget.businessId.trim().isEmpty) {
      if (mounted) setState(() => _salonLoading = false);
      return;
    }
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    if (mounted && _salonServices.isEmpty) setState(() => _salonLoading = true);
    try {
      final api = ref.read(diningApiProvider);
      final res = await api.dio.get<dynamic>(
        '/customer/salon/services',
        queryParameters: {'businessId': widget.businessId},
        cancelToken: _cancelToken,
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['services'] is List ? raw['services'] as List : const []);
      if (!mounted) return;
      setState(() {
        _salonServices = list
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .where((s) => (s['status'] ?? 'AVAILABLE').toString().toUpperCase() != 'INACTIVE')
            .toList();
        _salonLoading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _salonLoading = false);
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
    _cancelToken = CancelToken();
    if (mounted) setState(() => _menuLoading = true);
    try {
      final api = ref.read(diningApiProvider);
      final res = await api.dio.get<Map<String, dynamic>>(
        '/customer/dining/businesses/${widget.businessId}/menu',
        queryParameters: {
          if (widget.branchId != null && widget.branchId!.isNotEmpty)
            'branchId': widget.branchId,
        },
        cancelToken: _cancelToken,
      );
      final data = res.data ?? const <String, dynamic>{};
      final items = ((data['items'] as List?)?.whereType<Map>() ?? const <Map>[])
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      if (!mounted) return;
      setState(() {
        _menuItems = items;
        _menuBranchId = data['branchId']?.toString() ?? widget.branchId;
        _menuLoading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _menuLoading = false);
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
            child: _buildHeroCarousel(context, heroHeight: heroHeight),
          ),

          // Scrollable details sheet slides smoothly UP over the fixed hero
          SingleChildScrollView(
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
                      _buildSectionTabs(
                        context,
                        primaryText: primaryText,
                        mutedText: mutedText,
                        borderColor: borderColor,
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
                  icon: widget.isSaved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                  iconSize: 20,
                  onTap: widget.onToggleSave,
                ),
                const SizedBox(width: 8),
                _heroCircleBtn(
                  icon: Icons.share_outlined,
                  iconSize: 19,
                  onTap: widget.onShare,
                ),
                const SizedBox(width: 8),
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
                          fontSize: 11.5,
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
    final hasLogo = widget.logoUrl != null && widget.logoUrl!.trim().isNotEmpty;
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
                child: hasLogo
                    ? HeyLaneNetworkImage(
                        url: widget.logoUrl!.trim(),
                        width: 72,
                        height: 72,
                        fit: BoxFit.cover,
                        fallback: Icon(_brandIcon, size: 32, color: Colors.white),
                      )
                    : Icon(_brandIcon, size: 32, color: Colors.white),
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
                                fontSize: 10.5,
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
                        fontSize: 22,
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
                      style: TextStyle(fontSize: 12.5, color: mutedText, height: 1.3),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        GestureDetector(
                          onTap: () => setState(() => _selectedTab = 3),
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
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: _cafeInk,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        if (totalReviews > 0) ...[
                          const SizedBox(width: 7),
                          Text(
                            '($totalReviews)',
                            style: TextStyle(
                              fontSize: 12.5,
                              color: mutedText,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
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
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: widget.isOpen!
                                  ? const Color(0xFF16A34A)
                                  : const Color(0xFFDC2626),
                            ),
                          ),
                          if (widget.openingHours.isNotEmpty)
                            Text(' · ', style: TextStyle(fontSize: 12.5, color: mutedText)),
                        ],
                        Expanded(
                          child: Text(
                            widget.openingHours,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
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

          const SizedBox(height: 12),

          // Address + Distance + Directions Pill
          Row(
            children: [
              Icon(Icons.location_on_outlined, size: 16, color: primaryText),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  [
                    if (shortAddr.isNotEmpty) shortAddr,
                    if (widget.distanceLabel != null && widget.distanceLabel!.isNotEmpty)
                      widget.distanceLabel!.replaceFirst(' from you', ''),
                  ].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: primaryText,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Material(
                color: const Color(0xFFEAF3EE),
                borderRadius: BorderRadius.circular(999),
                child: InkWell(
                  onTap: widget.onDirections,
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: const Color(0xFFC5DFD0)),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.near_me_outlined, size: 14, color: _cafeForest),
                        SizedBox(width: 4),
                        Text(
                          'Directions',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: _cafeForest,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),

          // Expandable Description
          if (widget.about.isNotEmpty) ...[
            const SizedBox(height: 10),
            InkWell(
              onTap: () => setState(() => _aboutExpanded = !_aboutExpanded),
              borderRadius: BorderRadius.circular(8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      widget.about,
                      maxLines: _aboutExpanded ? null : 2,
                      overflow: _aboutExpanded ? TextOverflow.visible : TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13,
                        height: 1.4,
                        color: primaryText.withValues(alpha: 0.88),
                      ),
                    ),
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    _aboutExpanded
                        ? Icons.keyboard_arrow_up_rounded
                        : Icons.keyboard_arrow_down_rounded,
                    size: 20,
                    color: mutedText,
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 14),

          // Primary CTA Buttons + Quick Icon Actions
          Row(
            children: [
              Expanded(
                flex: 11,
                child: SizedBox(
                  height: 44,
                  child: FilledButton(
                    onPressed: () {
                      if (_selectedTab == 1) {
                        switch (widget.frontKind) {
                          case PlaceFrontKind.hotel:
                            widget.onBookPrimary?.call();
                            break;
                          case PlaceFrontKind.salon:
                            widget.onOpenFullCatalog?.call();
                            break;
                          case PlaceFrontKind.cafe:
                            _openTableMenu(order: false);
                            break;
                        }
                      } else {
                        setState(() => _selectedTab = 1);
                      }
                    },
                    style: FilledButton.styleFrom(
                      backgroundColor: _cafeForest,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          switch (widget.frontKind) {
                            PlaceFrontKind.hotel => Icons.bed_outlined,
                            PlaceFrontKind.salon => Icons.content_cut_rounded,
                            PlaceFrontKind.cafe => Icons.menu_book_outlined,
                          },
                          size: 15,
                        ),
                        const SizedBox(width: 5),
                        Flexible(
                          child: Text(
                            switch (widget.frontKind) {
                              PlaceFrontKind.hotel => context.tr('View Rooms'),
                              PlaceFrontKind.salon => context.tr('View Services'),
                              PlaceFrontKind.cafe => context.tr('View Menu'),
                            },
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                flex: 13,
                child: SizedBox(
                  height: 44,
                  child: Material(
                    color: _cafeCtaYellow,
                    borderRadius: BorderRadius.circular(999),
                    child: InkWell(
                      onTap: () {
                        switch (widget.frontKind) {
                          case PlaceFrontKind.hotel:
                            widget.onBookPrimary?.call();
                            break;
                          case PlaceFrontKind.salon:
                            (widget.onBookPrimary ?? widget.onOpenFullCatalog)?.call();
                            break;
                          case PlaceFrontKind.cafe:
                            _openTableMenu(order: true);
                            break;
                        }
                      },
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: _cafeCtaYellowBorder),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              switch (widget.frontKind) {
                                PlaceFrontKind.hotel => Icons.king_bed_outlined,
                                PlaceFrontKind.salon => Icons.event_available_rounded,
                                PlaceFrontKind.cafe => Icons.qr_code_2_rounded,
                              },
                              size: 19,
                              color: _cafeInk,
                            ),
                            const SizedBox(width: 5),
                            Flexible(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    switch (widget.frontKind) {
                                      PlaceFrontKind.hotel => context.tr('Book Room'),
                                      PlaceFrontKind.salon => context.tr('Book Slot'),
                                      PlaceFrontKind.cafe => context.tr('Scan QR'),
                                    },
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w800,
                                      color: _cafeInk,
                                      height: 1.05,
                                    ),
                                  ),
                                  Text(
                                    switch (widget.frontKind) {
                                      PlaceFrontKind.hotel => context.tr('Check Dates & Book'),
                                      PlaceFrontKind.salon => context.tr('Instant Appointment'),
                                      PlaceFrontKind.cafe => context.tr('Order at Table'),
                                    },
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 9,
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
              const SizedBox(width: 5),
              _compactSquareAction(
                icon: Icons.phone_outlined,
                label: context.tr('Call'),
                cardSurface: cardSurface,
                borderColor: borderColor,
                primaryText: primaryText,
                onTap: widget.onCall,
              ),
              const SizedBox(width: 4),
              _compactSquareAction(
                icon: widget.isSaved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                label: context.tr('Save'),
                cardSurface: cardSurface,
                borderColor: borderColor,
                primaryText: widget.isSaved ? _cafeForest : primaryText,
                onTap: widget.onToggleSave,
              ),
              const SizedBox(width: 4),
              _compactSquareAction(
                icon: Icons.share_outlined,
                label: context.tr('Share'),
                cardSurface: cardSurface,
                borderColor: borderColor,
                primaryText: primaryText,
                onTap: widget.onShare,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _compactSquareAction({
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
          width: 39,
          height: 44,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 16, color: primaryText),
              const SizedBox(height: 1.5),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 9,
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
      '${context.tr('Photos')} (${widget.photos.isNotEmpty ? widget.photos.length : widget.resolvedMedia.length})',
      context.tr('Lane Vibe'),
      context.tr('Passes'),
    ];
    return Container(
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: borderColor)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Row(
          children: List.generate(tabs.length, (idx) {
            final active = _selectedTab == idx;
            return InkWell(
              onTap: () => setState(() => _selectedTab = idx),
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
                    fontSize: 13.5,
                    fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                    color: active ? _cafeForest : mutedText,
                  ),
                ),
              ),
            );
          }),
        ),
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
    switch (_selectedTab) {
      case 1:
        switch (widget.frontKind) {
          case PlaceFrontKind.hotel:
            return _buildHotelRoomsTab(
              context,
              cardSurface: cardSurface,
              primaryText: primaryText,
              mutedText: mutedText,
              borderColor: borderColor,
            );
          case PlaceFrontKind.salon:
            return _buildSalonServicesTab(
              context,
              cardSurface: cardSurface,
              primaryText: primaryText,
              mutedText: mutedText,
              borderColor: borderColor,
            );
          case PlaceFrontKind.cafe:
            return _buildMenuTab(
              context,
              cardSurface: cardSurface,
              primaryText: primaryText,
              mutedText: mutedText,
              borderColor: borderColor,
            );
        }
      case 2:
        return _buildPhotosTab(context, primaryText: primaryText, mutedText: mutedText);
      case 3:
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
          child: widget.reviewSection,
        );
      case 4:
        return _buildPassesTab(
          context,
          cardSurface: cardSurface,
          primaryText: primaryText,
          mutedText: mutedText,
          borderColor: borderColor,
        );
      case 0:
      default:
        return _buildOverviewTab(
          context,
          bgColor: bgColor,
          cardSurface: cardSurface,
          primaryText: primaryText,
          mutedText: mutedText,
          borderColor: borderColor,
        );
    }
  }

  void _showAllFacilitiesSheet(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final sheetBg = isDark ? context.heyLane.surface : Colors.white;
    final primaryText = isDark ? context.heyLane.text : _cafeInk;
    final borderColor = isDark ? context.heyLane.border : _cafeBorder;

    showModalBottomSheet<void>(
      context: context,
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
                                fontSize: 12.5,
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
    final visibleRooms = _hotelRooms.take(5).toList();
    final visibleServices = _salonServices.take(5).toList();
    final visibleHighlights = widget.highlightImages.take(4).toList();
    final hasMoreHighlights = widget.highlightImages.length > 4;

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 1. Facilities & Amenities Compact Strip (max 6 + View all > popup)
          if (visibleFacilities.isNotEmpty) ...[
            SizedBox(
              height: 64,
              child: ListView.separated(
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
                                  fontSize: 10,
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
                            fontSize: 9.8,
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

          // 2. Compact Info Card + Larger Mini Map Row
          SizedBox(
            height: 132,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  flex: 9,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        InkWell(
                          onTap: widget.onOpenHoursSheet,
                          borderRadius: BorderRadius.circular(6),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(Icons.access_time_rounded, size: 14, color: primaryText),
                                  const SizedBox(width: 5),
                                  Text(
                                    context.tr('Today'),
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: primaryText,
                                    ),
                                  ),
                                  const SizedBox(width: 2),
                                  Icon(Icons.keyboard_arrow_down_rounded, size: 15, color: mutedText),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Padding(
                                padding: const EdgeInsets.only(left: 19),
                                child: Text(
                                  widget.openingHours,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 10.8,
                                    fontWeight: FontWeight.w600,
                                    color: mutedText,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (widget.phone.isNotEmpty)
                          InkWell(
                            onTap: widget.onCall,
                            borderRadius: BorderRadius.circular(6),
                            child: Row(
                              children: [
                                Icon(Icons.phone_outlined, size: 14, color: primaryText),
                                const SizedBox(width: 5),
                                Expanded(
                                  child: Text(
                                    widget.phone,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 10.8,
                                      fontWeight: FontWeight.w600,
                                      color: primaryText,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        if (websiteText.isNotEmpty)
                          InkWell(
                            onTap: _openWebsite,
                            borderRadius: BorderRadius.circular(6),
                            child: Row(
                              children: [
                                Icon(Icons.language_outlined, size: 14, color: primaryText),
                                const SizedBox(width: 5),
                                Expanded(
                                  child: Text(
                                    websiteText,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 10.8,
                                      fontWeight: FontWeight.w600,
                                      color: _cafeForest,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          )
                        else
                          InkWell(
                            onTap: widget.onOpenChat,
                            borderRadius: BorderRadius.circular(6),
                            child: Row(
                              children: [
                                const Icon(Icons.chat_bubble_outline_rounded, size: 14, color: _cafeForest),
                                const SizedBox(width: 5),
                                Expanded(
                                  child: Text(
                                    switch (widget.frontKind) {
                                      PlaceFrontKind.hotel => context.tr('Message Hotel'),
                                      PlaceFrontKind.salon => context.tr('Message Salon'),
                                      PlaceFrontKind.cafe => context.tr('Message Café'),
                                    },
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      color: _cafeForest,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 9),
                Expanded(
                  flex: 13,
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFFECEFE9),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        if (widget.latitude != null &&
                            widget.longitude != null &&
                            kGoogleMapsKey.isNotEmpty)
                          GoogleMap(
                            key: ValueKey('cafe-mini-map-${widget.latitude}-${widget.longitude}'),
                            initialCameraPosition: CameraPosition(
                              target: LatLng(widget.latitude!, widget.longitude!),
                              zoom: 15.0,
                            ),
                            gestureRecognizers: <Factory<OneSequenceGestureRecognizer>>{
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
                                position: LatLng(widget.latitude!, widget.longitude!),
                                icon: BitmapDescriptor.defaultMarkerWithHue(
                                  BitmapDescriptor.hueGreen,
                                ),
                              ),
                            },
                          )
                        else
                          _CafeStreetMiniMap(
                            latitude: widget.latitude,
                            longitude: widget.longitude,
                            onTap: widget.onDirections,
                          ),
                        Positioned(
                          left: 6,
                          right: 6,
                          bottom: 6,
                          child: Material(
                            color: Colors.white.withValues(alpha: 0.96),
                            borderRadius: BorderRadius.circular(999),
                            elevation: 1,
                            child: InkWell(
                              onTap: widget.onDirections,
                              borderRadius: BorderRadius.circular(999),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                                child: Row(
                                  children: [
                                    const Icon(Icons.location_on_outlined, size: 13, color: _cafeForest),
                                    const SizedBox(width: 3),
                                    Expanded(
                                      child: Text(
                                        shortAddr.isNotEmpty ? shortAddr : context.tr('Open map'),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w700,
                                          color: _cafeInk,
                                        ),
                                      ),
                                    ),
                                    const Icon(Icons.chevron_right_rounded, size: 14, color: _cafeInk),
                                  ],
                                ),
                              ),
                            ),
                          ),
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
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: _cafeInk,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        loyaltySubtitle,
                        style: const TextStyle(
                          fontSize: 11.5,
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
                    onTap: () => setState(() => _selectedTab = 4),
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
                              fontSize: 11.5,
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
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: _hotelRoomsFull ? const Color(0xFF991B1B) : _cafeInk,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (widget.frontKind == PlaceFrontKind.hotel && visibleRooms.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildCatalogStripHeader(
              title: context.tr('Rooms & Stays'),
              onViewAll: () => setState(() => _selectedTab = 1),
              primaryText: primaryText,
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 158,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleRooms.length + 1,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleRooms.length) {
                    return _buildViewAllStripCard(
                      subtitle: '${_hotelRooms.length} rooms',
                      onTap: () => setState(() => _selectedTab = 1),
                      mutedText: mutedText,
                    );
                  }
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
                    onTap: () => setState(() => _selectedTab = 1),
                  );
                },
              ),
            ),
          ] else if (widget.frontKind == PlaceFrontKind.salon && visibleServices.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildCatalogStripHeader(
              title: context.tr('Popular Services'),
              onViewAll: () => setState(() => _selectedTab = 1),
              primaryText: primaryText,
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 158,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleServices.length + 1,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleServices.length) {
                    return _buildViewAllStripCard(
                      subtitle: '${_salonServices.length} services',
                      onTap: () => setState(() => _selectedTab = 1),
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
                    onTap: () => setState(() => _selectedTab = 1),
                  );
                },
              ),
            ),
          ] else if (widget.frontKind == PlaceFrontKind.cafe && visibleMenu.isNotEmpty) ...[
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  context.tr('Menu Highlights'),
                  style: TextStyle(
                    fontSize: 17.5,
                    fontWeight: FontWeight.w800,
                    color: primaryText,
                  ),
                ),
                InkWell(
                  onTap: () => setState(() => _selectedTab = 1),
                  borderRadius: BorderRadius.circular(8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 4),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          context.tr('View all'),
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: _cafeForest,
                          ),
                        ),
                        const Icon(Icons.chevron_right_rounded, size: 16, color: _cafeForest),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 158,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleMenu.length + 1,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleMenu.length) {
                    return Material(
                      color: const Color(0xFFEAF3EE),
                      borderRadius: BorderRadius.circular(14),
                      child: InkWell(
                        onTap: () => setState(() => _selectedTab = 1),
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          width: 104,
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
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: _cafeForest,
                                ),
                              ),
                              Text(
                                '${_menuItems.length} items',
                                style: TextStyle(
                                  fontSize: 10.5,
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
                  final item = visibleMenu[idx];
                  final img = (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                      .toString()
                      .trim();
                  final name = item['name']?.toString() ?? '';
                  final cat = item['categoryName']?.toString().trim() ?? '';
                  final price = item['price'];
                  return Material(
                    color: cardSurface,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      onTap: () => setState(() => _selectedTab = 1),
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        width: 128,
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
                                child: img.isNotEmpty
                                    ? HeyLaneNetworkImage(url: img, fit: BoxFit.cover)
                                    : Container(
                                        color: const Color(0xFFF0EDE4),
                                        alignment: Alignment.center,
                                        child: const Icon(
                                          Icons.restaurant_menu_rounded,
                                          color: _cafeForest,
                                          size: 26,
                                        ),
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
                                      name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: primaryText,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    if (price is num)
                                      Text(
                                        '₹${price.toStringAsFixed(0)}',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w800,
                                          color: _cafeForest,
                                        ),
                                      )
                                    else if (cat.isNotEmpty)
                                      Text(
                                        cat,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: mutedText,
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
                },
              ),
            ),
          ],

          // 4. Highlights (max 4 + View all > opens Photos tab)
          if (visibleHighlights.isNotEmpty) ...[
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  context.tr('Highlights'),
                  style: TextStyle(
                    fontSize: 17.5,
                    fontWeight: FontWeight.w800,
                    color: primaryText,
                  ),
                ),
                if (hasMoreHighlights)
                  InkWell(
                    onTap: () => setState(() => _selectedTab = 2),
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 4),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            context.tr('View all'),
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: _cafeForest,
                            ),
                          ),
                          const Icon(Icons.chevron_right_rounded, size: 16, color: _cafeForest),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 132,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: visibleHighlights.length + (hasMoreHighlights ? 1 : 0),
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  if (idx == visibleHighlights.length) {
                    return Material(
                      color: const Color(0xFFEAF3EE),
                      borderRadius: BorderRadius.circular(14),
                      child: InkWell(
                        onTap: () => setState(() => _selectedTab = 2),
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          width: 104,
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
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: _cafeForest,
                                ),
                              ),
                              Text(
                                '${widget.highlightImages.length} photos',
                                style: TextStyle(
                                  fontSize: 10.5,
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
    required VoidCallback onViewAll,
    required Color primaryText,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          title,
          style: TextStyle(
            fontSize: 17.5,
            fontWeight: FontWeight.w800,
            color: primaryText,
          ),
        ),
        InkWell(
          onTap: onViewAll,
          borderRadius: BorderRadius.circular(8),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 4),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  context.tr('View all'),
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: _cafeForest,
                  ),
                ),
                const Icon(Icons.chevron_right_rounded, size: 16, color: _cafeForest),
              ],
            ),
          ),
        ),
      ],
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
          width: 104,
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
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: _cafeForest,
                ),
              ),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 10.5,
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
          width: 132,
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
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: primaryText,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: subtitleIsPrice ? 12 : 11,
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

  Widget _buildHotelRoomsTab(
    BuildContext context, {
    required Color cardSurface,
    required Color primaryText,
    required Color mutedText,
    required Color borderColor,
  }) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  onPressed: widget.onBookPrimary,
                  style: FilledButton.styleFrom(
                    backgroundColor: _cafeForest,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.king_bed_outlined, size: 17),
                  label: Text(context.tr('Check Dates & Book Room')),
                ),
              ),
              const SizedBox(width: 8),
              OutlinedButton.icon(
                onPressed: widget.onOpenChat,
                style: OutlinedButton.styleFrom(
                  foregroundColor: _cafeForest,
                  side: BorderSide(color: borderColor),
                  backgroundColor: cardSurface,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                icon: const Icon(Icons.chat_bubble_outline_rounded, size: 17),
                label: Text(context.tr('Enquire')),
              ),
            ],
          ),
          if (_hotelRoomsFull || (_hotelAnnouncement?.isNotEmpty ?? false)) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _hotelRoomsFull ? const Color(0xFFFEE2E2) : const Color(0xFFEAF3EE),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: _hotelRoomsFull ? const Color(0xFFFCA5A5) : const Color(0xFFC5DFD0),
                ),
              ),
              child: Text(
                _hotelRoomsFull
                    ? context.tr('Online room sales are currently paused by the hotel.')
                    : _hotelAnnouncement!,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: _hotelRoomsFull ? const Color(0xFF991B1B) : _cafeInk,
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          if (_hotelLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_hotelRooms.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: borderColor),
              ),
              child: Text(
                context.tr('No room categories available yet.'),
                style: TextStyle(color: mutedText),
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _hotelRooms.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (_, idx) {
                final room = _hotelRooms[idx];
                final imgs = (room['images'] as List?)?.whereType<String>().toList() ?? const <String>[];
                final img = imgs.isNotEmpty ? imgs.first : '';
                final name = room['name']?.toString() ?? 'Room';
                final desc = room['description']?.toString().trim() ?? '';
                final bed = room['bedType']?.toString().trim() ?? '';
                final sizeSqft = room['sizeSqft'];
                final maxOcc = room['maxOccupancy'] ?? room['maxAdults'];
                final price = room['pricePerNight'];
                final metaBits = <String>[
                  if (bed.isNotEmpty) bed,
                  if (maxOcc != null) '$maxOcc Guests',
                  if (sizeSqft != null) '$sizeSqft sq.ft',
                ];
                return InkWell(
                  onTap: widget.onBookPrimary,
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: SizedBox(
                            width: 72,
                            height: 72,
                            child: img.isNotEmpty
                                ? HeyLaneNetworkImage(url: img, fit: BoxFit.cover)
                                : Container(
                                    color: const Color(0xFFF0EDE4),
                                    alignment: Alignment.center,
                                    child: const Icon(Icons.bed_outlined, color: _cafeForest, size: 28),
                                  ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: primaryText,
                                ),
                              ),
                              if (metaBits.isNotEmpty) ...[
                                const SizedBox(height: 3),
                                Text(
                                  metaBits.join(' · '),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: _cafeForest,
                                  ),
                                ),
                              ],
                              if (desc.isNotEmpty) ...[
                                const SizedBox(height: 3),
                                Text(
                                  desc,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 12, color: mutedText),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            if (price is num)
                              Text(
                                '₹${price.toStringAsFixed(0)}',
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  color: _cafeForest,
                                ),
                              ),
                            if (price is num)
                              Text(
                                '/night',
                                style: TextStyle(fontSize: 10.5, color: mutedText),
                              ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                              decoration: BoxDecoration(
                                color: _cafeForest,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                context.tr('Select'),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
        ],
      ),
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
            .where((s) => (s['category']?.toString().trim() ?? '') == _salonCategoryFilter)
            .toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: widget.onOpenFullCatalog,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: _cafeForest,
                    side: BorderSide(color: borderColor),
                    backgroundColor: cardSurface,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.grid_view_rounded, size: 17),
                  label: Text(context.tr('Full Service Catalogue')),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton.icon(
                  onPressed: widget.onBookPrimary ?? widget.onOpenFullCatalog,
                  style: FilledButton.styleFrom(
                    backgroundColor: _cafeForest,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.event_available_rounded, size: 17),
                  label: Text(context.tr('Book Appointment')),
                ),
              ),
            ],
          ),
          if (categories.length > 1) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 36,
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
                    onSelected: (_) => setState(() => _salonCategoryFilter = cat),
                    selectedColor: _cafeForest,
                    backgroundColor: cardSurface,
                    labelStyle: TextStyle(
                      fontSize: 12,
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
                final srv = filtered[idx];
                final img = _extractSalonServiceImage(srv);
                final name = srv['name']?.toString() ?? 'Service';
                final cat = srv['category']?.toString().trim() ?? '';
                final desc = srv['description']?.toString().trim() ?? '';
                final duration = (srv['durationMinutes'] as num?)?.toInt() ?? 30;
                final base = (srv['price'] as num?)?.toDouble() ?? 0;
                final offer = (srv['offerPrice'] as num?)?.toDouble();
                final eff = (offer != null && offer > 0 && offer < base) ? offer : base;
                final hasDisc = offer != null && offer > 0 && offer < base;

                return InkWell(
                  onTap: () => showSalonBookingSheet(
                    context,
                    businessId: widget.businessId,
                    businessName: widget.placeName,
                    service: srv,
                    allServices: _salonServices,
                  ),
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: SizedBox(
                            width: 64,
                            height: 64,
                            child: img.isNotEmpty
                                ? HeyLaneNetworkImage(url: img, fit: BoxFit.cover)
                                : Container(
                                    color: const Color(0xFFF0EDE4),
                                    alignment: Alignment.center,
                                    child: const Icon(Icons.spa_outlined, color: _cafeForest),
                                  ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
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
                              const SizedBox(height: 3),
                              Text(
                                '$duration min${cat.isNotEmpty ? ' · $cat' : ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: _cafeForest,
                                ),
                              ),
                              if (desc.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  desc,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 11.5, color: mutedText),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '₹${eff.toStringAsFixed(0)}',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                                color: _cafeForest,
                              ),
                            ),
                            if (hasDisc)
                              Text(
                                '₹${base.toStringAsFixed(0)}',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: mutedText,
                                  decoration: TextDecoration.lineThrough,
                                ),
                              ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: _cafeForest,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                context.tr('Book'),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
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
            .where((it) => (it['categoryName']?.toString().trim() ?? '') == _menuCategoryFilter)
            .toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _openTableMenu(order: false),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: _cafeForest,
                    side: BorderSide(color: borderColor),
                    backgroundColor: cardSurface,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.menu_book_outlined, size: 17),
                  label: Text(context.tr('Full Interactive Menu')),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton.icon(
                  onPressed: () => _openTableMenu(order: true),
                  style: FilledButton.styleFrom(
                    backgroundColor: _cafeForest,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.qr_code_2_rounded, size: 17),
                  label: Text(context.tr('Order at Table')),
                ),
              ),
            ],
          ),
          if (categories.length > 1) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 36,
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
                    onSelected: (_) => setState(() => _menuCategoryFilter = cat),
                    selectedColor: _cafeForest,
                    backgroundColor: cardSurface,
                    labelStyle: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: selected ? Colors.white : primaryText,
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 12),
          if (_menuLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: CircularProgressIndicator()),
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
                context.tr('No menu items available yet.'),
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
                final item = filtered[idx];
                final img = (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                    .toString()
                    .trim();
                final name = item['name']?.toString() ?? '';
                final desc = item['description']?.toString().trim() ?? '';
                final cat = item['categoryName']?.toString().trim() ?? '';
                final price = item['price'];
                return InkWell(
                  onTap: () => _openTableMenu(order: false),
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: cardSurface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: borderColor),
                    ),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: SizedBox(
                            width: 64,
                            height: 64,
                            child: img.isNotEmpty
                                ? HeyLaneNetworkImage(url: img, fit: BoxFit.cover)
                                : Container(
                                    color: const Color(0xFFF0EDE4),
                                    alignment: Alignment.center,
                                    child: const Icon(Icons.restaurant_menu_rounded, color: _cafeForest),
                                  ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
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
                              if (desc.isNotEmpty || cat.isNotEmpty) ...[
                                const SizedBox(height: 3),
                                Text(
                                  desc.isNotEmpty ? desc : cat,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 12, color: mutedText),
                                ),
                              ],
                            ],
                          ),
                        ),
                        if (price is num) ...[
                          const SizedBox(width: 10),
                          Text(
                            '₹${price.toStringAsFixed(0)}',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: _cafeForest,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
        ],
      ),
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
            style: TextStyle(color: mutedText, fontSize: 14),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: galleryMedia.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: 1.1,
            ),
            itemBuilder: (_, idx) {
              final url = galleryMedia[idx]['url']?.toString() ?? '';
              return GestureDetector(
                onTap: () => widget.onOpenMediaGallery(idx),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: HeyLaneNetworkImage(url: url, fit: BoxFit.cover),
                ),
              );
            },
          ),
          const SizedBox(height: 16),
          widget.highlightsSection,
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
                            fontSize: 17,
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
                            fontSize: 12,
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
                      style: const TextStyle(fontSize: 13, color: _cafeMuted),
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
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: cardSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: borderColor),
              ),
              child: Text(
                switch (widget.frontKind) {
                  PlaceFrontKind.hotel => context.tr('No active passes or offers listed at this hotel yet.'),
                  PlaceFrontKind.salon => context.tr('No active passes or offers listed at this salon yet.'),
                  PlaceFrontKind.cafe => context.tr('No active passes or offers listed at this café yet.'),
                },
                style: TextStyle(fontSize: 13, color: mutedText),
              ),
            ),
        ],
      ),
    );
  }
}

class _CafeStreetMiniMap extends StatelessWidget {
  const _CafeStreetMiniMap({
    required this.latitude,
    required this.longitude,
    required this.onTap,
  });

  final double? latitude;
  final double? longitude;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final lat = latitude;
    final lng = longitude;

    if (lat == null || lng == null) {
      return GestureDetector(
        onTap: onTap,
        child: CustomPaint(
          painter: _SoftStreetGridPainter(),
          child: const Center(
            child: Icon(Icons.location_on_rounded, size: 32, color: _cafeForest),
          ),
        ),
      );
    }

    const int zoom = 15;
    const double tileSize = 256.0;
    final n = math.pow(2, zoom).toDouble();
    final xFloat = (lng + 180.0) / 360.0 * n;
    final latRad = lat * math.pi / 180.0;
    final yFloat =
        (1.0 - math.log(math.tan(latRad) + 1.0 / math.cos(latRad)) / math.pi) /
            2.0 *
            n;
    final cx = xFloat.floor();
    final cy = yFloat.floor();
    final fx = xFloat - cx;
    final fy = yFloat - cy;
    final maxTile = n.toInt();

    return GestureDetector(
      onTap: onTap,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final w = constraints.maxWidth;
          final h = constraints.maxHeight;
          final tiles = <Widget>[];
          for (var dy = -1; dy <= 1; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              final tx = ((cx + dx) % maxTile + maxTile) % maxTile;
              final ty = (cy + dy).clamp(0, maxTile - 1);
              final left = w / 2 + (dx - fx) * tileSize;
              final top = h / 2 + (dy - fy) * tileSize;
              tiles.add(
                Positioned(
                  left: left,
                  top: top,
                  width: tileSize,
                  height: tileSize,
                  child: Image.network(
                    'https://a.basemaps.cartocdn.com/rastertiles/voyager/$zoom/$tx/$ty.png',
                    width: tileSize,
                    height: tileSize,
                    fit: BoxFit.cover,
                    headers: const {'User-Agent': 'HeyLaneCustomer/1.0'},
                    errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                  ),
                ),
              );
            }
          }

          return Stack(
            fit: StackFit.expand,
            children: [
              CustomPaint(painter: _SoftStreetGridPainter()),
              ...tiles,
              Center(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 16),
                  child: Container(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.25),
                          blurRadius: 8,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.location_on_rounded,
                      size: 32,
                      color: Color(0xFF168A4A),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _SoftStreetGridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()..color = const Color(0xFFEDEFE8);
    canvas.drawRect(Offset.zero & size, bg);

    final blockPaint = Paint()..color = const Color(0xFFE3E8DE);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.08, size.height * 0.14, size.width * 0.34, size.height * 0.32),
        const Radius.circular(6),
      ),
      blockPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.54, size.height * 0.42, size.width * 0.36, size.height * 0.36),
        const Radius.circular(6),
      ),
      blockPaint,
    );

    final road = Paint()
      ..color = Colors.white
      ..strokeWidth = 6
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    canvas.drawLine(
      Offset(0, size.height * 0.36),
      Offset(size.width, size.height * 0.62),
      road,
    );
    canvas.drawLine(
      Offset(size.width * 0.48, 0),
      Offset(size.width * 0.38, size.height),
      road,
    );

    final subRoad = Paint()
      ..color = Colors.white.withValues(alpha: 0.75)
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;
    canvas.drawLine(
      Offset(0, size.height * 0.78),
      Offset(size.width * 0.7, size.height * 0.1),
      subRoad,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
