import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/maps/google_maps_availability.dart';
import 'package:scanloyal_customer/core/utils/time_format.dart';
import 'package:scanloyal_customer/widgets/heylane_street_tile_map.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/salon/presentation/salon_service_suite.dart';
import 'dart:async';
import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/widgets/fixed_hero_sheet.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:share_plus/share_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/core/storage/saved_places_store.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/features/ordering/presentation/cafe_dining_suite.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_suite.dart';
import 'package:scanloyal_customer/screens/place/salon_services_screen.dart';
import 'package:scanloyal_customer/screens/place/grocery_products_screen.dart';
import 'package:scanloyal_customer/screens/place/cafe_place_front_view.dart';

// TEMPORARY: set defaultValue to false after testing, or launch with
// --dart-define=CAFE_DEMO_PHOTOS=false. No demo images are saved to the backend.
const _cafeDemoPhotos = bool.fromEnvironment('CAFE_DEMO_PHOTOS', defaultValue: true);

/// PlacePageScreen: Full detailed place profile view (09-place-page.png / V4Place.dc.html).
/// Tab bar remains visible.
class PlacePageScreen extends ConsumerStatefulWidget {
  final String? businessId;
  final String? branchId;
  final String? businessType;
  final String? category;
  final String? phone;
  final String placeName;
  final String categoryEyebrow;
  final String subtitle;
  final String heroImageUrl;
  final String? logoUrl;
  final List<String> coverPhotos;
  final String? description;
  final String? featuredQuote;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? openingHoursTimeFormat;
  final String? address;
  final double? latitude;
  final double? longitude;
  final int points;
  final int pointsNeeded;
  final bool showMenuFlag; // Feature flag for "People order" section (default: false per spec)
  final Map<String, dynamic>? previewProfile;
  final String? stayModeFilter; // 'hourly' | 'full_day' | 'all' | null
  final int? selectedPackHours;

  const PlacePageScreen({
    super.key,
    this.businessId,
    this.branchId,
    this.businessType,
    this.category,
    this.phone,
    this.placeName = '',
    this.categoryEyebrow = '',
    this.subtitle = '',
    this.heroImageUrl = '',
    this.logoUrl,
    this.coverPhotos = const [],
    this.description,
    this.featuredQuote,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.openingHoursTimeFormat,
    this.address,
    this.latitude,
    this.longitude,
    this.points = 0,
    this.pointsNeeded = 1000,
    this.showMenuFlag = false, // Proposed feature behind flag
    this.previewProfile,
    this.stayModeFilter,
    this.selectedPackHours,
  });

  @override
  ConsumerState<PlacePageScreen> createState() => _PlacePageScreenState();
}

class _PlacePageScreenState extends ConsumerState<PlacePageScreen> {
  String? get _resolvedDirCategory =>
      directoryCategoryFor(_profileData?['category']?.toString()) ??
      directoryCategoryFor(widget.category) ??
      directoryCategoryFor(widget.businessType) ??
      directoryCategoryFor(widget.categoryEyebrow);

  bool get isHotelOrStay {
    final resolved = _resolvedDirCategory;
    if (resolved != null) return resolved == 'stay';
    final name = widget.placeName.toLowerCase();
    return name.contains('hotel') ||
        name.contains('stay') ||
        name.contains('resort') ||
        name.contains('lodge') ||
        name.contains('inn') ||
        name.contains('suites');
  }

  bool get isCafeOrDining {
    if (isHotelOrStay) return false;
    final resolved = _resolvedDirCategory;
    if (resolved != null) return resolved == 'cafe' || resolved == 'restaurant';
    final name = widget.placeName.toLowerCase();
    return name.contains('caf') ||
        name.contains('coffee') ||
        name.contains('restaurant') ||
        name.contains('food') ||
        name.contains('dining') ||
        name.contains('bakery') ||
        name.contains('eatery') ||
        name.contains('roastery');
  }

  bool get isSalon {
    if (isHotelOrStay || isCafeOrDining) return false;
    final resolved = _resolvedDirCategory;
    if (resolved != null) return resolved == 'salon';
    final name = widget.placeName.toLowerCase();
    return name.contains('salon') ||
        name.contains('spa') ||
        name.contains('parlour') ||
        name.contains('beauty') ||
        name.contains('hair');
  }

  bool get isGrocery {
    if (isHotelOrStay || isCafeOrDining || isSalon) return false;
    final resolved = _resolvedDirCategory;
    if (resolved != null) return resolved == 'grocery';
    final name = widget.placeName.toLowerCase();
    return name.contains('kirana') ||
        name.contains('grocery') ||
        name.contains('mart') ||
        name.contains('store') ||
        name.contains('super');
  }
  Future<void> _openDirectChat() async {
    final bizId = (widget.businessId != null && widget.businessId!.isNotEmpty)
        ? widget.businessId!
        : (widget.branchId ?? '');
    if (bizId.isNotEmpty) {
      try {
        final user = ref.read(sessionControllerProvider).value?.user;
        final res = await LaneChatApiClient.request(
          'POST',
          '/customer/chat/threads',
          data: {
            'businessId': bizId,
            if (user?.id != null && user!.id.isNotEmpty) 'customerId': user.id,
            'customerName': user?.name ?? context.tr('Customer'),
            if (user?.phone != null && user!.phone!.isNotEmpty) 'customerPhone': user.phone,
            'channel': 'LANE_CHAT',
            'sender': 'CUSTOMER',
          },
        );
        final data = res.data;
        if (data is Map && data['thread'] is Map && data['thread']['id'] != null) {
          final chatId = data['thread']['id'].toString();
          if (mounted) {
            Navigator.of(context, rootNavigator: true).push(
              MaterialPageRoute(
                fullscreenDialog: true,
                builder: (_) => ChatThreadScreen(chatId: chatId, placeName: widget.placeName),
              ),
            );
          }
          return;
        }
      } catch (_) {}
    }
    if (mounted) {
      Navigator.of(context).pushNamed('/chat');
    }
  }

  bool _isSaved = false;
  late final PageController _photoPageController;
  Timer? _heroAutoSlideTimer;
  int _currentPhotoIndex = 0;
  Map<String, dynamic>? _profileData;
  String? _distanceLabel;
  List<Map<String, dynamic>> _salonServices = [];
  List<Map<String, dynamic>> _groceryProducts = [];
  bool _groceryProductsLoading = false;

  List<Map<String, dynamic>> get _resolvedMedia {
    final raw = _profileData?['heroMedia'];
    if (raw is List && raw.isNotEmpty) {
      return raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
    }
    if (widget.coverPhotos.isNotEmpty) {
      return widget.coverPhotos.map((u) => {'url': u, 'type': 'IMAGE'}).toList();
    }
    if (widget.heroImageUrl.isNotEmpty) {
      return [
        {'url': widget.heroImageUrl, 'type': 'IMAGE'},
      ];
    }
    return const [];
  }

  List<String> get _resolvedPhotos {
    final imgs = _resolvedMedia
        .where((m) => (m['type']?.toString().toUpperCase() ?? 'IMAGE') != 'VIDEO')
        .map((m) => m['url']?.toString() ?? '')
        .where((u) => u.isNotEmpty)
        .toList();
    if (imgs.isNotEmpty) return imgs;
    final savedPhotos = [...widget.coverPhotos, widget.heroImageUrl]
        .map((url) => url.trim()).where((url) => url.isNotEmpty).toSet().toList();
    if (savedPhotos.isNotEmpty) return savedPhotos;
    if (_cafeDemoPhotos && isCafeOrDining) {
      return List.generate(4, (index) => 'asset:assets/cafe/banner-${index + 1}.jpg');
    }
    return const [];
  }

  String _cleanAddressText(String raw) {
    final parts = raw
        .split(',')
        .map((p) => p.trim())
        .where((p) {
          final lower = p.toLowerCase();
          return p.isNotEmpty &&
              lower != 'not set' &&
              lower != 'null' &&
              lower != 'n/a' &&
              lower != 'none';
        })
        .toList();
    return parts.join(', ');
  }

  String get _effectiveAddress {
    final pAddr = _cleanAddressText(_profileData?['address']?.toString() ?? '');
    if (pAddr.isNotEmpty) return pAddr;
    final cityState = _cleanAddressText(
      [
        _profileData?['addressLine1']?.toString() ?? '',
        _profileData?['city']?.toString() ?? '',
        _profileData?['state']?.toString() ?? '',
      ].join(', '),
    );
    if (cityState.isNotEmpty) return cityState;
    if (widget.address != null) {
      final wAddr = _cleanAddressText(widget.address!);
      if (wAddr.isNotEmpty) return wAddr;
    }
    return context.tr('Address not provided');
  }

  String get _effectiveAbout {
    final pAbout = _profileData?['about']?.toString().trim() ?? '';
    if (pAbout.isNotEmpty) return pAbout;
    if (widget.description != null && widget.description!.trim().isNotEmpty) {
      return widget.description!.trim();
    }
    return '';
  }

  double? get _effectiveLat {
    final v = _profileData?['latitude'];
    final lngRaw = _profileData?['longitude'];
    final parsedLat = v is num ? v.toDouble() : double.tryParse(v?.toString() ?? '');
    final parsedLng = lngRaw is num ? lngRaw.toDouble() : double.tryParse(lngRaw?.toString() ?? '');
    if (parsedLat != null && !(parsedLat == 0 && (parsedLng ?? 0) == 0)) {
      return parsedLat;
    }
    if (widget.latitude != null && !(widget.latitude == 0 && (widget.longitude ?? 0) == 0)) {
      return widget.latitude;
    }
    return null;
  }

  double? get _effectiveLng {
    final v = _profileData?['longitude'];
    final latRaw = _profileData?['latitude'];
    final parsedLng = v is num ? v.toDouble() : double.tryParse(v?.toString() ?? '');
    final parsedLat = latRaw is num ? latRaw.toDouble() : double.tryParse(latRaw?.toString() ?? '');
    if (parsedLng != null && !(parsedLng == 0 && (parsedLat ?? 0) == 0)) {
      return parsedLng;
    }
    if (widget.longitude != null && !(widget.longitude == 0 && (widget.latitude ?? 0) == 0)) {
      return widget.longitude;
    }
    return null;
  }

  String get _effectivePhone {
    final p = (_profileData?['phone'] ?? _profileData?['ownerPhone'] ?? widget.phone ?? '')
        .toString()
        .trim();
    return p;
  }

  @override
  void initState() {
    super.initState();
    _photoPageController = PageController();
    _loadFavoriteState();
    if (widget.previewProfile != null) {
      _profileData = widget.previewProfile;
    } else {
      _loadPlaceProfile();
    }
    if (isSalon) {
      _loadSalonServices();
    }
    if (isGrocery) {
      _loadGroceryProducts();
    }
    _heroAutoSlideTimer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (!mounted || !_photoPageController.hasClients) return;
      final count = (isCafeOrDining || isHotelOrStay || isSalon)
          ? _realPhotosOnly().length
          : _resolvedPhotos.length;
      if (count <= 1) return;
      if (_photoPageController.position.isScrollingNotifier.value) return;
      final next = _currentPhotoIndex + 1;
      _photoPageController.animateToPage(
        next,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
    });
  }

  Future<void> _loadFavoriteState() async {
    if (OwnerPreviewRuntime.current != null) return;
    try {
      final bizId = widget.businessId ?? '';
      final brId = widget.branchId ?? '';
      final id = brId.isNotEmpty
          ? brId
          : (bizId.isNotEmpty ? bizId : widget.placeName);
      final items = await SavedPlacesStore.loadAll();
      final match = items.any(
        (e) =>
            (e.saved || e.favorite) &&
            (e.id == id ||
                (bizId.isNotEmpty && e.businessId == bizId) ||
                (brId.isNotEmpty && e.branchId == brId)),
      );
      if (mounted) setState(() => _isSaved = match);
    } catch (_) {}
  }

  @override
  void didUpdateWidget(covariant PlacePageScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.previewProfile != null) _profileData = widget.previewProfile;
  }

  Future<void> _toggleFavorite() async {
    if (OwnerPreviewRuntime.current != null) {
      final next = !_isSaved;
      setState(() => _isSaved = next);
      OwnerPreviewRuntime.current!.action('favorite', {'saved': next});
      return;
    }
    final bizId = widget.businessId ?? '';
    final brId = widget.branchId ?? '';
    final id = brId.isNotEmpty
        ? brId
        : (bizId.isNotEmpty ? bizId : widget.placeName);
    final record = SavedPlaceRecord(
      id: id,
      businessId: bizId,
      branchId: brId,
      name: widget.placeName,
      category: widget.category ?? widget.businessType ?? 'Place',
      address: _effectiveAddress,
      imageUrl: _resolvedPhotos.isNotEmpty
          ? _resolvedPhotos.first
          : widget.heroImageUrl,
      phone: _effectivePhone.isNotEmpty ? _effectivePhone : widget.phone,
      updatedAt: DateTime.now(),
    );
    final next = await SavedPlacesStore.toggleFavorite(record);
    // Keep the Saved tab in Profile -> Saved Places in sync with Favorites.
    final all = await SavedPlacesStore.loadAll();
    final existing = all.where(
      (e) =>
          e.id == id || (bizId.isNotEmpty && e.businessId == bizId),
    ).firstOrNull;
    if (next && existing != null && !existing.saved) {
      await SavedPlacesStore.toggleSaved(existing);
    } else if (!next && existing != null && existing.saved) {
      await SavedPlacesStore.toggleSaved(existing);
    }
    if (mounted) {
      setState(() => _isSaved = next);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            next
                ? context.tr("Saved {0} to Favorites", {'0': widget.placeName})
                : context.tr('Removed from Favorites'),
          ),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  Future<void> _sharePlace() async {
    if (OwnerPreviewRuntime.current != null) {
      OwnerPreviewRuntime.current!.action('share', {'name': widget.placeName, 'address': _effectiveAddress});
      return;
    }
    final text = '${widget.placeName}\n$_effectiveAddress${_effectiveAbout.isNotEmpty ? '\n\n$_effectiveAbout' : ''}';
    await SharePlus.instance.share(ShareParams(text: text));
  }

  Future<void> _openDirections() async {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    final uri = (lat != null && lng != null)
        ? Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng')
        : Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${widget.placeName} $_effectiveAddress')}');
    if (OwnerPreviewRuntime.current != null) {
      OwnerPreviewRuntime.current!.action('directions', {'url': uri.toString()});
      return;
    }
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> _loadPlaceProfile() async {
    final bizId = widget.businessId ?? '';
    final brId = widget.branchId ?? '';
    if (bizId.isEmpty && brId.isEmpty) return;
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/place-profile',
        queryParameters: {
          if (bizId.isNotEmpty) 'businessId': bizId,
          if (brId.isNotEmpty) 'branchId': brId,
        },
      );
      if (mounted && res.data is Map) {
        setState(() {
          _profileData = Map<String, dynamic>.from(res.data as Map);
        });
        _computeLiveDistance();
      }
    } catch (_) {}
  }

  Future<void> _loadSalonServices() async {
    final bizId = widget.businessId ?? widget.branchId ?? '';
    if (bizId.isEmpty) return;
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/salon/services',
        queryParameters: {'businessId': bizId},
      );
      final raw = res.data;
      final list = raw is List
          ? raw
          : (raw is Map && raw['services'] is List ? raw['services'] as List : const []);
      if (mounted) {
        setState(() {
          _salonServices = list
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .where((s) => (s['status'] ?? 'AVAILABLE').toString().toUpperCase() != 'INACTIVE')
              .toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _loadGroceryProducts() async {
    final bizId = widget.businessId ?? widget.branchId ?? '';
    if (bizId.isEmpty) return;
    if (mounted) setState(() => _groceryProductsLoading = true);
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/kirana/products',
        queryParameters: {'businessId': bizId},
      );
      final raw = res.data;
      if (mounted) {
        final filtered = raw is List
            ? raw
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .where((p) => (p['businessId'] ?? '').toString() == bizId)
                .toList()
            : <Map<String, dynamic>>[];
        setState(() {
          _groceryProducts = filtered;
          _groceryProductsLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _groceryProductsLoading = false);
    }
  }

  Future<void> _computeLiveDistance() async {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    if (lat == null || lng == null) return;
    try {
      final saved = ref.read(userLocationProvider).location;
      double? userLat = saved?.latitude;
      double? userLng = saved?.longitude;
      if (userLat == null || userLng == null) {
        final perm = await Geolocator.checkPermission();
        if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) return;
        final pos = await Geolocator.getLastKnownPosition() ??
            await Geolocator.getCurrentPosition(
              locationSettings: const LocationSettings(
                accuracy: LocationAccuracy.medium,
                timeLimit: Duration(seconds: 5),
              ),
            );
        userLat = pos.latitude;
        userLng = pos.longitude;
      }
      if (!mounted) return;
      final meters = Geolocator.distanceBetween(userLat, userLng, lat, lng);
      final label = meters < 1000
          ? context.tr("{0} m away", {'0': meters.round()})
          : context.tr("{0} km away", {'0': (meters / 1000).toStringAsFixed(1)});
      setState(() => _distanceLabel = label);
    } catch (_) {}
  }

  void _openMediaGallery() {
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        builder: (_) => PlaceMediaGalleryScreen(
          placeName: widget.placeName,
          media: _resolvedMedia,
        ),
      ),
    );
  }

  Map<String, dynamic> _profileSection(String key) {
    final section = _profileData?[key];
    return section is Map<String, dynamic> ? section : const {};
  }

  void _openSelectRooms() {
    Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: '/hotel/rooms'),
        builder: (_) => HotelRoomsSelectionScreen(
          businessId: widget.businessId ?? '',
          branchId: widget.branchId,
          propertyName: widget.placeName,
          address: _effectiveAddress,
          phone: _effectivePhone,
          saved: _isSaved,
          preferHourly: widget.stayModeFilter == 'hourly',
          stayModeFilter: widget.stayModeFilter,
          selectedPackHours: widget.selectedPackHours,
          onEnquire: _openDirectChat,
          profilePolicies: _profileSection('policies'),
          propertyVibe: _profileSection('vibe'),
          onShare: _sharePlace,
          onToggleSaved: () async {
            await _toggleFavorite();
            return _isSaved;
          },
        ),
      ),
    );
  }

  @override
  void dispose() {
    _heroAutoSlideTimer?.cancel();
    _photoPageController.dispose();
    super.dispose();
  }

  final List<Map<String, String>> _menuItems = const [];

  String _formattedFrontCategory() {
    if (isHotelOrStay) {
      final raw = (widget.category?.trim().isNotEmpty == true
              ? widget.category!
              : (_profileData?['category']?.toString() ?? 'Hotel & Stay'))
          .trim();
      final upper = raw.toUpperCase();
      if (upper == 'HOTEL' || upper == 'STAY' || upper == 'STAYS') return 'Hotel & Stay';
      if (upper == 'RESTRO_HOTEL' || upper == 'RESTRO HOTEL') return 'Restro Hotel';
      return raw;
    }
    if (isSalon) {
      final raw = (widget.category?.trim().isNotEmpty == true
              ? widget.category!
              : (_profileData?['category']?.toString() ?? 'Salon & Spa'))
          .trim();
      final upper = raw.toUpperCase();
      if (upper == 'SALON') return 'Salon & Beauty';
      if (upper == 'SPA') return 'Spa & Wellness';
      return raw;
    }
    return _formattedCafeCategory();
  }

  String _formattedCafeCategory() {
    final raw = (widget.category?.trim().isNotEmpty == true
            ? widget.category!
            : (_profileData?['category']?.toString() ?? 'Café'))
        .trim();
    final upper = raw.toUpperCase();
    if (upper == 'RESTRO_CAFE' || upper == 'RESTRO CAFE') return 'Restro Café';
    if (upper == 'CAFE') return 'Café';
    if (upper == 'RESTAURANT') return 'Restaurant';
    return raw;
  }

  List<String> _realHighlightUrls() {
    final raw = _profileData?['highlightImages'];
    final urls = <String>[];
    if (raw is List) {
      for (final item in raw) {
        if (item is String && item.trim().isNotEmpty) {
          urls.add(item.trim());
        } else if (item is Map && item['url'] != null && item['url'].toString().trim().isNotEmpty) {
          urls.add(item['url'].toString().trim());
        }
      }
    }
    return urls;
  }

  List<String> _realPhotosOnly() {
    final urls = <String>[];
    void addUnique(String url) {
      final clean = url.trim();
      if (clean.isNotEmpty && !urls.contains(clean)) urls.add(clean);
    }

    for (final m in _resolvedMedia) {
      if ((m['type']?.toString().toUpperCase() ?? 'IMAGE') != 'VIDEO') {
        addUnique(m['url']?.toString() ?? '');
      }
    }
    for (final u in _realHighlightUrls()) {
      addUnique(u);
    }
    for (final u in widget.coverPhotos) {
      addUnique(u);
    }
    addUnique(widget.heroImageUrl);
    return urls;
  }

  List<Map<String, dynamic>> _cafeCombinedMedia() {
    final list = <Map<String, dynamic>>[];
    final seen = <String>{};
    for (final m in _resolvedMedia) {
      final u = m['url']?.toString().trim() ?? '';
      if (u.isNotEmpty && seen.add(u)) {
        list.add(m);
      }
    }
    for (final u in _realPhotosOnly()) {
      if (seen.add(u)) {
        list.add({'url': u, 'type': 'IMAGE'});
      }
    }
    return list;
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;

    if (isCafeOrDining || isHotelOrStay || isSalon) {
      final rawHours = (_profileData?['openingHours']?.toString().trim().isNotEmpty == true)
          ? _profileData!['openingHours'].toString().trim()
          : (widget.openingHours?.trim().isNotEmpty == true
              ? widget.openingHours!.trim()
              : (isHotelOrStay ? 'Open 24 hours' : '7:00 AM – 11:00 PM'));
      final formattedHours = formatBusinessHours(rawHours, timeFormat: _effectiveTimeFormat);
      final rawFacilities = _profileData?['facilities'];
      final facilitiesList = rawFacilities is List
          ? rawFacilities.map((e) => e?.toString().trim() ?? '').where((s) => s.isNotEmpty).toList()
          : const <String>[];
      final rawFacilityIcons = _profileData?['facilityIcons'];
      final facilityIconsMap = rawFacilityIcons is Map
          ? rawFacilityIcons.map((k, v) => MapEntry(k.toString(), v?.toString() ?? ''))
          : const <String, String>{};
      final rawVibe = _profileData?['vibe'];
      final vibeMap = rawVibe is Map ? Map<String, dynamic>.from(rawVibe) : null;
      final rawLoyalty = _profileData?['loyalty'];
      final loyaltyMap = rawLoyalty is Map ? Map<String, dynamic>.from(rawLoyalty) : null;
      final lat = _effectiveLat;
      final lng = _effectiveLng;
      String? effectiveDist = _distanceLabel;
      final userLoc = ref.watch(userLocationProvider).location;
      if (effectiveDist == null && userLoc != null && lat != null && lng != null) {
        final meters = Geolocator.distanceBetween(userLoc.latitude, userLoc.longitude, lat, lng);
        effectiveDist = meters < 1000
            ? '${meters.round()} m away'
            : '${(meters / 1000).toStringAsFixed(1)} km away';
      }
      final frontKind = isHotelOrStay
          ? PlaceFrontKind.hotel
          : (isSalon ? PlaceFrontKind.salon : PlaceFrontKind.cafe);
      final bizId = widget.businessId ?? (_profileData?['businessId']?.toString() ?? '');
      void openSalonCatalog() {
        Navigator.of(context, rootNavigator: true).push(
          MaterialPageRoute(
            builder: (_) => SalonServicesScreen(
              businessId: bizId.isNotEmpty ? bizId : (widget.branchId ?? ''),
              branchId: widget.branchId,
              businessName: widget.placeName,
              initialServices: _salonServices,
            ),
          ),
        );
      }

      return Scaffold(
        backgroundColor: context.heyLane.isDark ? context.heyLane.background : const Color(0xFFF8F6F0),
        body: CafePlaceFrontView(
          frontKind: frontKind,
          businessId: bizId,
          branchId: widget.branchId ?? _profileData?['branchId']?.toString(),
          placeName: widget.placeName,
          categoryLabel: _formattedFrontCategory(),
          tagline: (_profileData?['tagline']?.toString().trim().isNotEmpty == true)
              ? _profileData!['tagline'].toString().trim()
              : widget.subtitle.trim(),
          logoUrl: (_profileData?['logoUrl']?.toString().trim().isNotEmpty == true)
              ? _profileData!['logoUrl'].toString().trim()
              : widget.logoUrl,
          about: _effectiveAbout,
          address: _effectiveAddress,
          phone: _effectivePhone,
          website: (_profileData?['website']?.toString().trim() ?? ''),
          distanceLabel: effectiveDist,
          latitude: lat,
          longitude: lng,
          isOpen: _profileData?['isOpen'] is bool ? _profileData!['isOpen'] as bool : null,
          openingHours: formattedHours,
          weeklyHours: () {
            final rawWeekly =
                _profileData?['weeklyHours'] ??
                _profileData?['openingHoursByDay'];
            final weeklyMap = rawWeekly is Map
                ? rawWeekly
                : const <String, dynamic>{};
            const days = [
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ];
            return {
              for (final day in days)
                day: formatBusinessHours(
                  (weeklyMap[day] ??
                          weeklyMap[day.toLowerCase()] ??
                          weeklyMap[day.substring(0, 3).toLowerCase()] ??
                          formattedHours)
                      .toString(),
                  timeFormat: _effectiveTimeFormat,
                ),
            };
          }(),
          photos: _realPhotosOnly(),
          highlightImages: _realHighlightUrls(),
          resolvedMedia: _cafeCombinedMedia(),
          facilities: facilitiesList,
          facilityIcons: facilityIconsMap,
          vibeData: vibeMap,
          loyalty: loyaltyMap,
          offerPrice: widget.offerPrice,
          offerText: widget.offerText,
          isSaved: _isSaved,
          photoPageController: _photoPageController,
          currentPhotoIndex: _currentPhotoIndex,
          onPhotoPageChanged: (index) => setState(() => _currentPhotoIndex = index),
          onBack: () {
            if (OwnerPreviewRuntime.current != null && !Navigator.of(context).canPop()) {
              OwnerPreviewRuntime.current!.action('back');
            } else {
              Navigator.of(context).maybePop();
            }
          },
          onToggleSave: _toggleFavorite,
          onShare: _sharePlace,
          onCall: () {
            if (_effectivePhone.isNotEmpty) {
              launchUrl(Uri(scheme: 'tel', path: _effectivePhone));
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(context.tr('Phone number not provided yet.'))),
              );
            }
          },
          onDirections: _openDirections,
          onOpenChat: _openDirectChat,
          onOpenHoursSheet: () => _showHoursAndAddressSheet(context, formattedHours),
          onOpenMediaGallery: (initialIndex) {
            final mediaList = _cafeCombinedMedia();
            Navigator.of(context, rootNavigator: true).push(
              MaterialPageRoute(
                builder: (_) => PlaceMediaGalleryScreen(
                  placeName: widget.placeName,
                  media: mediaList,
                  initialIndex: initialIndex,
                ),
              ),
            );
          },
          onOpenFullMap: () {
            if (lat != null && lng != null) {
              Navigator.of(context, rootNavigator: true).push(
                MaterialPageRoute(
                  builder: (_) => _FullPlaceMapScreen(
                    placeName: widget.placeName,
                    address: _effectiveAddress,
                    target: LatLng(lat, lng),
                    onDirections: _openDirections,
                  ),
                ),
              );
            } else {
              _openDirections();
            }
          },
          onBookPrimary: isHotelOrStay
              ? _openSelectRooms
              : (isSalon ? openSalonCatalog : null),
          onOpenFullCatalog: isSalon ? openSalonCatalog : null,
          initialSalonServices: isSalon ? _salonServices : const [],
          reviewSection: _buildLaneVibeSection(context),
          highlightsSection: _buildHighlightsSection(context),
          policiesSection: _buildPoliciesSection(context),
        ),
      );
    }

    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: Stack(
        children: [
          // Main Scrollable Content
          _buildPlaceScroll(
            // Bottom padding to clear: Dock (64) + gap (12) + TabBar (64) + safe area + margin
            bottomPadding: bottomInset + 180,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // b) QUICK-FACTS STRIP (Raised card, 76 tall, below fixed hero)
                _buildQuickFactsStrip(overlap: false),

                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: HeyLaneSpacing.screenMargin,
                    vertical: HeyLaneSpacing.sectionGap,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (isCafeOrDining) ...[
                        CafeDiningSuite(
                          businessId: widget.businessId ?? '',
                          branchId: widget.branchId,
                          businessName: widget.placeName,
                          branchName: widget.subtitle,
                          address: _effectiveAddress,
                          phone: widget.phone,
                          reviewSection: _buildLaneVibeSection(context),
                        ),
                      ],
                      if (isGrocery) ...[
                        _buildGroceryProductsSection(context),
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                      ],
                      if (isSalon) ...[
                        SalonServiceSuite(
                          businessId: widget.businessId ?? '',
                          businessName: widget.placeName,
                          onEnquire: _openDirectChat,
                          onViewAll: () => Navigator.of(context, rootNavigator: true).push(
                            MaterialPageRoute(
                              builder: (_) => SalonServicesScreen(
                                businessId: widget.businessId ?? '',
                                branchId: widget.branchId,
                                businessName: widget.placeName,
                                initialServices: _salonServices,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                      ],
                      // c) ABOUT THE HOTEL / PLACE (from Admin Panel)
                      if (_effectiveAbout.isNotEmpty) ...[
                        _buildAboutSection(context),
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                      ],

                      // d) HIGHLIGHT IMAGES (from Admin Panel)
                      _buildHighlightsSection(context),

                      // e) FACILITIES & AMENITIES (from Admin Panel)
                      _buildFacilitiesSection(context),

                      // f) LANE VIBE (Real score & guest reviews)
                      if (!isCafeOrDining) _buildLaneVibeSection(context),

                      // g) HOTEL POLICIES (from Admin Panel)
                      if (isHotelOrStay || _profileData?['policies'] != null)
                        _buildPoliciesSection(context),

                      // h) CAFÉ & DINING SUITE (only for Cafe/Restaurant — NOT Hotel inline)
                      if (!isCafeOrDining && widget.showMenuFlag) ...[
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                        _buildMenuSection(),
                      ],

                      // i) OFFER TICKET (Gold fill - only if offer exists)
                      if (widget.offerText != null && widget.offerText!.trim().isNotEmpty) ...[
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                        _buildOfferTicket(),
                      ],

                      const SizedBox(height: HeyLaneSpacing.sectionGapLarge),

                      // j) GETTING THERE (Real interactive map, exact distance, business address)
                      _buildGettingThereSection(context),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // h) FLOATING ACTION DOCK
          // Positioned 12px above floating tab bar:
          // Tab bar sits at bottom: 20px + bottomInset; height: 64px.
          // Total dock bottom = bottomInset + 20 + 64 + 12 = bottomInset + 96px.
          Positioned(
            left: 16,
            right: 16,
            bottom: bottomInset + 96,
            child: _buildActionDock(context),
          ),
        ],
      ),
    );
  }

  Widget _buildPlaceScroll({required double bottomPadding, required Widget child}) {
    return FixedHeroSheet(
      hero: _buildHero(context),
      heroHeight: 500,
      bottomPadding: bottomPadding,
      child: child,
    );
  }

  // HERO SECTION
  Widget _buildHero(BuildContext context) {
    final photos = _resolvedPhotos;
    final totalPhotos = photos.length;

    return SizedBox(
      height: 500,
      child: Stack(
        children: [
          // Background Photo PageView or Fallback
          Positioned.fill(
            child: totalPhotos > 0
                ? PageView.builder(
                    controller: _photoPageController,
                    reverse: true,
                    onPageChanged: (index) {
                      setState(() {
                        _currentPhotoIndex = index;
                      });
                    },
                    itemBuilder: (context, index) {
                      final photoUrl = photos[index % totalPhotos];
                      if (photoUrl.startsWith('asset:')) {
                        return Image.asset(
                          photoUrl.substring('asset:'.length),
                          fit: BoxFit.cover,
                          alignment: Alignment.centerRight,
                          semanticLabel: 'Temporary café photo preview ${index % totalPhotos + 1}',
                        );
                      }
                      return HeyLaneNetworkImage(
                        url: photoUrl,
                        fit: BoxFit.cover,
                        fallbackIcon: HeyLaneIconName.catCafe,
                      );
                    },
                  )
                : Container(
                    color: HeyLaneColors.nightSurface,
                    child: const Center(
                      child: HeyLaneIcon(
                        HeyLaneIconName.catCafe,
                        size: 64,
                        color: HeyLaneColors.hairlineOnDark,
                      ),
                    ),
                  ),
          ),

          // Gradient scrim
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black.withValues(alpha: 0.38),
                    Colors.transparent,
                    Colors.transparent,
                    const Color(0xFF081C16).withValues(alpha: 0.88),
                  ],
                  stops: const [0.0, 0.26, 0.45, 1.0],
                ),
              ),
            ),
          ),

          // Glass Action Buttons: Back, Share, Save
          Positioned(
            top: MediaQuery.paddingOf(context).top + 8,
            left: 16,
            right: 16,
            child: Row(
              children: [
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiBack,
                  onTap: () {
                    if (OwnerPreviewRuntime.current != null && !Navigator.of(context).canPop()) {
                      OwnerPreviewRuntime.current!.action('back');
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  },
                ),
                const Spacer(),
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiShare,
                  onTap: _sharePlace,
                ),
                const SizedBox(width: 10),
                GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: _toggleFavorite,
                  child: Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.black.withValues(alpha: 0.32),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.28)),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.14),
                          blurRadius: 10,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Icon(
                      _isSaved ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                      color: _isSaved ? const Color(0xFFFF3B5C) : Colors.white,
                      size: 21,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Hero bottom text info & photo dots
          Positioned(
            left: 20,
            right: 20,
            bottom: 60,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Category eyebrow badge
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                  decoration: BoxDecoration(
                    color: context.heyLane.surface.withValues(alpha: 0.18),
                    borderRadius: HeyLaneRadius.borderFull,
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: HeyLaneNetworkImage(
                          url: _profileData?['logoUrl'] is String ? _profileData!['logoUrl'] as String : null,
                          width: 20,
                          height: 20,
                          fit: BoxFit.contain,
                          semanticLabel: '${widget.placeName} logo',
                          fallback: const HeyLaneIcon(HeyLaneIconName.catCafe,
                            size: 16, color: HeyLaneColors.gold),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          widget.categoryEyebrow,
                          style: const TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.7,
                            color: HeyLaneColors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),

                // Name (displayXl Bricolage 44pt)
                Text(widget.placeName, style: HeyLaneType.displayXl(color: HeyLaneColors.white)),

                const SizedBox(height: 6),

                // Subtitle & Photo dots
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Builder(
                        builder: (_) {
                          final effectiveSubtitle =
                              (_profileData?['tagline']?.toString().trim().isNotEmpty == true)
                                  ? _profileData!['tagline'].toString().trim()
                                  : widget.subtitle.trim();
                          if (effectiveSubtitle.isEmpty) return const SizedBox.shrink();
                          return Text(
                            effectiveSubtitle,
                            style: HeyLaneType.bodyL(color: Colors.white.withValues(alpha: 0.88)),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          );
                        },
                      ),
                    ),
                    if (totalPhotos > 1) ...[
                      const SizedBox(width: 8),
                      // Photo dots
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: List.generate(totalPhotos, (index) {
                          final isSelected = index == _currentPhotoIndex % totalPhotos;
                          return GestureDetector(
                            onTap: () {
                              _photoPageController.animateToPage(
                                _currentPhotoIndex + (index - _currentPhotoIndex % totalPhotos + totalPhotos) % totalPhotos,
                                duration: const Duration(milliseconds: 300),
                                curve: Curves.easeInOut,
                              );
                            },
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 250),
                              margin: const EdgeInsets.only(left: 4),
                              width: isSelected ? 18 : 6,
                              height: 4,
                              decoration: BoxDecoration(
                                color: isSelected ? context.heyLane.surface : context.heyLane.surface.withValues(alpha: 0.45),
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                          );
                        }),
                      ),
                    ],
                  ],
                ),
                if (_resolvedMedia.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  GestureDetector(
                    onTap: _openMediaGallery,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.55),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.3)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.photo_library_outlined, size: 15, color: Colors.white),
                          const SizedBox(width: 6),
                          Text(
                            context.tr("See all {0} photos & videos", {'0': _resolvedMedia.length}),
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGlassCircleButton({
    required HeyLaneIconName icon,
    required VoidCallback onTap,
    Color? iconColor,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: context.heyLane.surface.withValues(alpha: 0.22),
          border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.1),
              blurRadius: 10,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Center(
          child: HeyLaneIcon(icon, size: 20, color: iconColor ?? HeyLaneColors.white),
        ),
      ),
    );
  }

  // QUICK-FACTS STRIP
  String? get _effectiveTimeFormat {
    final fromProfile = _profileData?['openingHoursTimeFormat']?.toString().trim();
    if (fromProfile != null && fromProfile.isNotEmpty) return fromProfile;
    final fromWidget = widget.openingHoursTimeFormat?.trim();
    if (fromWidget != null && fromWidget.isNotEmpty) return fromWidget;
    return null;
  }

  Widget _buildQuickFactsStrip({bool overlap = true}) {
    final rawHours = (_profileData?['openingHours']?.toString().trim().isNotEmpty == true)
        ? _profileData!['openingHours'].toString().trim()
        : (widget.openingHours?.trim().isNotEmpty == true ? widget.openingHours!.trim() : '7:00 AM – 11:00 PM');
    final hours = formatBusinessHours(rawHours, timeFormat: _effectiveTimeFormat);

    String? liveDistance = _distanceLabel;
    final userLoc = ref.watch(userLocationProvider).location;
    final pLat = _effectiveLat;
    final pLng = _effectiveLng;
    if (liveDistance == null && userLoc != null && pLat != null && pLng != null) {
      final meters = Geolocator.distanceBetween(userLoc.latitude, userLoc.longitude, pLat, pLng);
      liveDistance = meters < 1000
          ? '${meters.round()} m away'
          : '${(meters / 1000).toStringAsFixed(1)} km away';
    }

    final bizId = (widget.businessId ?? _profileData?['businessId'] ?? '').toString();
    final dashWallets = ref.watch(dashboardResourceProvider).asData?.value.data?.wallets ?? const [];
    final liveWallet = dashWallets.where((w) => w.businessId == bizId).firstOrNull;
    final rawProfilePts = _profileData?['customerPoints'];
    final int livePoints = liveWallet?.points ??
        (rawProfilePts is num ? rawProfilePts.toInt() : widget.points);

    final vibeRaw = _profileData?['vibe'];
    final vibeScoreRaw = vibeRaw is Map
        ? (vibeRaw['overallScore'] ?? vibeRaw['score'] ?? vibeRaw['rating'])
        : null;
    final vibeScoreNum = vibeScoreRaw is num
        ? vibeScoreRaw.toDouble()
        : double.tryParse(vibeScoreRaw?.toString() ?? '');
    final liveVibeLabel = (vibeScoreNum != null && vibeScoreNum > 0)
        ? vibeScoreNum.toStringAsFixed(1)
        : '--';

    return Transform.translate(
      offset: Offset(0, overlap ? -36 : 0),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 20),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(color: HeyLaneColors.night.withValues(alpha: .10), blurRadius: 24, offset: const Offset(0, 10)),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 14),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(24),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [HeyLaneColors.white.withValues(alpha: .94), context.heyLane.selection.withValues(alpha: .82), HeyLaneColors.white.withValues(alpha: .9)],
                ),
                border: Border.all(color: HeyLaneColors.white.withValues(alpha: .95), width: 1.4),
              ),
              child: Column(
                children: [
                  IntrinsicHeight(
                    child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      _quickFactCell(
                        icon: const HeyLaneIcon(HeyLaneIconName.catRide, size: 16, color: HeyLaneColors.emerald),
                        iconBackground: context.heyLane.selection,
                        label: liveDistance ?? 'Directions',
                        subtitle: liveDistance != null ? 'from you' : 'Tap map',
                      ),
                      _quickFactDivider(),
                      _quickFactCell(
                        icon: const HeyLaneIcon(HeyLaneIconName.tabPasses, size: 16, color: HeyLaneColors.goldInk),
                        iconBackground: HeyLaneColors.goldTint,
                        label: '$livePoints',
                        subtitle: 'your points',
                      ),
                      _quickFactDivider(),
                      _quickFactCell(
                        icon: const Icon(Icons.star_rounded, size: 16, color: HeyLaneColors.goldInk),
                        iconBackground: HeyLaneColors.goldTint,
                        label: liveVibeLabel,
                        subtitle: 'Lane Vibe',
                      ),
                    ]),
                  ),
                  const SizedBox(height: 12),
                  Material(
                    color: context.heyLane.surface,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => _showHoursAndAddressSheet(context, hours),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            HeyLaneIcon(HeyLaneIconName.uiClock, size: 20,
                              color: context.heyLane.accent),
                            const SizedBox(width: 10),
                            Expanded(child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Open', style: HeyLaneType.caption(color: context.heyLane.accent)),
                                const SizedBox(height: 2),
                                Text(hours, style: HeyLaneType.body(color: context.heyLane.text)),
                              ],
                            )),
                            const SizedBox(width: 6),
                            Icon(Icons.chevron_right_rounded, size: 20,
                              color: context.heyLane.muted),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _quickFactDivider() => Container(
    width: 1,
    margin: const EdgeInsets.symmetric(vertical: 6),
    decoration: BoxDecoration(gradient: LinearGradient(
      begin: Alignment.topCenter, end: Alignment.bottomCenter,
      colors: [Colors.transparent, context.heyLane.strongBorder, Colors.transparent],
    )),
  );

  Widget _quickFactCell({required Widget icon, required Color iconBackground, required String label, required String subtitle, Color labelColor = HeyLaneColors.ink, VoidCallback? onTap}) => Expanded(
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 5),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Container(
              width: 24, height: 24,
              decoration: BoxDecoration(color: iconBackground, shape: BoxShape.circle),
              alignment: Alignment.center,
              child: icon,
            ),
            const SizedBox(width: 5),
            Flexible(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis,
              style: TextStyle(color: labelColor, fontSize: 15, height: 1.2, fontWeight: FontWeight.w700))),
          ]),
          const SizedBox(height: 6),
          Text(subtitle, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center,
            style: HeyLaneType.bodyS(color: context.heyLane.muted)),
        ]),
      ),
    ),
  );

  // PEOPLE ORDER (MENU) - FEATURE FLAGGED

  Widget _buildGroceryProductsSection(BuildContext context) {
    final bizId = widget.businessId ?? widget.branchId ?? '';
    final preview = _groceryProducts.take(6).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('Products & Inventory'), style: HeyLaneType.title2(color: context.heyLane.text)),
            if (_groceryProducts.isNotEmpty)
              TextButton(
                onPressed: () {
                  Navigator.of(context, rootNavigator: true).push(
                    MaterialPageRoute(
                      builder: (_) => GroceryProductsScreen(
                        businessId: bizId,
                        businessName: widget.placeName,
                        initialProducts: _groceryProducts,
                      ),
                    ),
                  );
                },
                child: Text(
                  context.tr('View all products'),
                  style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                      .copyWith(fontWeight: FontWeight.w700),
                ),
              ),
          ],
        ),
        const SizedBox(height: 10),
        if (_groceryProductsLoading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 20),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (preview.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: context.heyLane.surface,
              borderRadius: HeyLaneRadius.borderM,
              border: Border.all(color: context.heyLane.border),
            ),
            child: Text(
              context.tr('No products listed yet'),
              style: HeyLaneType.bodyS(color: context.heyLane.muted),
            ),
          )
        else ...[
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: preview.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 0.80,
            ),
            itemBuilder: (_, idx) => GroceryProductCard(product: preview[idx]),
          ),
          if (_groceryProducts.length > 6) ...[
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () {
                  Navigator.of(context, rootNavigator: true).push(
                    MaterialPageRoute(
                      builder: (_) => GroceryProductsScreen(
                        businessId: bizId,
                        businessName: widget.placeName,
                        initialProducts: _groceryProducts,
                      ),
                    ),
                  );
                },
                style: OutlinedButton.styleFrom(
                  foregroundColor: HeyLaneColors.emerald,
                  side: BorderSide(color: HeyLaneColors.emerald.withValues(alpha: 0.4)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
                child: Text(
                  context.tr('View all products ({0})', {'0': _groceryProducts.length}),
                  style: HeyLaneType.label(color: HeyLaneColors.emerald),
                ),
              ),
            ),
          ],
        ],
      ],
    );
  }

  Widget _buildMenuSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('People order'), style: HeyLaneType.title2(color: context.heyLane.text)),
            Text(context.tr('Popular items'), style: HeyLaneType.caption(color: context.heyLane.muted).copyWith(fontWeight: FontWeight.w600)),
          ],
        ),
        const SizedBox(height: 10),

        ..._menuItems.map((item) {
          final hasTag = item['tag']!.isNotEmpty;

          return Container(
            height: 44,
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(
              children: [
                Text(item['name']!, style: HeyLaneType.bodyL(color: context.heyLane.text)),
                if (hasTag) ...[
                  const SizedBox(width: 8),
                  Container(
                    height: 20,
                    padding: const EdgeInsets.symmetric(horizontal: 7),
                    decoration: BoxDecoration(
                      color: context.heyLane.selection,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Center(
                      child: Text(
                        item['tag']!,
                        style: TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: context.heyLane.accent,
                        ),
                      ),
                    ),
                  ),
                ],
                // Dotted leader line
                Expanded(
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 8),
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        return Flex(
                          direction: Axis.horizontal,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: List.generate(
                            (constraints.constrainWidth() / 8).floor(),
                            (_) => SizedBox(
                              width: 2,
                              height: 1,
                              child: DecoratedBox(
                                decoration: BoxDecoration(color: context.heyLane.subtle),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
                Text(item['price']!, style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 15)),
              ],
            ),
          );
        }),
      ],
    );
  }

  // OFFER TICKET
  Widget _buildOfferTicket() {
    final hasPrice = widget.offerPrice != null && widget.offerPrice!.trim().isNotEmpty;
    final hasText = widget.offerText != null && widget.offerText!.trim().isNotEmpty;
    if (!hasPrice && !hasText) {
      return const SizedBox.shrink();
    }
    final price = hasPrice ? widget.offerPrice! : context.tr('OFFER');
    final text = hasText ? widget.offerText! : context.tr('Special offer available');

    return Container(
      height: 104,
      decoration: BoxDecoration(
        color: HeyLaneColors.gold,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Stack(
        children: [
          Row(
            children: [
              // Left stub (Price + OFFER)
              SizedBox(
                width: 104,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      price,
                      style: GoogleFonts.bricolageGrotesque(
                        fontSize: price.length > 5 ? 24 : 30,
                        height: 1.0,
                        fontWeight: FontWeight.w700,
                        color: HeyLaneColors.night,
                      ),
                    ),
                    const SizedBox(height: 4),
                     Text(
                      context.tr('OFFER'),
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                        color: HeyLaneColors.night,
                      ),
                    ),
                  ],
                ),
              ),

              // Dashed vertical separator
              CustomPaint(
                size: const Size(1, 76),
                painter: _DashedLinePainter(color: HeyLaneColors.night.withValues(alpha: 0.35)),
              ),

              // Right stub description
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        text,
                        style: HeyLaneType.label(color: HeyLaneColors.night).copyWith(fontSize: 16),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        context.tr('Weekdays · from this place · Special'),
                        style: HeyLaneType.caption(color: HeyLaneColors.night.withValues(alpha: 0.8)),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Perforation cutouts (24pt paper circles at top and bottom of divider line)
          Positioned(
            left: 92,
            top: -12,
            child: Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: context.heyLane.background,
                shape: BoxShape.circle,
              ),
            ),
          ),
          Positioned(
            left: 92,
            bottom: -12,
            child: Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: context.heyLane.background,
                shape: BoxShape.circle,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ABOUT THE HOTEL / BUSINESS
  Widget _buildAboutSection(BuildContext context) {
    final about = _effectiveAbout;
    if (about.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          isHotelOrStay ? context.tr('About the hotel') : context.tr('About'),
          style: HeyLaneType.title2(color: context.heyLane.text),
        ),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: context.heyLane.border),
          ),
          child: Text(
            about,
            style: HeyLaneType.body(color: context.heyLane.secondaryText).copyWith(height: 1.5),
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  // HIGHLIGHT IMAGES
  Widget _buildHighlightsSection(BuildContext context) {
    final raw = _profileData?['highlightImages'];
    final List<String> urls = [];
    if (raw is List) {
      for (final item in raw) {
        if (item is String && item.trim().isNotEmpty) {
          urls.add(item.trim());
        } else if (item is Map && item['url'] != null && item['url'].toString().trim().isNotEmpty) {
          urls.add(item['url'].toString().trim());
        }
      }
    }
    if (urls.isEmpty) return const SizedBox.shrink();

    final highlightMedia = urls.map((u) => <String, dynamic>{'url': u, 'type': 'IMAGE'}).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('Highlights'), style: HeyLaneType.title2(color: context.heyLane.text)),
            GestureDetector(
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => PlaceMediaGalleryScreen(
                      placeName: context.tr("{0} • Highlights", {'0': widget.placeName}),
                      media: highlightMedia,
                    ),
                  ),
                );
              },
              child: Text(
                context.tr("See all ({0})", {'0': urls.length}),
                style: HeyLaneType.label(color: context.heyLane.accent),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 144,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: urls.length,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              return GestureDetector(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => PlaceMediaGalleryScreen(
                        placeName: context.tr("{0} • Highlights", {'0': widget.placeName}),
                        media: highlightMedia,
                        initialIndex: index,
                      ),
                    ),
                  );
                },
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: SizedBox(
                    width: 204,
                    height: 144,
                    child: HeyLaneNetworkImage(
                      url: urls[index],
                      fit: BoxFit.cover,
                      fallbackIcon: HeyLaneIconName.tabLaneMaps,
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  // FACILITIES & AMENITIES
  Widget _buildFacilitiesSection(BuildContext context) {
    final raw = _profileData?['facilities'];
    final List<String> facilities = [];
    if (raw is List) {
      for (final item in raw) {
        final s = item?.toString().trim() ?? '';
        if (s.isNotEmpty) facilities.add(s);
      }
    }
    if (facilities.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(context.tr('Facilities & Amenities'), style: HeyLaneType.title2(color: context.heyLane.text)),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: facilities.map((facility) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: context.heyLane.border),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.check_circle_outline, size: 16, color: HeyLaneColors.emerald),
                  const SizedBox(width: 7),
                  Text(
                    facility,
                    style: HeyLaneType.caption(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            );
          }).toList(),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  // LANE VIBE
  Future<void> _showGiveVibeSheet(BuildContext context) async {
    int selectedRating = 5;
    final selectedTags = <String>{};
    var comment = '';
    final presetTags = [
      context.tr('Great Service'),
      context.tr('Clean & Hygienic'),
      context.tr('Peaceful & Quiet'),
      context.tr('Value for Money'),
      context.tr('Cozy Aesthetics'),
      context.tr('Fast WiFi'),
    ];
    bool submitting = false;
    VibePhoto? photo;
    double? photoProgress;
    String? photoError;

    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      barrierColor: Colors.black.withValues(alpha: 0.14),
      sheetAnimationStyle: const AnimationStyle(
        duration: Duration(milliseconds: 380),
        reverseDuration: Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
        reverseCurve: Curves.easeInCubic,
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final bottomInset = MediaQuery.of(ctx).viewInsets.bottom;
            final isDark = ctx.heyLane.isDark;
            final glassColors = isDark
                ? const [Color(0x3D182420), Color(0x260F1614)]
                : const [Color(0x40FFFFFF), Color(0x24FFFFFF)];
            final innerGlassFill = isDark
                ? Colors.white.withValues(alpha: 0.08)
                : Colors.white.withValues(alpha: 0.22);
            final glassBorder = isDark
                ? Colors.white.withValues(alpha: 0.34)
                : Colors.white.withValues(alpha: 0.68);
            return ClipRRect(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(32),
              ),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 28, sigmaY: 28),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: const BorderRadius.vertical(
                      top: Radius.circular(32),
                    ),
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: glassColors,
                    ),
                    border: Border(
                      top: BorderSide(color: glassBorder, width: 1.4),
                    ),
                  ),
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(20, 14, 20, 24 + bottomInset),
                    child: SingleChildScrollView(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Center(
                            child: Container(
                              width: 42,
                              height: 4.5,
                              decoration: BoxDecoration(
                                color: isDark
                                    ? Colors.white.withValues(alpha: 0.35)
                                    : Colors.black.withValues(alpha: 0.18),
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Text(
                            context.tr('Give Lane Vibe'),
                            style: HeyLaneType.title2(color: ctx.heyLane.text),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            context.tr("Share your experience at {0}", {
                              '0': widget.placeName,
                            }),
                            style: HeyLaneType.caption(
                              color: ctx.heyLane.muted,
                            ),
                          ),
                          const SizedBox(height: 16),
                          Container(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            decoration: BoxDecoration(
                              color: innerGlassFill,
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: glassBorder),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: List.generate(5, (i) {
                                final star = i + 1;
                                final active = star <= selectedRating;
                                return IconButton(
                                  onPressed: () => setModalState(
                                    () => selectedRating = star,
                                  ),
                                  icon: Icon(
                                    active
                                        ? Icons.star_rounded
                                        : Icons.star_outline_rounded,
                                    size: 36,
                                    color: active
                                        ? HeyLaneColors.gold
                                        : ctx.heyLane.muted,
                                  ),
                                );
                              }),
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            context.tr('What stood out?'),
                            style: HeyLaneType.label(color: ctx.heyLane.text),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: presetTags.map((tag) {
                              final active = selectedTags.contains(tag);
                              return GestureDetector(
                                onTap: () => setModalState(() {
                                  if (active) {
                                    selectedTags.remove(tag);
                                  } else {
                                    selectedTags.add(tag);
                                  }
                                }),
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 160),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 13,
                                    vertical: 8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: active
                                        ? HeyLaneColors.emerald
                                        : innerGlassFill,
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: active
                                          ? HeyLaneColors.emerald
                                          : glassBorder,
                                    ),
                                  ),
                                  child: Text(
                                    tag,
                                    style: HeyLaneType.caption(
                                      color: active
                                          ? Colors.white
                                          : ctx.heyLane.text,
                                    ).copyWith(fontWeight: FontWeight.w600),
                                  ),
                                ),
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 14),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(20),
                            child: BackdropFilter(
                              filter: ImageFilter.blur(sigmaX: 14, sigmaY: 14),
                              child: Container(
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(20),
                                  gradient: LinearGradient(
                                    begin: Alignment.topLeft,
                                    end: Alignment.bottomRight,
                                    colors: isDark
                                        ? [
                                            Colors.white.withValues(alpha: 0.12),
                                            Colors.white.withValues(alpha: 0.05),
                                          ]
                                        : [
                                            Colors.white.withValues(alpha: 0.34),
                                            Colors.white.withValues(alpha: 0.14),
                                          ],
                                  ),
                                  border: Border.all(
                                    color: glassBorder,
                                    width: 1.2,
                                  ),
                                ),
                                child: TextField(
                                  onChanged: (value) => comment = value,
                                  maxLines: 3,
                                  style: TextStyle(color: ctx.heyLane.text),
                                  decoration: InputDecoration(
                                    filled: false,
                                    labelText: context.tr(
                                      'Your review (Optional)',
                                    ),
                                    hintText: context.tr(
                                      'How was the vibe, cleanliness, or service?',
                                    ),
                                    border: InputBorder.none,
                                    enabledBorder: InputBorder.none,
                                    focusedBorder: InputBorder.none,
                                    contentPadding: const EdgeInsets.all(14),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          VibePhotoField(
                            photo: photo,
                            submitting: submitting,
                            progress: photoProgress,
                            error: photoError,
                            onChanged: (value) => setModalState(() {
                              photo = value;
                              photoError = null;
                            }),
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            height: 52,
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(999),
                              child: BackdropFilter(
                                filter: ImageFilter.blur(
                                  sigmaX: 16,
                                  sigmaY: 16,
                                ),
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(999),
                                    gradient: LinearGradient(
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                      colors: [
                                        HeyLaneColors.emerald.withValues(
                                          alpha: 0.62,
                                        ),
                                        HeyLaneColors.emeraldDark.withValues(
                                          alpha: 0.48,
                                        ),
                                      ],
                                    ),
                                    border: Border.all(
                                      color: Colors.white.withValues(
                                        alpha: 0.55,
                                      ),
                                      width: 1.3,
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: HeyLaneColors.emerald
                                            .withValues(alpha: 0.25),
                                        blurRadius: 16,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: Material(
                                    color: Colors.transparent,
                                    child: InkWell(
                                      borderRadius: BorderRadius.circular(999),
                                      onTap: submitting
                                  ? null
                                  : () async {
                                      setModalState(() {
                                        submitting = true;
                                        photoProgress = null;
                                        photoError = null;
                                      });
                                      try {
                                        final user = ref
                                            .read(sessionControllerProvider)
                                            .asData
                                            ?.value
                                            ?.user;
                                        final effectiveBizId =
                                            (widget.businessId != null &&
                                                    widget.businessId!
                                                        .isNotEmpty)
                                                ? widget.businessId!
                                                : (_profileData?['businessId']
                                                          ?.toString() ??
                                                      '');
                                        final effectiveBranchId =
                                            (widget.branchId != null &&
                                                    widget.branchId!.isNotEmpty)
                                                ? widget.branchId!
                                                : (_profileData?['branchId']
                                                          ?.toString() ??
                                                      '');
                                        await LaneChatApiClient.request(
                                          'POST',
                                          user == null
                                              ? '/customer/vibe/reviews'
                                              : '/customer/vibe/my-reviews',
                                          onSendProgress: photo == null
                                              ? null
                                              : (sent, total) {
                                                  if (ctx.mounted &&
                                                      total > 0) {
                                                    setModalState(
                                                      () => photoProgress =
                                                          sent / total,
                                                    );
                                                  }
                                                },
                                          data: {
                                            if (photo != null)
                                              'image': photo!.dataUrl,
                                            if (effectiveBizId.isNotEmpty)
                                              'businessId': effectiveBizId,
                                            if (effectiveBranchId.isNotEmpty)
                                              'branchId': effectiveBranchId,
                                            if (user?.name != null &&
                                                user!.name.isNotEmpty)
                                              'guestName': user.name,
                                            'rating': selectedRating,
                                            if (selectedTags.isNotEmpty)
                                              'vibeTags': selectedTags.toList(),
                                            if (comment.trim().isNotEmpty)
                                              'comment': comment.trim(),
                                          },
                                        );
                                        if (mounted) {
                                          ref.invalidate(circlePicksProvider);
                                        }
                                        if (ctx.mounted) {
                                          Navigator.of(ctx).pop();
                                        }
                                        await _loadPlaceProfile();
                                        if (context.mounted) {
                                          ScaffoldMessenger.of(
                                            context,
                                          ).showSnackBar(
                                            SnackBar(
                                              content: Text(
                                                context.tr(
                                                  'Thanks for sharing your Lane Vibe!',
                                                ),
                                              ),
                                            ),
                                          );
                                        }
                                      } catch (_) {
                                        if (ctx.mounted) {
                                          setModalState(() {
                                            submitting = false;
                                            if (photo != null) {
                                              photoError =
                                                  'Could not submit this photo. Try again or remove it.';
                                            }
                                          });
                                        }
                                        if (context.mounted) {
                                          ScaffoldMessenger.of(
                                            context,
                                          ).showSnackBar(
                                            SnackBar(
                                              content: Text(
                                                context.tr(
                                                  'Could not submit Lane Vibe. Please try again.',
                                                ),
                                              ),
                                            ),
                                          );
                                        }
                                      }
                                    },
                                      child: Center(
                                        child: Text(
                                          submitting
                                              ? context.tr('Submitting...')
                                              : context.tr('Submit Lane Vibe'),
                                          style: HeyLaneType.label(
                                            color: Colors.white,
                                          ).copyWith(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _showAllVibesSheet(
    BuildContext context, {
    required List<Map<String, dynamic>> reviews,
    required double? score,
    required int totalReviews,
    required List<String> tags,
  }) {
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: context.heyLane.background,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return DraggableScrollableSheet(
          initialChildSize: 0.78,
          minChildSize: 0.5,
          maxChildSize: 0.94,
          expand: false,
          builder: (_, scrollController) {
            return Column(
              children: [
                const SizedBox(height: 12),
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: context.heyLane.border,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(context.tr("All Lane Vibes ({0})", {'0': totalReviews}), style: HeyLaneType.title2(color: context.heyLane.text)),
                          if (score != null && totalReviews > 0)
                            Text(
                              context.tr("★ {0} average rating at {1}", {'0': score.toStringAsFixed(1), '1': widget.placeName}),
                              style: HeyLaneType.caption(color: context.heyLane.muted),
                            ),
                        ],
                      )),
                      const SizedBox(width: 8),
                      GestureDetector(
                        onTap: () {
                          Navigator.of(ctx).pop();
                          _showGiveVibeSheet(context);
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: HeyLaneColors.emerald,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            context.tr('+ Give Vibe'),
                            style: HeyLaneType.caption(color: Colors.white).copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1),
                Expanded(
                  child: reviews.isEmpty
                      ? Center(
                          child: Text(
                            context.tr('No vibes shared yet.'),
                            style: HeyLaneType.body(color: context.heyLane.muted),
                          ),
                        )
                      : ListView.separated(
                          controller: scrollController,
                          padding: const EdgeInsets.all(16),
                          itemCount: reviews.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 8),
                          itemBuilder: (_, index) {
                            final r = reviews[index];
                            final author = (r['guestName'] ?? r['author'] ?? r['userName'] ?? r['customerName'] ?? context.tr('Guest')).toString();
                            final comment = (r['comment'] ?? r['text'] ?? r['note'] ?? '').toString().trim();
                            final rating = r['rating']?.toString() ?? '';
                            final date = (r['date'] ?? '').toString().trim();
                            final reply = (r['reply'] ?? '').toString().trim();
                            final rTags = (r['vibeTags'] is List)
                                ? (r['vibeTags'] as List).map((e) => e?.toString() ?? '').where((s) => s.isNotEmpty).toList()
                                : const <String>[];

                            return Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: context.heyLane.surface,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: context.heyLane.border),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(author, style: HeyLaneType.label(color: context.heyLane.text)),
                                            if (date.isNotEmpty) ...[
                                              const SizedBox(height: 2),
                                              Text(date, style: HeyLaneType.caption(color: context.heyLane.muted)),
                                            ],
                                          ],
                                        ),
                                      ),
                                      if (rating.isNotEmpty) ...[
                                        const SizedBox(width: 8),
                                        Text('★ $rating', style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w700)),
                                      ],
                                    ],
                                  ),
                                  if (rTags.isNotEmpty) ...[
                                    const SizedBox(height: 8),
                                    Wrap(
                                      spacing: 6,
                                      runSpacing: 6,
                                      children: rTags.map((t) => Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: HeyLaneColors.night.withValues(alpha: 0.06),
                                          borderRadius: BorderRadius.circular(999),
                                        ),
                                        child: Text(t, style: HeyLaneType.caption(color: context.heyLane.secondaryText)),
                                      )).toList(),
                                    ),
                                  ],
                                  if (comment.isNotEmpty) ...[
                                    const SizedBox(height: 6),
                                    Text(comment, style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                                  ],
                                  VibeReviewPhoto(photos: r['photos']),
                                  if (reply.isNotEmpty) ...[
                                    const SizedBox(height: 8),
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(8),
                                      decoration: BoxDecoration(
                                        color: HeyLaneColors.emerald.withValues(alpha: 0.08),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Text(
                                        context.tr("Reply: {0}", {'0': reply}),
                                        style: HeyLaneType.caption(color: context.heyLane.accent),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            );
                          },
                        ),
                ),
              ],
            );
          },
        );
      },
    );
  }

  Widget _buildLaneVibeSection(BuildContext context) {
    final vibe = _profileData?['vibe'];
    final vibeMap = vibe is Map ? vibe : const <String, dynamic>{};

    final scoreRaw = vibeMap['overallScore'] ?? vibeMap['score'] ?? vibeMap['rating'];
    final double? score = scoreRaw is num ? scoreRaw.toDouble() : double.tryParse(scoreRaw?.toString() ?? '');
    final totalReviews = (vibeMap['totalReviews'] ?? vibeMap['reviewCount'] ?? 0) as num;
    final tagsRaw = vibeMap['popularVibeTags'] ?? vibeMap['tags'];
    final List<String> tags = tagsRaw is List
        ? tagsRaw
            .map((e) => e is Map ? (e['label'] ?? e['tag'] ?? '').toString().trim() : (e?.toString().trim() ?? ''))
            .where((s) => s.isNotEmpty)
            .toList()
        : const [];
    final reviewsRaw = vibeMap['reviews'];
    final List<Map<String, dynamic>> reviews = reviewsRaw is List
        ? reviewsRaw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : const [];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Flexible(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    child: Text(
                      context.tr('Lane Vibe'),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.title2(color: context.heyLane.text),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Material(
                    color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(999),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(999),
                      onTap: () => _showAllVibesSheet(
                        context,
                        reviews: reviews,
                        score: score,
                        totalReviews: totalReviews.toInt(),
                        tags: tags,
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.star_rounded,
                              size: 16,
                              color: HeyLaneColors.emerald,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              score != null ? score.toStringAsFixed(1) : '0.0',
                              style: HeyLaneType.caption(
                                color: context.heyLane.accent,
                              ).copyWith(fontWeight: FontWeight.w800),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Material(
              color: HeyLaneColors.emerald,
              borderRadius: BorderRadius.circular(999),
              child: InkWell(
                borderRadius: BorderRadius.circular(999),
                onTap: () => _showGiveVibeSheet(context),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 9,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.add_rounded,
                        size: 17,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        context.tr('Give Vibe'),
                        style: HeyLaneType.label(color: Colors.white).copyWith(
                          fontSize: 13.5,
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
        if (tags.isEmpty && reviews.isEmpty) ...[
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: context.heyLane.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: context.heyLane.border),
            ),
            child: Text(
              context.tr("No vibes shared yet. Be the first to rate {0}!", {'0': widget.placeName}),
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),
          ),
        ],
        if (tags.isNotEmpty) ...[
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: tags.map((tag) {
              return Container(
                padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                decoration: BoxDecoration(
                  color: HeyLaneColors.night.withValues(alpha: 0.06),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  tag,
                  style: HeyLaneType.caption(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w600),
                ),
              );
            }).toList(),
          ),
        ],
        if (reviews.isNotEmpty) ...[
          const SizedBox(height: 12),
          ...reviews.take(1).map((r) {
            final author = (r['guestName'] ?? r['author'] ?? r['userName'] ?? r['customerName'] ?? context.tr('Guest')).toString();
            final comment = (r['comment'] ?? r['text'] ?? r['note'] ?? '').toString().trim();
            final rating = r['rating']?.toString() ?? '';
            return Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: context.heyLane.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(child: Text(author, style: HeyLaneType.label(color: context.heyLane.text))),
                      if (rating.isNotEmpty)
                        Text('★ $rating', style: HeyLaneType.caption(color: context.heyLane.accent)),
                    ],
                  ),
                  if (comment.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(comment, style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                  ],
                  VibeReviewPhoto(photos: r['photos']),
                ],
              ),
            );
          }),
          if (reviews.length > 1)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton(
                onPressed: () => _showAllVibesSheet(
                  context,
                  reviews: reviews,
                  score: score,
                  totalReviews: totalReviews.toInt(),
                  tags: tags,
                ),
                child: Text(
                  context.tr("See all {0} vibes ›", {'0': totalReviews.toInt()}),
                  style: HeyLaneType.label(color: context.heyLane.accent),
                ),
              ),
            ),
        ],
        const SizedBox(height: 24),
      ],
    );
  }

  // HOTEL POLICIES & HOUSE RULES
  Widget _buildPoliciesSection(BuildContext context) {
    final policies = _profileData?['policies'];
    if (policies is! Map) return const SizedBox.shrink();

    final sectionTitleRaw = (policies['sectionTitle'] ?? '').toString().trim();
    final cancellationLabelRaw = (policies['cancellationLabel'] ?? '').toString().trim();
    final secondaryLabelRaw = (policies['secondaryLabel'] ?? '').toString().trim();
    final checkIn = isHotelOrStay ? (policies['checkInTime'] ?? '').toString().trim() : '';
    final checkOut = isHotelOrStay ? (policies['checkOutTime'] ?? '').toString().trim() : '';
    final cancellation = (policies['cancellationPolicy'] ?? '').toString().trim();
    final idReq = (policies['idRequirement'] ?? '').toString().trim();
    final houseRulesRaw = policies['houseRules'];
    final List<String> rules = [];
    if (houseRulesRaw is List) {
      for (final item in houseRulesRaw) {
        final s = item?.toString().trim() ?? '';
        if (s.isNotEmpty) rules.add(s);
      }
    } else if (houseRulesRaw is String && houseRulesRaw.trim().isNotEmpty) {
      for (final line in houseRulesRaw.split('\n')) {
        final s = line.trim();
        if (s.isNotEmpty) rules.add(s);
      }
    }

    final customRaw = policies['customPolicies'];
    final List<Map<String, String>> customPolicies = [];
    if (customRaw is List) {
      for (final item in customRaw) {
        if (item is Map) {
          final t = (item['title'] ?? '').toString().trim();
          final d = (item['description'] ?? item['body'] ?? '').toString().trim();
          if (t.isNotEmpty || d.isNotEmpty) {
            customPolicies.add({'title': t, 'description': d});
          }
        }
      }
    }

    if (checkIn.isEmpty &&
        checkOut.isEmpty &&
        cancellation.isEmpty &&
        idReq.isEmpty &&
        rules.isEmpty &&
        customPolicies.isEmpty) {
      return const SizedBox.shrink();
    }

    final catUpper = '${widget.businessType ?? ''} ${widget.category ?? ''} ${_profileData?['category'] ?? ''}'.toUpperCase();
    final defaultTitle = isHotelOrStay
        ? context.tr('Hotel & Stay Policies')
        : catUpper.contains('CAFE') || catUpper.contains('RESTAURANT') || catUpper.contains('FOOD')
            ? context.tr('Café & Dining Policies')
            : catUpper.contains('SALON') || catUpper.contains('SPA')
                ? context.tr('Salon & Appointment Policies')
                : catUpper.contains('PHARMACY') || catUpper.contains('CLINIC')
                    ? context.tr('Pharmacy & Clinic Policies')
                    : context.tr('Store & House Policies');

    final heading = sectionTitleRaw.isNotEmpty ? sectionTitleRaw : defaultTitle;
    final cancelLabel = cancellationLabelRaw.isNotEmpty ? cancellationLabelRaw : context.tr('Cancellation Policy');
    final secondaryLabel = secondaryLabelRaw.isNotEmpty
        ? secondaryLabelRaw
        : (isHotelOrStay ? context.tr('ID Requirement') : context.tr('Additional Policy'));

    bool hasAbove = false;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(heading, style: HeyLaneType.title2(color: context.heyLane.text)),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: context.heyLane.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (checkIn.isNotEmpty || checkOut.isNotEmpty) ...[
                Builder(builder: (_) {
                  hasAbove = true;
                  return Row(
                    children: [
                      if (checkIn.isNotEmpty)
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(context.tr('Check-in'), style: HeyLaneType.caption(color: context.heyLane.muted)),
                              const SizedBox(height: 2),
                              Text(checkIn, style: HeyLaneType.label(color: context.heyLane.text)),
                            ],
                          ),
                        ),
                      if (checkOut.isNotEmpty)
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(context.tr('Check-out'), style: HeyLaneType.caption(color: context.heyLane.muted)),
                              const SizedBox(height: 2),
                              Text(checkOut, style: HeyLaneType.label(color: context.heyLane.text)),
                            ],
                          ),
                        ),
                    ],
                  );
                }),
              ],
              if (cancellation.isNotEmpty) ...[
                if (hasAbove) const Divider(height: 22),
                Builder(builder: (_) {
                  hasAbove = true;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(cancelLabel, style: HeyLaneType.caption(color: context.heyLane.muted)),
                      const SizedBox(height: 2),
                      Text(cancellation, style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                    ],
                  );
                }),
              ],
              if (idReq.isNotEmpty) ...[
                if (hasAbove) const Divider(height: 22),
                Builder(builder: (_) {
                  hasAbove = true;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(secondaryLabel, style: HeyLaneType.caption(color: context.heyLane.muted)),
                      const SizedBox(height: 2),
                      Text(idReq, style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                    ],
                  );
                }),
              ],
              if (customPolicies.isNotEmpty) ...[
                if (hasAbove) const Divider(height: 22),
                Builder(builder: (_) {
                  hasAbove = true;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: customPolicies.asMap().entries.map((entry) {
                      final p = entry.value;
                      return Padding(
                        padding: EdgeInsets.only(bottom: entry.key == customPolicies.length - 1 ? 0 : 10),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if ((p['title'] ?? '').isNotEmpty)
                              Text(
                                p['title']!,
                                style: HeyLaneType.caption(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w700),
                              ),
                            if ((p['description'] ?? '').isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(p['description']!, style: HeyLaneType.body(color: context.heyLane.secondaryText)),
                            ],
                          ],
                        ),
                      );
                    }).toList(),
                  );
                }),
              ],
              if (rules.isNotEmpty) ...[
                if (hasAbove) const Divider(height: 22),
                Text(isHotelOrStay ? context.tr('House Rules') : context.tr('Guidelines & Rules'), style: HeyLaneType.caption(color: context.heyLane.muted)),
                const SizedBox(height: 6),
                ...rules.map((r) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('• ', style: TextStyle(color: context.heyLane.accent, fontWeight: FontWeight.w700)),
                          Expanded(child: Text(r, style: HeyLaneType.body(color: context.heyLane.secondaryText))),
                        ],
                      ),
                    )),
              ],
            ],
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  void _showHoursAndAddressSheet(BuildContext context, String fallbackHours) {
    final days = const [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    final todayIndex = DateTime.now().weekday - 1;
    final rawWeekly = _profileData?['weeklyHours'] ?? _profileData?['openingHoursByDay'];
    final weeklyMap = rawWeekly is Map ? rawWeekly : const <String, dynamic>{};

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = ctx.heyLane.isDark;
        final glassFill = isDark
            ? const [Color(0xE816201D), Color(0xD9101715)]
            : const [Color(0xEBFFFFFF), Color(0xDCF1F7F4)];
        final cardFill = isDark
            ? Colors.white.withValues(alpha: 0.06)
            : Colors.white.withValues(alpha: 0.68);
        final cardBorder = isDark
            ? Colors.white.withValues(alpha: 0.14)
            : Colors.white.withValues(alpha: 0.92);
        return ClipRRect(
          borderRadius: HeyLaneRadius.sheetTop,
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
            child: Container(
              decoration: BoxDecoration(
                borderRadius: HeyLaneRadius.sheetTop,
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: glassFill,
                ),
                border: Border(
                  top: BorderSide(color: cardBorder, width: 1.2),
                ),
              ),
              child: SafeArea(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: ctx.heyLane.subtle.withValues(alpha: 0.45),
                            borderRadius: BorderRadius.circular(99),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        context.tr('Opening Hours & Address'),
                        style: HeyLaneType.title3(color: ctx.heyLane.text),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: cardFill,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: cardBorder),
                        ),
                        child: Column(
                          children: List.generate(days.length, (idx) {
                            final day = days[idx];
                            final isToday = idx == todayIndex;
                            final rawDayVal = (weeklyMap[day] ??
                                    weeklyMap[day.toLowerCase()] ??
                                    weeklyMap[day.substring(0, 3).toLowerCase()] ??
                                    fallbackHours)
                                .toString();
                            final dayHours = formatBusinessHours(
                              rawDayVal,
                              timeFormat: _effectiveTimeFormat,
                            );
                            return Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 9,
                              ),
                              decoration: BoxDecoration(
                                color: isToday
                                    ? HeyLaneColors.emerald.withValues(
                                        alpha: isDark ? 0.2 : 0.1,
                                      )
                                    : Colors.transparent,
                                borderRadius: BorderRadius.circular(10),
                                border: idx < days.length - 1 && !isToday
                                    ? Border(
                                        bottom: BorderSide(
                                          color: ctx.heyLane.border.withValues(
                                            alpha: 0.45,
                                          ),
                                        ),
                                      )
                                    : null,
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      isToday
                                          ? '$day · ${context.tr('Today')}'
                                          : day,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: HeyLaneType.body(
                                        color: isToday
                                            ? (isDark
                                                  ? HeyLaneAppearance.darkAccent
                                                  : HeyLaneColors.emeraldDark)
                                            : ctx.heyLane.text,
                                      ).copyWith(
                                        fontWeight: isToday
                                            ? FontWeight.w700
                                            : FontWeight.w500,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Text(
                                    dayHours,
                                    textAlign: TextAlign.right,
                                    style: HeyLaneType.caption(
                                      color: isToday
                                          ? (isDark
                                                ? HeyLaneAppearance.darkAccent
                                                : HeyLaneColors.emerald)
                                          : ctx.heyLane.muted,
                                    ).copyWith(
                                      fontSize: 13.5,
                                      fontWeight: isToday
                                          ? FontWeight.w700
                                          : FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: cardFill,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: cardBorder),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Padding(
                              padding: EdgeInsets.only(top: 2),
                              child: Icon(
                                Icons.location_on_outlined,
                                color: HeyLaneColors.emerald,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    widget.placeName,
                                    style: HeyLaneType.body(
                                      color: ctx.heyLane.text,
                                    ).copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    _effectiveAddress,
                                    style: HeyLaneType.caption(
                                      color: ctx.heyLane.muted,
                                    ).copyWith(fontSize: 13.5, height: 1.35),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (_effectivePhone.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          height: 46,
                          child: OutlinedButton.icon(
                            onPressed: () =>
                                launchUrl(Uri(scheme: 'tel', path: _effectivePhone)),
                            icon: const Icon(Icons.call_rounded, size: 18),
                            label: Text('${context.tr('Call')} $_effectivePhone'),
                            style: OutlinedButton.styleFrom(
                              backgroundColor: cardFill,
                              side: BorderSide(color: cardBorder),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  // GETTING THERE
  Widget _buildGettingThereSection(BuildContext context) {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    final hasCoords = lat != null && lng != null;
    final mapsConfigured =
        (ref.watch(googleMapsConfiguredProvider).value ?? false) || kGoogleMapsKey.isNotEmpty;
    final isDark = context.heyLane.isDark;
    final rawHours = (_profileData?['openingHours']?.toString().trim().isNotEmpty == true)
        ? _profileData!['openingHours'].toString().trim()
        : ((widget.openingHours != null && widget.openingHours!.trim().isNotEmpty)
            ? widget.openingHours!
            : '7:00 AM – 11:00 PM');
    final effectiveHours = formatBusinessHours(rawHours, timeFormat: _effectiveTimeFormat);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(context.tr('Getting there'), style: HeyLaneType.title2(color: context.heyLane.text)),
        const SizedBox(height: 14),

        // Interactive Google Map + Full Map button
        Container(
          height: 220,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: context.heyLane.border),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Stack(
              children: [
                if (hasCoords && mapsConfigured)
                  Positioned.fill(
                    child: GoogleMap(
                      key: ValueKey('place-mini-map-$lat-$lng-${isDark ? 'dark' : 'day'}'),
                      initialCameraPosition: CameraPosition(
                        target: LatLng(lat, lng),
                        zoom: 15.2,
                      ),
                      style: isDark ? heylaneGoogleMapNightStyle : heylaneGoogleMapDayStyle,
                      mapType: MapType.normal,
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
                      onTap: (_) => Navigator.of(context, rootNavigator: true).push(
                        MaterialPageRoute(
                          builder: (_) => _FullPlaceMapScreen(
                            placeName: widget.placeName,
                            address: _effectiveAddress,
                            target: LatLng(lat, lng),
                            onDirections: _openDirections,
                          ),
                        ),
                      ),
                      markers: {
                        Marker(
                          markerId: const MarkerId('place'),
                          position: LatLng(lat, lng),
                          infoWindow: InfoWindow(
                            title: widget.placeName,
                            snippet: _effectiveAddress,
                          ),
                          icon: BitmapDescriptor.defaultMarkerWithHue(
                            BitmapDescriptor.hueGreen,
                          ),
                        ),
                      },
                    ),
                  )
                else if (hasCoords)
                  Positioned.fill(
                    child: HeyLaneStreetTileMap(
                      center: LatLng(lat, lng),
                      zoom: 15.2,
                      isDark: isDark,
                      onMapTap: () => Navigator.of(context, rootNavigator: true).push(
                        MaterialPageRoute(
                          builder: (_) => _FullPlaceMapScreen(
                            placeName: widget.placeName,
                            address: _effectiveAddress,
                            target: LatLng(lat, lng),
                            onDirections: _openDirections,
                          ),
                        ),
                      ),
                    ),
                  )
                else ...[
                  Positioned.fill(
                    child: GestureDetector(
                      onTap: _openDirections,
                      child: Container(color: const Color(0xFFEAECE6)),
                    ),
                  ),
                  CustomPaint(
                    size: const Size(double.infinity, 220),
                    painter: _RoutePreviewPainter(),
                  ),
                ],

                // Top-left Full Map button
                if (hasCoords)
                  Positioned(
                    left: 12,
                    top: 12,
                    child: GestureDetector(
                      onTap: () => Navigator.of(context, rootNavigator: true).push(
                        MaterialPageRoute(
                          builder: (_) => _FullPlaceMapScreen(
                            placeName: widget.placeName,
                            address: _effectiveAddress,
                            target: LatLng(lat, lng),
                            onDirections: _openDirections,
                          ),
                        ),
                      ),
                      child: Container(
                        height: 34,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface.withValues(alpha: 0.94),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.fullscreen_rounded, size: 17, color: HeyLaneColors.emerald),
                            const SizedBox(width: 4),
                            Text(
                              context.tr('Full Map'),
                              style: HeyLaneType.caption(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w700),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                // Exact distance / directions pill
                Positioned(
                  left: 12,
                  bottom: 12,
                  child: GestureDetector(
                    onTap: _openDirections,
                    child: Container(
                      height: 34,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: context.heyLane.surface.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: context.heyLane.border),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.directions_rounded, size: 15, color: HeyLaneColors.emerald),
                          const SizedBox(width: 5),
                          Text(
                            _distanceLabel ?? context.tr('Open in Maps'),
                            style: HeyLaneType.caption(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),

        const SizedBox(height: 16),

        // Hours & Address Table
        _buildInfoRow(
          icon: HeyLaneIconName.uiClock,
          title: context.tr('Today'),
          value: '$effectiveHours ›',
          valueColor: HeyLaneColors.emerald,
          onTap: () => _showHoursAndAddressSheet(context, effectiveHours),
        ),
        _buildInfoRow(
          icon: HeyLaneIconName.uiPlace,
          title: _effectiveAddress,
          trailingWidget: GestureDetector(
            onTap: () {
              final copyText = _effectiveAddress != 'Address not provided'
                  ? _effectiveAddress
                  : widget.placeName;
              Clipboard.setData(ClipboardData(text: copyText));
              ScaffoldMessenger.of(context).showSnackBar(
                 SnackBar(content: Text(context.tr('Address copied to clipboard'))),
              );
            },
            child: Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: context.heyLane.background,
                borderRadius: BorderRadius.circular(8),
              ),
              child: HeyLaneIcon(HeyLaneIconName.uiDocument, size: 16, color: context.heyLane.muted),
            ),
          ),
        ),
        if (_effectivePhone.isNotEmpty)
          _buildInfoRow(
            icon: HeyLaneIconName.uiPhone,
            title: _effectivePhone,
            trailingWidget: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
              decoration: BoxDecoration(
                color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: HeyLaneColors.emerald.withValues(alpha: 0.3)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.call_rounded, size: 15, color: HeyLaneColors.emeraldDark),
                  const SizedBox(width: 5),
                  Text(
                    context.tr('Call'),
                    style: HeyLaneType.caption(color: HeyLaneColors.emeraldDark)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
            onTap: () => launchUrl(Uri(scheme: 'tel', path: _effectivePhone)),
          ),
        _buildInfoRow(
          icon: HeyLaneIconName.tabChat,
          title: context.tr('Replies in HeyLane Chat'),
          value: context.tr('Message'),
          valueColor: HeyLaneColors.emerald,
          onTap: _openDirectChat,
        ),
      ],
    );
  }

  Widget _buildInfoRow({
    required HeyLaneIconName icon,
    required String title,
    String? value,
    Color? valueColor,
    Widget? trailingWidget,
    VoidCallback? onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 52),
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: context.heyLane.border)),
        ),
        child: Row(
          children: [
            HeyLaneIcon(icon, size: 20, color: context.heyLane.muted),
            const SizedBox(width: 12),
            Expanded(
              child: Text(title, style: HeyLaneType.body(color: context.heyLane.text)),
            ),
            if (value != null) ...[
                const SizedBox(width: 12),
                Flexible(
                  flex: 2,
                  child: Text(
                    value,
                    style: HeyLaneType.label(color: valueColor ?? context.heyLane.text),
                  ),
                ),
              ],
            if (trailingWidget != null) trailingWidget,
          ],
        ),
      ),
    );
  }

  // FLOATING ACTION DOCK
  Widget _buildActionDock(BuildContext context) {
    return Container(
      height: 64,
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: context.heyLane.surface.withValues(alpha: 0.78),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: context.heyLane.border),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.night.withValues(alpha: 0.20),
            blurRadius: 34,
            offset: const Offset(0, 14),
          ),
        ],
      ),
      child: Row(
        children: [
          if (isHotelOrStay) ...[
            // Primary "Select Room" CTA for hotels
            Expanded(
              child: GestureDetector(
                onTap: _openSelectRooms,
                child: Container(
                  height: 52,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.emerald,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.bed_rounded, size: 20, color: HeyLaneColors.white),
                      const SizedBox(width: 8),
                      Text(
                        context.tr('Select Room'),
                        style: HeyLaneType.label(color: HeyLaneColors.white).copyWith(fontSize: 15.5),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            // Chat circle button
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: _openDirectChat,
              child: Container(
                width: 52,
                height: 52,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.night,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(HeyLaneIconName.tabChat, size: 20, color: HeyLaneColors.white),
                ),
              ),
            ),
            const SizedBox(width: 6),
          ] else if (isSalon) ...[
            // Primary "Explore Services" CTA for salons (opens separate SalonServicesScreen)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  final bizId = widget.businessId ?? widget.branchId ?? '';
                  Navigator.of(context, rootNavigator: true).push(
                    MaterialPageRoute(
                      builder: (_) => SalonServicesScreen(
                        businessId: bizId,
                        branchId: widget.branchId,
                        businessName: widget.placeName,
                        initialServices: _salonServices,
                      ),
                    ),
                  );
                },
                child: Container(
                  height: 52,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.emerald,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.spa_rounded, size: 20, color: HeyLaneColors.white),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          context.tr('Explore Services'),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: HeyLaneType.label(color: HeyLaneColors.white).copyWith(fontSize: 15.5),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            // Compact Chat circle button
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: _openDirectChat,
              child: Container(
                width: 52,
                height: 52,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.night,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(HeyLaneIconName.tabChat, size: 20, color: HeyLaneColors.white),
                ),
              ),
            ),
            const SizedBox(width: 6),
          ] else ...[
            // "Message <place>" emerald primary button
            Expanded(
              child: GestureDetector(
                onTap: _openDirectChat,
                child: Container(
                  height: 52,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.emerald,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.tabChat, size: 20, color: HeyLaneColors.white),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          context.tr("Message {0}", {'0': widget.placeName}),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: HeyLaneType.label(color: HeyLaneColors.white).copyWith(fontSize: 15.5),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
          ],

          // Directions: 52px night circle button
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _openDirections,
            child: Container(
              width: 52,
              height: 52,
              decoration: const BoxDecoration(
                color: HeyLaneColors.night,
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: HeyLaneIcon(HeyLaneIconName.uiDirections, size: 22, color: HeyLaneColors.gold),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class PlaceMediaGalleryScreen extends StatefulWidget {
  final String placeName;
  final List<Map<String, dynamic>> media;
  final int initialIndex;

  const PlaceMediaGalleryScreen({
    super.key,
    required this.placeName,
    required this.media,
    this.initialIndex = 0,
  });

  @override
  State<PlaceMediaGalleryScreen> createState() => _PlaceMediaGalleryScreenState();
}

class _PlaceMediaGalleryScreenState extends State<PlaceMediaGalleryScreen> {
  late int _selectedIndex;
  late final PageController _pageController;

  @override
  void initState() {
    super.initState();
    _selectedIndex = widget.initialIndex.clamp(0, widget.media.isEmpty ? 0 : widget.media.length - 1);
    _pageController = PageController(initialPage: _selectedIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _openVideoUrl(String url) async {
    final uri = Uri.tryParse(url);
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.night,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.night,
        foregroundColor: HeyLaneColors.white,
        elevation: 0,
        title: Text(
          '${widget.placeName} (${widget.media.isEmpty ? 0 : _selectedIndex + 1}/${widget.media.length})',
          style: HeyLaneType.label(color: HeyLaneColors.white),
        ),
      ),
      body: widget.media.isEmpty
          ? Center(
              child: Text(
                context.tr('No photos or videos available.'),
                style: HeyLaneType.body(color: Colors.white70),
              ),
            )
          : Column(
              children: [
                Expanded(
                  child: PageView.builder(
                    controller: _pageController,
                    itemCount: widget.media.length,
                    onPageChanged: (i) => setState(() => _selectedIndex = i),
                    itemBuilder: (context, index) {
                      final item = widget.media[index];
                      final url = item['url']?.toString() ?? '';
                      final isVideo = (item['type']?.toString().toUpperCase() ?? 'IMAGE') == 'VIDEO';
                      final caption = item['caption']?.toString() ?? '';

                      return Stack(
                        alignment: Alignment.center,
                        children: [
                          InteractiveViewer(
                            minScale: 0.8,
                            maxScale: 3.5,
                            child: Center(
                              child: HeyLaneNetworkImage(
                                url: url,
                                fit: BoxFit.contain,
                                fallbackIcon: HeyLaneIconName.tabLaneMaps,
                              ),
                            ),
                          ),
                          if (isVideo)
                            GestureDetector(
                              onTap: () => _openVideoUrl(url),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                                decoration: BoxDecoration(
                                  color: HeyLaneColors.emerald,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child:  Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.play_arrow_rounded, color: Colors.white, size: 24),
                                    SizedBox(width: 6),
                                    Text(context.tr('Play Video'), style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                                  ],
                                ),
                              ),
                            ),
                          if (caption.isNotEmpty)
                            Positioned(
                              bottom: 16,
                              left: 16,
                              right: 16,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                decoration: BoxDecoration(
                                  color: Colors.black.withValues(alpha: 0.65),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  caption,
                                  textAlign: TextAlign.center,
                                  style: HeyLaneType.caption(color: Colors.white),
                                ),
                              ),
                            ),
                        ],
                      );
                    },
                  ),
                ),
                if (widget.media.length > 1)
                  SizedBox(
                    height: 82,
                    child: ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      scrollDirection: Axis.horizontal,
                      itemCount: widget.media.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final item = widget.media[index];
                        final url = item['url']?.toString() ?? '';
                        final isSelected = index == _selectedIndex;
                        return GestureDetector(
                          onTap: () {
                            _pageController.animateToPage(
                              index,
                              duration: const Duration(milliseconds: 240),
                              curve: Curves.easeOut,
                            );
                          },
                          child: Container(
                            width: 62,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: isSelected ? HeyLaneColors.emerald : Colors.white24,
                                width: isSelected ? 2.5 : 1,
                              ),
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: HeyLaneNetworkImage(
                                url: url,
                                fit: BoxFit.cover,
                                fallbackIcon: HeyLaneIconName.tabLaneMaps,
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
    );
  }
}

class HotelRoomsSelectionScreen extends StatelessWidget {
  final String businessId;
  final String? branchId;
  final String propertyName;
  final String? address;
  final String? phone;
  final bool saved;
  final bool preferHourly;
  final String? stayModeFilter;
  final int? selectedPackHours;
  final VoidCallback? onEnquire;
  final Future<void> Function()? onShare;
  final Future<bool> Function()? onToggleSaved;
  final Map<String, dynamic> profilePolicies;
  final Map<String, dynamic> propertyVibe;

  const HotelRoomsSelectionScreen({
    super.key,
    required this.businessId,
    this.branchId,
    required this.propertyName,
    this.address,
    this.phone,
    this.saved = false,
    this.preferHourly = false,
    this.stayModeFilter,
    this.selectedPackHours,
    this.onEnquire,
    this.onShare,
    this.onToggleSaved,
    this.profilePolicies = const {},
    this.propertyVibe = const {},
  });

  @override
  Widget build(BuildContext context) {
    return HotelBookingSuite(
      businessId: businessId,
      branchId: branchId,
      propertyName: propertyName,
      address: address,
      phone: phone,
      saved: saved,
      preferHourly: preferHourly,
      stayModeFilter: stayModeFilter,
      selectedPackHours: selectedPackHours,
      onEnquire: onEnquire,
      reserveTabBarSpace: Navigator.of(context) != Navigator.of(context, rootNavigator: true),
      onShare: onShare,
      onToggleSaved: onToggleSaved,
      profilePolicies: profilePolicies,
      propertyVibe: propertyVibe,
    );
  }
}

// Custom Painter for dashed separator line
class _DashedLinePainter extends CustomPainter {
  final Color color;

  _DashedLinePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    const dashHeight = 5.0;
    const dashSpace = 4.0;
    double startY = 14.0;
    final endY = size.height - 14.0;

    while (startY < endY) {
      canvas.drawLine(Offset(0, startY), Offset(0, startY + dashHeight), paint);
      startY += dashHeight + dashSpace;
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// Custom Painter for miniature route line preview
class _RoutePreviewPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final whitePaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 7
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final emeraldPaint = Paint()
      ..color = HeyLaneColors.emerald
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final path = Path()
      ..moveTo(size.width * 0.30, size.height * 0.78)
      ..lineTo(size.width * 0.30, size.height * 0.58)
      ..lineTo(size.width * 0.58, size.height * 0.55)
      ..lineTo(size.width * 0.58, size.height * 0.38);

    canvas.drawPath(path, whitePaint);
    canvas.drawPath(path, emeraldPaint);

    // Origin puck
    final puckPaint = Paint()..color = HeyLaneColors.night;
    final puckBorder = Paint()
      ..color = HeyLaneColors.gold
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;

    final puckCenter = Offset(size.width * 0.30, size.height * 0.78);
    canvas.drawCircle(puckCenter, 8, puckPaint);
    canvas.drawCircle(puckCenter, 8, puckBorder);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _FullPlaceMapScreen extends ConsumerWidget {
  final String placeName;
  final String address;
  final LatLng target;
  final VoidCallback onDirections;

  const _FullPlaceMapScreen({
    required this.placeName,
    required this.address,
    required this.target,
    required this.onDirections,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mapsConfigured =
        (ref.watch(googleMapsConfiguredProvider).value ?? false) || kGoogleMapsKey.isNotEmpty;
    final isDark = context.heyLane.isDark;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: context.heyLane.surface,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(placeName, style: HeyLaneType.title3(color: context.heyLane.text)),
            if (address.isNotEmpty)
              Text(
                address,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: HeyLaneType.caption(color: context.heyLane.muted),
              ),
          ],
        ),
        actions: [
          TextButton.icon(
            onPressed: onDirections,
            icon: const Icon(Icons.directions_rounded, color: HeyLaneColors.emerald),
            label: Text(
              context.tr('Directions'),
              style: HeyLaneType.label(color: HeyLaneColors.emerald),
            ),
          ),
        ],
      ),
      body: mapsConfigured
          ? GoogleMap(
              initialCameraPosition: CameraPosition(target: target, zoom: 16),
              style: isDark ? heylaneGoogleMapNightStyle : heylaneGoogleMapDayStyle,
              myLocationEnabled: true,
              myLocationButtonEnabled: true,
              zoomControlsEnabled: true,
              mapToolbarEnabled: true,
              markers: {
                Marker(
                  markerId: const MarkerId('place_full'),
                  position: target,
                  infoWindow: InfoWindow(title: placeName, snippet: address),
                  icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueGreen),
                ),
              },
            )
          : HeyLaneStreetTileMap(
              center: target,
              zoom: 16,
              isDark: isDark,
              interactive: true,
              showZoomControls: true,
              pins: [
                StreetTilePin(
                  id: 'place_full',
                  position: target,
                  selected: true,
                  color: HeyLaneColors.emerald,
                  onTap: onDirections,
                ),
              ],
            ),
    );
  }
}
