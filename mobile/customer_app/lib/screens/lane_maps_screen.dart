import 'dart:math' as math;

import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:async';
import 'dart:ui' as ui;
import 'dart:ui' show ImageFilter;
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:geolocator/geolocator.dart';
import 'package:share_plus/share_plus.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/screens/auth/contacts_permission_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/core/maps/google_maps_availability.dart';
import 'package:scanloyal_customer/screens/search/search_screen.dart';
import 'package:scanloyal_customer/screens/place/place_page_placeholder.dart';
import 'package:scanloyal_customer/core/storage/saved_places_store.dart';
import 'package:scanloyal_customer/widgets/heylane_street_tile_map.dart';

export 'package:scanloyal_customer/core/maps/google_maps_availability.dart'
    show googleMapsConfiguredProvider;

/// Place data model for Lane Maps
class MapPlaceItem {
  final String id;
  final String businessId;
  final String branchId;
  final String? businessType;
  final String? phone;
  final String name;
  final String category;
  final String categoryKey;
  final LatLng point;
  final String distance;
  final bool? isOpen;
  final String social;
  final String imageUrl;
  final String? secondaryImageUrl;
  final List<String> coverPhotos;
  final String? description;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? openingHoursTimeFormat;
  final String? address;
  final String walkTime;
  final String friendQuote;

  const MapPlaceItem({
    required this.id,
    this.businessId = '',
    this.branchId = '',
    this.businessType,
    this.phone,
    required this.name,
    required this.category,
    required this.categoryKey,
    required this.point,
    required this.distance,
    required this.isOpen,
    required this.social,
    required this.imageUrl,
    this.secondaryImageUrl,
    this.coverPhotos = const [],
    this.description,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.openingHoursTimeFormat,
    this.address,
    required this.walkTime,
    required this.friendQuote,
  });
}

/// LaneMapsScreen - The primary map exploration interface.
/// Features:
/// 1. Google basemap with day and night styles.
/// 2. Custom native markers (Puck with heading cone, Category badge pins, Selected pill, Clusters).
/// 3. Top glass search bar + profile avatar + horizontal scrollable filter chips.
/// 4. Map controls (Layers, Locate).
/// 5. Horizontal snapping photo card carousel (304x118) synced bidirectionally with map pins.
/// 6. Selected place mid-sheet with route polyline, action buttons (Message, Go, Save) and friend recommendation.
/// 7. Google Maps attribution positioned above cards.
class LaneMapsScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;
  final String? initialCategoryFilter;

  const LaneMapsScreen({
    super.key,
    this.scrollController,
    this.initialCategoryFilter,
  });

  @override
  ConsumerState<LaneMapsScreen> createState() => LaneMapsScreenState();
}

class LaneMapsScreenState extends ConsumerState<LaneMapsScreen>
    with TickerProviderStateMixin, WidgetsBindingObserver {
  LatLng? _pendingMapCenter;
  double? _pendingMapZoom;
  GoogleMapController? _mapController;
  late final PageController _cardPageController;
  late final DraggableScrollableController _previewSheetController;
  bool _openingProfile = false;
  StreamSubscription<Position>? _positionSub;
  int _previewPhotoIndex = 0;
  late final PageController _previewPhotoController = PageController();
  Timer? _previewAutoTimer;

  // A broad browsing view is not presented as the user's position.
  LatLng _userLocation = const LatLng(20.5937, 78.9629);
  LatLng _initialCenter = const LatLng(20.5937, 78.9629);
  double _initialZoom = 4.5;
  bool _hasUserLocation = false;
  int _placesRevision = 0;

  double _currentZoom = 4.5;
  static const _openNow = 'Open now';
  static const _near1 = 'Within 1 km';
  static const _near3 = 'Within 3 km';
  static const _near5 = 'Within 5 km';
  static const _nearest = 'Nearest first';

  double? _placeKm(MapPlaceItem p) {
    final m = RegExp(
      r'([0-9]+(?:\.[0-9]+)?)\s*(km|m)\b',
    ).firstMatch(p.distance);
    if (m == null) return null;
    final v = double.tryParse(m.group(1)!);
    if (v == null) return null;
    return m.group(2) == 'km' ? v : v / 1000.0;
  }

  List<MapPlaceItem> _withinKm(double km) =>
      _places.where((p) => (_placeKm(p) ?? double.infinity) <= km).toList();
  static const _circlePicks = "Circle's picks";
  static const _myPasses = 'My passes';
  String? _selectedChip;
  Timer? _hoursRefresh;
  bool _placesLoading = true;
  bool _placesFailed = false;
  MapPlaceItem? _selectedPlace;
  MapType _mapType = MapType.satellite;
  bool? _nightMapOverride;
  Brightness? _lastAppBrightness;
  final ValueNotifier<double> _exploreSheetFraction = ValueNotifier<double>(
    0.30,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final brightness = Theme.of(context).brightness;
    if (_lastAppBrightness != brightness) {
      _lastAppBrightness = brightness;
      _nightMapOverride = null;
    }
  }

  int _activeCardIndex = 0;
  final Map<String, BitmapDescriptor> _categoryMarkerCache = {};

  @override
  void initState() {
    super.initState();
    _preloadCategoryMarkerIcons();
    WidgetsBinding.instance.addObserver(this);
    _cardPageController = PageController(viewportFraction: 0.82);
    _previewSheetController = DraggableScrollableController();
    final saved = ref.read(userLocationProvider).location;
    if (saved != null) {
      _hasUserLocation = true;
      _userLocation = LatLng(saved.latitude, saved.longitude);
      _initialCenter = _userLocation;
      _initialZoom = _currentZoom = 15;
    }
    ref.listenManual(userLocationProvider, (previous, next) {
      if (previous?.location == next.location) return;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _syncUserLocation(next);
      });
    });
    if (widget.initialCategoryFilter != null &&
        widget.initialCategoryFilter!.isNotEmpty) {
      _selectedChip = widget.initialCategoryFilter!;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _loadNearbyPlaces();
      _initSavedPlacesAndLiveLocation();
    });
    _hoursRefresh = Timer.periodic(const Duration(minutes: 1), (_) {
      if (_selectedChip == _openNow &&
          WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed &&
          TickerMode.valuesOf(context).enabled &&
          ModalRoute.of(context)?.isCurrent != false) {
        _loadNearbyPlaces();
      }
    });
  }

  Future<void> _initSavedPlacesAndLiveLocation() async {
    final saved = await SavedPlacesStore.loadAll();
    if (mounted) {
      setState(() {
        _savedPlaceIds
          ..clear()
          ..addAll(saved.where((e) => e.saved).map((e) => e.id));
        _favoritePlaceIds
          ..clear()
          ..addAll(saved.where((e) => e.favorite).map((e) => e.id));
      });
    }
    try {
      final perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.always ||
          perm == LocationPermission.whileInUse) {
        _positionSub?.cancel();
        _positionSub =
            Geolocator.getPositionStream(
              locationSettings: const LocationSettings(
                accuracy: LocationAccuracy.high,
                distanceFilter: 15,
              ),
            ).listen((pos) {
              if (!mounted ||
                  ref.read(userLocationProvider).location?.isManual == true) {
                return;
              }
              _applyLivePosition(pos.latitude, pos.longitude);
            }, onError: (Object _) {});
      }
    } catch (_) {}
  }

  void _moveMap(LatLng center, double zoom) {
    if (_mapController != null) {
      _mapController!.animateCamera(CameraUpdate.newLatLngZoom(center, zoom));
    } else {
      _pendingMapCenter = center;
      _pendingMapZoom = zoom;
    }
  }

  void _applyPendingCamera() {
    final center = _pendingMapCenter;
    final zoom = _pendingMapZoom;
    if (center == null || zoom == null) return;
    _pendingMapCenter = null;
    _pendingMapZoom = null;
    _moveMap(center, zoom);
  }

  void _applyLivePosition(double lat, double lng) {
    final updatedCenter = LatLng(lat, lng);
    setState(() {
      _hasUserLocation = true;
      _userLocation = updatedCenter;
      _places = _places.map((p) {
        final km =
            Geolocator.distanceBetween(
              lat,
              lng,
              p.point.latitude,
              p.point.longitude,
            ) /
            1000.0;
        final label = km < 1
            ? context.tr("{0} m", {'0': (km * 1000).round()})
            : context.tr("{0} km", {'0': km.toStringAsFixed(1)});
        return MapPlaceItem(
          id: p.id,
          businessId: p.businessId,
          branchId: p.branchId,
          businessType: p.businessType,
          phone: p.phone,
          name: p.name,
          category: p.category,
          categoryKey: p.categoryKey,
          point: p.point,
          distance: label,
          isOpen: p.isOpen,
          social: p.social,
          imageUrl: p.imageUrl,
          secondaryImageUrl: p.secondaryImageUrl,
          coverPhotos: p.coverPhotos,
          description: p.description,
          offerPrice: p.offerPrice,
          offerText: p.offerText,
          openingHours: p.openingHours,
          openingHoursTimeFormat: p.openingHoursTimeFormat,
          address: p.address,
          walkTime: label,
          friendQuote: p.friendQuote,
        );
      }).toList();
      if (_selectedPlace != null) {
        final refreshed = _places
            .where((p) => p.id == _selectedPlace!.id)
            .firstOrNull;
        if (refreshed != null) _selectedPlace = refreshed;
      }
    });
  }

  SavedPlaceRecord _toSavedRecord(MapPlaceItem place) => SavedPlaceRecord(
    id: place.id,
    businessId: place.businessId,
    branchId: place.branchId,
    name: place.name,
    category: place.category,
    address: place.address,
    imageUrl: place.imageUrl,
    phone: place.phone,
    updatedAt: DateTime.now(),
  );

  Future<void> _toggleSavePlace(MapPlaceItem place) async {
    final next = await SavedPlacesStore.toggleSaved(_toSavedRecord(place));
    if (!mounted) return;
    setState(() {
      if (next) {
        _savedPlaceIds.add(place.id);
      } else {
        _savedPlaceIds.remove(place.id);
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          next
              ? context.tr("Saved {0} to your profile", {'0': place.name})
              : context.tr('Removed from saved places'),
        ),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  // ignore: unused_element
  Future<void> _toggleFavoritePlace(MapPlaceItem place) async {
    final next = await SavedPlacesStore.toggleFavorite(_toSavedRecord(place));
    if (!mounted) return;
    setState(() {
      if (next) {
        _favoritePlaceIds.add(place.id);
      } else {
        _favoritePlaceIds.remove(place.id);
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          next
              ? context.tr("Added {0} to favorites", {'0': place.name})
              : context.tr('Removed from favorites'),
        ),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  void _syncUserLocation(UserLocationState next) {
    final location = next.location;
    setState(() {
      _hasUserLocation = location != null;
      if (location != null) {
        _userLocation = LatLng(location.latitude, location.longitude);
        if (_selectedPlace == null) {
          _currentZoom = 15;
        }
      }
    });
    if (location != null && _selectedPlace == null) {
      _moveMap(_userLocation, _currentZoom);
    }
    _loadNearbyPlaces();
  }

  /// Loads real merchant branches from the backend (`/customer/nearby-branches`)
  /// around the current map centre and maps them into [MapPlaceItem] markers.
  Future<void> _loadNearbyPlaces() async {
    final revision = ++_placesRevision;
    if (_places.isEmpty && !_placesLoading) {
      setState(() {
        _placesLoading = true;
        _placesFailed = false;
      });
    }
    try {
      final snapshot = await ref
          .read(nearbyRepositoryProvider)
          .load(
            latitude: _hasUserLocation ? _userLocation.latitude : null,
            longitude: _hasUserLocation ? _userLocation.longitude : null,
          );
      if (!mounted || revision != _placesRevision) return;
      final mapped = snapshot.branches
          .where(
            (branch) =>
                branch.latitude.abs() <= 90 &&
                branch.longitude.abs() <= 180 &&
                (branch.latitude != 0 || branch.longitude != 0),
          )
          .map(
            (branch) =>
                _toMapPlaceItem(branch, hoursAreLive: !snapshot.fromCache),
          )
          .toList();
      setState(() {
        _places = mapped;
        _placesLoading = false;
        _placesFailed = snapshot.fromCache;
        if (_selectedPlace != null) {
          final refreshed = mapped
              .where((p) => p.id == _selectedPlace!.id)
              .firstOrNull;
          if (refreshed != null) _selectedPlace = refreshed;
        }
      });
    } catch (_) {
      if (!mounted || revision != _placesRevision) return;
      setState(() {
        _placesLoading = false;
        _placesFailed = true;
      });
    }
  }

  static String _categoryKeyFor(String? category) {
    final dirCat = directoryCategoryFor(category);
    if (dirCat != null) {
      return switch (dirCat) {
        'cafe' => 'cafe',
        'restaurant' => 'restaurant',
        'stay' => 'hotel',
        'salon' => 'salon',
        'grocery' => 'kirana',
        _ => 'food',
      };
    }
    final c = (category ?? '').toLowerCase();
    if (c.contains('cafe') || c.contains('café')) return 'cafe';
    if (c.contains('salon') || c.contains('groom')) return 'salon';
    if (c.contains('kirana') || c.contains('grocery') || c.contains('super')) {
      return 'kirana';
    }
    if (c.contains('hotel') || c.contains('stay')) return 'hotel';
    return 'food';
  }

  static String _fallbackImageFor(String categoryKey) => '';

  MapPlaceItem _toMapPlaceItem(NearbyBranch b, {required bool hoursAreLive}) {
    final computedKm = _hasUserLocation
        ? (Geolocator.distanceBetween(
                _userLocation.latitude,
                _userLocation.longitude,
                b.latitude,
                b.longitude,
              ) /
              1000.0)
        : b.distanceKm;
    final distance = computedKm == null
        ? context.tr('Distance unavailable')
        : computedKm < 1
        ? context.tr("{0} m", {'0': (computedKm * 1000).round()})
        : context.tr("{0} km", {'0': computedKm.toStringAsFixed(1)});
    final catKey = _categoryKeyFor(b.category);
    final fallbackImg = _fallbackImageFor(catKey);

    final String img = (b.logoUrl != null && b.logoUrl!.isNotEmpty)
        ? b.logoUrl!
        : ((b.coverUrl != null && b.coverUrl!.isNotEmpty)
              ? b.coverUrl!
              : (b.coverPhotos.isNotEmpty ? b.coverPhotos.first : fallbackImg));

    return MapPlaceItem(
      id: b.id,
      businessId: b.businessId,
      branchId: b.id,
      businessType: b.category,
      phone: b.phone,
      name: b.businessName.isNotEmpty ? b.businessName : b.branchName,
      category: b.category ?? context.tr('Place'),
      categoryKey: catKey,
      point: LatLng(b.latitude, b.longitude),
      distance: distance,
      isOpen: hoursAreLive ? b.isOpen : null,
      social: b.address,
      imageUrl: img,
      secondaryImageUrl: b.coverPhotos.length > 1 ? b.coverPhotos[1] : '',
      coverPhotos: b.coverPhotos.isNotEmpty
          ? b.coverPhotos
          : (img.isNotEmpty ? [img] : const []),
      description: b.description ?? b.tagline,
      offerPrice: b.offerPrice,
      offerText: b.offerText,
      openingHours: b.openingHours,
      openingHoursTimeFormat: b.openingHoursTimeFormat,
      address: b.address,
      walkTime: distance,
      friendQuote: b.featuredQuote ?? '',
    );
  }

  /// Public method to update the filter chip dynamically
  void setFilterCategory(String category) => _selectFilter(category);

  void _selectFilter(String? category) {
    if (!mounted || _selectedChip == category) return;
    setState(() {
      _selectedChip = category;
      _selectedPlace = null;
      _activeCardIndex = 0;
    });
    if (category == _openNow) _loadNearbyPlaces();
  }

  bool _matchesCategory(MapPlaceItem place, String filter) {
    final category = place.category.toLowerCase();
    return switch (filter.toLowerCase()) {
      'cafés' || 'cafes' => place.categoryKey == 'cafe',
      'salons' => place.categoryKey == 'salon',
      'restaurants' => place.categoryKey == 'restaurant' ||
          place.categoryKey == 'food' ||
          RegExp(
            r'restro|restaurant|food|dining|kitchen|bistro|eatery',
          ).hasMatch(category),
      'stays' || 'hotels' => place.categoryKey == 'hotel',
      'grocery' => place.categoryKey == 'kirana',
      'pharmacies' => RegExp(
        r'pharmacy|chemist|drug|medical',
      ).hasMatch(category),
      'clinics' => RegExp(
        r'clinic|hospital|doctor|health|dental',
      ).hasMatch(category),
      final filter => category.contains(filter),
    };
  }

  String _statusLabel(bool? isOpen) => context.tr(switch (isOpen) {
    true => 'Open',
    false => 'Closed',
    null => 'Hours unavailable',
  });

  Color _statusColor(bool? isOpen) => switch (isOpen) {
    true => HeyLaneColors.openGreen,
    false => HeyLaneColors.sos,
    null => context.heyLane.muted,
  };

  String _passLabel(LoyaltyWallet wallet) =>
      wallet.loyaltyType.toUpperCase() == 'STAMP'
      ? context.tr('{0} stamps', {'0': wallet.stamps})
      : context.tr('{0} pts', {'0': wallet.points});

  // Filter chips
  final List<Map<String, dynamic>> _filterChips = [
    {'label': _openNow, 'icon': HeyLaneIconName.uiClock},
    {'label': _near1, 'icon': HeyLaneIconName.catRide},
    {'label': _near3, 'icon': HeyLaneIconName.catRide},
    {'label': _near5, 'icon': HeyLaneIconName.catRide},
    {'label': _nearest, 'icon': HeyLaneIconName.catRide},
    {'label': _circlePicks, 'icon': HeyLaneIconName.uiShare},
    {'label': _myPasses, 'icon': HeyLaneIconName.tabPasses},
    {'label': 'Cafés', 'icon': HeyLaneIconName.catCafe},
    {'label': 'Salons', 'icon': HeyLaneIconName.catSalon},
    {'label': 'Restaurants', 'icon': HeyLaneIconName.catRestaurant},
  ];

  // Places list — populated dynamically from the backend
  List<MapPlaceItem> _places = [];
  final Set<String> _savedPlaceIds = {};
  final Set<String> _favoritePlaceIds = {};

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        !ref.read(userLocationProvider).loading) {
      ref.read(userLocationProvider.notifier).locate(requestPermission: false);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _placesRevision++;
    _hoursRefresh?.cancel();
    _positionSub?.cancel();
    _cardPageController.dispose();
    _previewSheetController.dispose();
    _previewPhotoController.dispose();
    _previewAutoTimer?.cancel();
    _exploreSheetFraction.dispose();
    super.dispose();
  }

  void _showMapTypeSheet(BuildContext context) {
    final isNight =
        _nightMapOverride ?? (Theme.of(context).brightness == Brightness.dark);
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      barrierColor: Colors.black.withValues(alpha: 0.14),
      sheetAnimationStyle: const AnimationStyle(
        duration: Duration(milliseconds: 380),
        reverseDuration: Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
        reverseCurve: Curves.easeInCubic,
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) {
          final isDark = modalCtx.heyLane.isDark;
          final glassColors = isDark
              ? const [Color(0x3D182420), Color(0x260F1614)]
              : const [Color(0x40FFFFFF), Color(0x24FFFFFF)];
          final innerGlassFill = isDark
              ? Colors.white.withValues(alpha: 0.10)
              : Colors.white.withValues(alpha: 0.28);
          final glassBorder = isDark
              ? Colors.white.withValues(alpha: 0.32)
              : Colors.white.withValues(alpha: 0.72);
          return ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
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
                    top: BorderSide(color: glassBorder, width: 1.3),
                  ),
                ),
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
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
                              borderRadius: BorderRadius.circular(99),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          context.tr('Map type'),
                          style: HeyLaneType.title3(color: modalCtx.heyLane.text),
                        ),
                        const SizedBox(height: 14),
                        Row(
                          children: [
                            for (final option in [
                              (
                                MapType.normal,
                                context.tr('Default'),
                                Icons.map_outlined,
                              ),
                              (
                                MapType.satellite,
                                context.tr('Satellite'),
                                Icons.satellite_alt_rounded,
                              ),
                              (
                                MapType.terrain,
                                context.tr('Terrain'),
                                Icons.terrain_rounded,
                              ),
                              (
                                MapType.hybrid,
                                context.tr('Hybrid'),
                                Icons.layers_rounded,
                              ),
                            ])
                              Expanded(
                                child: GestureDetector(
                                  onTap: () {
                                    setState(() => _mapType = option.$1);
                                    Navigator.pop(ctx);
                                  },
                                  child: Container(
                                    margin: const EdgeInsets.symmetric(
                                      horizontal: 4,
                                    ),
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 12,
                                    ),
                                    decoration: BoxDecoration(
                                      gradient: _mapType == option.$1
                                          ? LinearGradient(
                                              begin: Alignment.topLeft,
                                              end: Alignment.bottomRight,
                                              colors: [
                                                HeyLaneColors.emerald
                                                    .withValues(alpha: 0.72),
                                                HeyLaneColors.emeraldDark
                                                    .withValues(alpha: 0.62),
                                              ],
                                            )
                                          : null,
                                      color: _mapType == option.$1
                                          ? null
                                          : innerGlassFill,
                                      borderRadius: BorderRadius.circular(16),
                                      border: Border.all(
                                        color: _mapType == option.$1
                                            ? Colors.white.withValues(
                                                alpha: 0.62,
                                              )
                                            : glassBorder,
                                        width: 1.2,
                                      ),
                                    ),
                                    child: Column(
                                      children: [
                                        Icon(
                                          option.$3,
                                          size: 24,
                                          color: _mapType == option.$1
                                              ? Colors.white
                                              : modalCtx.heyLane.text,
                                        ),
                                        const SizedBox(height: 6),
                                        Text(
                                          option.$2,
                                          style: HeyLaneType.caption(
                                            color: _mapType == option.$1
                                                ? Colors.white
                                                : modalCtx.heyLane.text,
                                          ).copyWith(fontWeight: FontWeight.w600),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: innerGlassFill,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: glassBorder),
                          ),
                          child: SwitchListTile.adaptive(
                            contentPadding: EdgeInsets.zero,
                            title: Text(
                              context.tr('Night map style'),
                              style: HeyLaneType.body(
                                color: modalCtx.heyLane.text,
                              ),
                            ),
                            value: isNight,
                            onChanged: (val) {
                              // ignore: deprecated_member_use
                              _mapController?.setMapStyle(
                                _mapType == MapType.normal
                                    ? (val
                                          ? heylaneGoogleMapNightStyle
                                          : heylaneGoogleMapDayStyle)
                                    : null,
                              );
                              setState(() => _nightMapOverride = val);
                              setModalState(() {});
                              Navigator.pop(ctx);
                            },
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
      ),
    );
  }

  void _startPreviewAutoScroll(int count) {
    _previewAutoTimer?.cancel();
    if (count <= 1) return;
    _previewAutoTimer = Timer.periodic(const Duration(seconds: 3), (_) {
      if (!mounted ||
          _selectedPlace == null ||
          !_previewPhotoController.hasClients) {
        return;
      }
      final next = (_previewPhotoIndex + 1) % count;
      _previewPhotoController.animateToPage(
        next,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOutCubic,
      );
    });
  }

  void _onPinTapped(MapPlaceItem place, List<MapPlaceItem> visiblePlaces) {
    setState(() {
      _selectedPlace = place;
      _previewPhotoIndex = 0;
    });
    if (_previewPhotoController.hasClients) {
      _previewPhotoController.jumpToPage(0);
    }
    final count = place.coverPhotos.isNotEmpty
        ? place.coverPhotos.length
        : (place.imageUrl.isNotEmpty ? 1 : 0);
    _startPreviewAutoScroll(count);

    final index = visiblePlaces.indexWhere((p) => p.id == place.id);
    if (index != -1 && _cardPageController.hasClients) {
      _cardPageController.animateToPage(
        index,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
      );
    }

    // Ease camera so pin sits ~30% from the top
    _moveMap(LatLng(place.point.latitude + 0.0022, place.point.longitude), 16);
  }

  // ignore: unused_element
  void _onCardSwiped(int index, List<MapPlaceItem> visiblePlaces) {
    if (_selectedPlace == null && index >= 0 && index < visiblePlaces.length) {
      final place = visiblePlaces[index];
      setState(() => _activeCardIndex = index);
      _moveMap(place.point, _currentZoom);
    }
  }

  Future<void> _recenterOnUser() async {
    final current = ref.read(userLocationProvider);
    if (current.loading) return;
    final source = ref.read(userLocationSourceProvider);
    if (current.issue == UserLocationIssue.permanentlyDenied) {
      await source.openAppSettings();
      return;
    }
    if (current.issue == UserLocationIssue.servicesDisabled) {
      await source.openLocationSettings();
      return;
    }
    final located = await ref.read(userLocationProvider.notifier).locate();
    if (!mounted || located) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(userLocationProvider).message ??
              context.tr('Could not find your location. Please try again.'),
        ),
      ),
    );
  }

  void focusOnSavedLocation() {
    final location = ref.read(userLocationProvider).location;
    if (location == null) return;
    if (_selectedPlace != null) setState(() => _selectedPlace = null);
    _moveMap(LatLng(location.latitude, location.longitude), 15);
  }

  // ignore: unused_element
  void _showPlacePreviewSheet(MapPlaceItem place) {
    setState(() => _selectedPlace = place);
    final photos = place.coverPhotos.isNotEmpty
        ? place.coverPhotos
        : (place.imageUrl.isNotEmpty ? [place.imageUrl] : <String>[]);
    int photoIndex = 0;
    bool expandedToProfile = false;

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      barrierColor: Colors.black26,
      builder: (sheetCtx) => StatefulBuilder(
        builder: (ctx, setSheetState) =>
            NotificationListener<DraggableScrollableNotification>(
              onNotification: (notification) {
                if (!expandedToProfile && notification.extent >= 0.80) {
                  expandedToProfile = true;
                  Navigator.of(sheetCtx).pop();
                  _openPlacePage(place);
                }
                return false;
              },
              child: DraggableScrollableSheet(
                initialChildSize: 0.46,
                minChildSize: 0.25,
                maxChildSize: 0.90,
                expand: false,
                builder: (context, scrollController) => Container(
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(24),
                    ),
                  ),
                  child: ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.fromLTRB(16, 10, 16, 20),
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 4,
                          margin: const EdgeInsets.only(bottom: 12),
                          decoration: BoxDecoration(
                            color: Colors.black26,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(16),
                        child: SizedBox(
                          height: 180,
                          child: photos.isEmpty
                              ? Container(
                                  color: const Color(0xFFF0E9DF),
                                  alignment: Alignment.center,
                                  child: const Icon(
                                    Icons.storefront_outlined,
                                    size: 40,
                                    color: Colors.black38,
                                  ),
                                )
                              : Stack(
                                  fit: StackFit.expand,
                                  children: [
                                    PageView.builder(
                                      itemCount: photos.length,
                                      physics: const PageScrollPhysics(),
                                      onPageChanged: (idx) =>
                                          setSheetState(() => photoIndex = idx),
                                      itemBuilder: (_, idx) =>
                                          HeyLaneNetworkImage(
                                            url: photos[idx],
                                            fit: BoxFit.cover,
                                            fallback: Container(
                                              color: const Color(0xFFF0E9DF),
                                            ),
                                          ),
                                    ),
                                    if (photos.length > 1)
                                      Positioned(
                                        bottom: 10,
                                        left: 0,
                                        right: 0,
                                        child: Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.center,
                                          children: List.generate(
                                            photos.length,
                                            (idx) => Container(
                                              width: idx == photoIndex ? 16 : 6,
                                              height: 6,
                                              margin:
                                                  const EdgeInsets.symmetric(
                                                    horizontal: 3,
                                                  ),
                                              decoration: BoxDecoration(
                                                color: idx == photoIndex
                                                    ? Colors.white
                                                    : Colors.white54,
                                                borderRadius:
                                                    BorderRadius.circular(3),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              place.name,
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          if (place.isOpen != null)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: place.isOpen!
                                    ? const Color(0xFFE6F4EA)
                                    : const Color(0xFFFCE8E6),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                place.isOpen!
                                    ? context.tr('Open')
                                    : context.tr('Closed'),
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: place.isOpen!
                                      ? const Color(0xFF137333)
                                      : const Color(0xFFC5221F),
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${place.category} · ${place.distance}',
                        style: const TextStyle(
                          fontSize: 13,
                          color: Colors.black54,
                        ),
                      ),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: () {
                            if (expandedToProfile) return;
                            expandedToProfile = true;
                            Navigator.of(sheetCtx).pop();
                            _openPlacePage(place);
                          },
                          child: Text(context.tr('View full profile')),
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

  Future<void> _openPlacePage(MapPlaceItem place) async {
    final area = (place.address != null && place.address!.trim().isNotEmpty)
        ? place.address!.trim()
        : context.tr('LIVE');
    final bId = place.businessId.isNotEmpty ? place.businessId : place.id;
    final brId = place.branchId.isNotEmpty ? place.branchId : place.id;
    final bType = place.businessType ?? place.category;
    final eyebrow = '${place.category.toUpperCase()} · ${area.toUpperCase()}';
    await Navigator.of(context).push<void>(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 380),
        reverseTransitionDuration: const Duration(milliseconds: 300),
        pageBuilder: (_, _, _) => PlacePagePlaceholder(
          businessId: bId,
          branchId: brId,
          businessType: bType,
          category: place.category,
          phone: place.phone,
          placeName: place.name,
          categoryEyebrow: eyebrow,
          heroImageUrl: place.imageUrl,
          coverPhotos: place.coverPhotos,
          description: place.description,
          featuredQuote: place.friendQuote,
          offerPrice: place.offerPrice,
          offerText: place.offerText,
          openingHours: place.openingHours,
          openingHoursTimeFormat: place.openingHoursTimeFormat,
          address: place.address,
        ),
        transitionsBuilder: (_, animation, _, child) {
          final curved = CurvedAnimation(
            parent: animation,
            curve: Curves.easeOutCubic,
          );
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, 0.35),
                end: Offset.zero,
              ).animate(curved),
              child: child,
            ),
          );
        },
      ),
    );
  }

  void _expandSheetToProfile() {
    if (_openingProfile || !_previewSheetController.isAttached) return;
    _previewSheetController.animateTo(
      1.0,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOutCubic,
    );
  }

  void _openSearchScreen() {
    Navigator.of(context).push(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 220),
        reverseTransitionDuration: const Duration(milliseconds: 180),
        pageBuilder: (_, _, _) => const SearchScreen(),
        transitionsBuilder: (_, animation, _, child) {
          final curved = CurvedAnimation(
            parent: animation,
            curve: Curves.easeOutCubic,
          );
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, 0.04),
                end: Offset.zero,
              ).animate(curved),
              child: child,
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final mapConfiguration = ref.watch(googleMapsConfiguredProvider);
    final mapsConfigured = mapConfiguration.value == true;
    final isNight = context.heyLane.isDark;
    final isNightMap = _nightMapOverride ?? isNight;
    final topPadding = MediaQuery.of(context).padding.top;
    final bottomPadding = MediaQuery.of(context).padding.bottom;
    final tabClearance = TabContentViewport.bottomGap(context, 96);

    final userId = ref.watch(currentUserIdProvider);
    final dashboard = _selectedChip == _myPasses && userId != null
        ? ref.watch(dashboardResourceProvider)
        : null;
    final walletState = dashboard?.value;
    final wallets = {
      for (final wallet
          in walletState?.data?.wallets ?? const <LoyaltyWallet>[])
        wallet.businessId: wallet,
    };
    final branchIds = _places.map((place) => place.branchId).toSet().toList()
      ..sort();
    final picksRequest = circlePicksProvider(branchIds.join(','));
    final circle = _selectedChip == _circlePicks && userId != null
        ? ref.watch(picksRequest)
        : null;
    final pickedBranches = circle?.value ?? const <String>{};
    final visiblePlaces = switch (_selectedChip) {
      null => _places,
      _openNow => _places.where((place) => place.isOpen == true).toList(),
      _near1 => _withinKm(1),
      _near3 => _withinKm(3),
      _near5 => _withinKm(5),
      _nearest => (List<MapPlaceItem>.of(
        _places,
      )..sort((a, b) => (_placeKm(a) ?? 1e9).compareTo(_placeKm(b) ?? 1e9))),
      _circlePicks =>
        _places
            .where((place) => pickedBranches.contains(place.branchId))
            .toList(),
      _myPasses =>
        _places
            .where((place) => wallets.containsKey(place.businessId))
            .toList(),
      final filter =>
        _places.where((place) => _matchesCategory(place, filter)).toList(),
    };
    final selectedPlace = visiblePlaces
        .where((place) => place.id == _selectedPlace?.id)
        .firstOrNull;
    final loading =
        _placesLoading ||
        circle?.isLoading == true ||
        dashboard?.isLoading == true ||
        (walletState?.isLoading == true && walletState?.data == null);

    final locationState = ref.watch(userLocationProvider);
    final savedLocation = locationState.location;
    final showDeviceDot =
        savedLocation != null &&
        !savedLocation.isManual &&
        !savedLocation.approximate &&
        locationState.fresh;
    final initialCamera = CameraPosition(
      target: _initialCenter,
      zoom: _initialZoom,
    );

    // Build markers set
    final Set<Marker> googleMarkers = {
      if (savedLocation != null && !showDeviceDot)
        Marker(
          markerId: const MarkerId('user-location'),
          position: LatLng(savedLocation.latitude, savedLocation.longitude),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueAzure,
          ),
          infoWindow: InfoWindow(title: savedLocation.label),
        ),
      ...visiblePlaces.map((place) {
        final isSelected = selectedPlace?.id == place.id;
        return Marker(
          markerId: MarkerId(place.id),
          position: place.point,
          anchor: const Offset(0.5, 0.5),
          zIndexInt: isSelected ? 10 : 1,
          icon: _markerIconFor(place.categoryKey, selected: isSelected),
          onTap: () => _onPinTapped(place, visiblePlaces),
        );
      }),
    };

    // Build polyline when a place is selected
    final Set<Polyline> googlePolylines = {};
    if (selectedPlace != null && _hasUserLocation) {
      final mid = LatLng(
        (_userLocation.latitude + selectedPlace.point.latitude) / 2 + 0.0004,
        _userLocation.longitude,
      );
      googlePolylines.addAll([
        Polyline(
          polylineId: const PolylineId('route_glow'),
          points: [_userLocation, mid, selectedPlace.point],
          width: 8,
          color: isNight ? HeyLaneColors.nightSurface : HeyLaneColors.white,
        ),
        Polyline(
          polylineId: const PolylineId('route_line'),
          points: [_userLocation, mid, selectedPlace.point],
          width: 4,
          color: HeyLaneColors.emerald,
          patterns: [PatternItem.dot, PatternItem.gap(8)],
        ),
      ]);
    }

    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: LayoutBuilder(
        builder: (context, bounds) {
          final compact = bounds.maxHeight < 430;
          final minControlBottom = bottomPadding + tabClearance + 12;
          final maxControlBottom = math.max(
            0.0,
            bounds.maxHeight - topPadding - (compact ? 195 : 255),
          );
          double controlBottom(double fraction) {
            final activeFraction = selectedPlace != null
                ? 0.68
                : (visiblePlaces.isEmpty ? 0.14 : fraction);
            return (bounds.maxHeight * activeFraction + 14).clamp(
              math.min(minControlBottom, maxControlBottom),
              maxControlBottom,
            );
          }

          return Stack(
            children: [
              // 1. MAP LAYER
              if (mapsConfigured)
                GoogleMap(
                  initialCameraPosition: initialCamera,
                  myLocationEnabled: showDeviceDot,
                  myLocationButtonEnabled: false,
                  zoomControlsEnabled: false,
                  mapToolbarEnabled: false,
                  mapType: _mapType,
                  style: _mapType == MapType.normal
                      ? (isNightMap ? heylaneGoogleMapNightStyle : heylaneGoogleMapDayStyle)
                      : null,
                  markers: googleMarkers,
                  polylines: googlePolylines,
                  onMapCreated: (controller) {
                    _mapController = controller;
                    final hadPendingCamera = _pendingMapCenter != null;
                    _applyPendingCamera();
                    if (!hadPendingCamera &&
                        _hasUserLocation &&
                        _userLocation != initialCamera.target) {
                      focusOnSavedLocation();
                    }
                  },
                  onCameraMove: (position) {
                    if ((position.zoom - _currentZoom).abs() > 0.4) {
                      setState(() => _currentZoom = position.zoom);
                    }
                  },
                  onTap: (_) {
                    if (_selectedPlace != null) {
                      _previewAutoTimer?.cancel();
                      setState(() => _selectedPlace = null);
                    }
                  },
                )
              else if (!mapConfiguration.isLoading)
                Positioned.fill(
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      HeyLaneStreetTileMap(
                        center: initialCamera.target,
                        zoom: _currentZoom,
                        isDark: isNightMap,
                        interactive: true,
                        userLocation: savedLocation != null
                            ? LatLng(savedLocation.latitude, savedLocation.longitude)
                            : null,
                        pins: visiblePlaces
                            .map(
                              (place) => StreetTilePin(
                                id: place.id,
                                position: place.point,
                                selected: selectedPlace?.id == place.id,
                                color: selectedPlace?.id == place.id
                                    ? HeyLaneColors.emerald
                                    : _colorForCategory(place.categoryKey),
                                onTap: () => _onPinTapped(place, visiblePlaces),
                              ),
                            )
                            .toList(growable: false),
                        onMapTap: () {
                          if (_selectedPlace != null) {
                            _previewAutoTimer?.cancel();
                            setState(() => _selectedPlace = null);
                          }
                        },
                      ),
                      Positioned(
                        top: topPadding + 108,
                        left: HeyLaneSpacing.screenMargin,
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            backgroundColor: context.heyLane.surface.withValues(alpha: 0.94),
                            visualDensity: VisualDensity.compact,
                          ),
                          icon: const Icon(Icons.open_in_new, size: 15),
                          label: Text(context.tr('Open Google Maps')),
                          onPressed: () => launchUrl(
                            Uri.https('www.google.com', '/maps/@', {
                              'api': '1',
                              'map_action': 'map',
                              if (_hasUserLocation)
                                'center':
                                    '${_userLocation.latitude},${_userLocation.longitude}',
                            }),
                            mode: LaunchMode.externalApplication,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              // 2. TOP SCRIM (Gradient for header readability)
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                height: topPadding + 140,
                child: IgnorePointer(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: isNight
                            ? [
                                HeyLaneColors.nightDeep.withValues(alpha: 0.92),
                                HeyLaneColors.nightDeep.withValues(alpha: 0.0),
                              ]
                            : [
                                HeyLaneColors.paper.withValues(alpha: 0.92),
                                HeyLaneColors.paper.withValues(alpha: 0.0),
                              ],
                      ),
                    ),
                  ),
                ),
              ),

              // 3. TOP SEARCH BAR & HORIZONTAL FILTER CHIPS
              Positioned(
                top: topPadding + HeyLaneSpacing.s2,
                left: HeyLaneSpacing.screenMargin,
                right: HeyLaneSpacing.screenMargin,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Separate Liquid Glass Search Pill & Profile Avatar Pill
                    Row(
                      children: [
                        Expanded(
                          child: GestureDetector(
                            onTap: _openSearchScreen,
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(999),
                              child: BackdropFilter(
                                filter: ImageFilter.blur(
                                  sigmaX: 8,
                                  sigmaY: 8,
                                ),
                                child: Container(
                                  height: 50,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: HeyLaneSpacing.s4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isNight
                                        ? const Color(0xCC1C2228)
                                        : Colors.white.withValues(alpha: 0.78),
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: isNight
                                          ? Colors.white.withValues(alpha: 0.14)
                                          : Colors.black.withValues(
                                              alpha: 0.08,
                                            ),
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withValues(
                                          alpha: isNight ? 0.28 : 0.08,
                                        ),
                                        blurRadius: 18,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: Row(
                                    children: [
                                      HeyLaneIcon(
                                        HeyLaneIconName.uiSearch,
                                        size: 20,
                                        color: isNight
                                            ? Colors.white70
                                            : HeyLaneColors.ink2,
                                      ),
                                      const SizedBox(width: HeyLaneSpacing.s3),
                                      Expanded(
                                        child: Text(
                                          context.tr('Search places nearby'),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: HeyLaneType.body(
                                            color: isNight
                                                ? Colors.white60
                                                : HeyLaneColors.ink2,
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
                        const SizedBox(width: 8),
                        GestureDetector(
                          onTap: () {
                            Navigator.of(context).pushNamed('/profile');
                          },
                          child: ClipOval(
                            child: BackdropFilter(
                              filter: ImageFilter.blur(sigmaX: 8, sigmaY: 8),
                              child: Container(
                                width: 50,
                                height: 50,
                                padding: const EdgeInsets.all(4),
                                decoration: BoxDecoration(
                                  color: isNight
                                      ? const Color(0xCC1C2228)
                                      : Colors.white.withValues(alpha: 0.78),
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: isNight
                                        ? Colors.white.withValues(alpha: 0.14)
                                        : Colors.black.withValues(alpha: 0.08),
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(
                                        alpha: isNight ? 0.28 : 0.08,
                                      ),
                                      blurRadius: 18,
                                      offset: const Offset(0, 6),
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: CurrentUserAvatar(
                                    size: 38,
                                    fallbackName: context.tr('User'),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: HeyLaneSpacing.s2),

                    // Horizontal Filter Chips
                    SizedBox(
                      height: 40,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _filterChips.length,
                        separatorBuilder: (_, __) =>
                            const SizedBox(width: HeyLaneSpacing.s2),
                        itemBuilder: (context, index) {
                          final chip = _filterChips[index];
                          final label = chip['label'] as String;
                          final isSelected = label == _selectedChip;

                          return Semantics(
                            button: true,
                            selected: isSelected,
                            child: GestureDetector(
                              onTap: () =>
                                  _selectFilter(isSelected ? null : label),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 180),
                                height: 40,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 14,
                                ),
                                decoration: BoxDecoration(
                                  color: isSelected
                                      ? (isNight
                                            ? HeyLaneColors.gold
                                            : HeyLaneColors.night)
                                      : (isNight
                                            ? const Color(0xE01C2228)
                                            : Colors.white.withValues(
                                                alpha: 0.88,
                                              )),
                                  borderRadius: HeyLaneRadius.borderFull,
                                  border: Border.all(
                                    color: isSelected
                                        ? Colors.transparent
                                        : (isNight
                                              ? Colors.white.withValues(
                                                  alpha: 0.16,
                                                )
                                              : Colors.black.withValues(
                                                  alpha: 0.08,
                                                )),
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(
                                        alpha: isNight ? 0.22 : 0.06,
                                      ),
                                      blurRadius: 10,
                                      offset: const Offset(0, 4),
                                    ),
                                  ],
                                ),
                                child: Row(
                                  children: [
                                    HeyLaneIcon(
                                      chip['icon'] as HeyLaneIconName,
                                      size: 16,
                                      color: isSelected
                                          ? (isNight
                                                ? HeyLaneColors.night
                                                : HeyLaneColors.white)
                                          : (isNight
                                                ? HeyLaneColors.textOnDark
                                                : HeyLaneColors.ink),
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      chip['label'] as String,
                                      style: HeyLaneType.caption(
                                        color: isSelected
                                            ? (isNight
                                                  ? HeyLaneColors.night
                                                  : HeyLaneColors.white)
                                            : (isNight
                                                  ? HeyLaneColors.textOnDark
                                                  : HeyLaneColors.ink),
                                      ).copyWith(fontWeight: FontWeight.w600),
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
                ),
              ),

              // 4. MAP CONTROLS & ATTRIBUTION (Auto-adjusting above bottom sheet)
              if (mapsConfigured)
                ValueListenableBuilder<double>(
                  valueListenable: _exploreSheetFraction,
                  builder: (context, fraction, _) {
                    return Positioned(
                      right: HeyLaneSpacing.screenMargin,
                      bottom: controlBottom(fraction),
                      child: Flex(
                        direction: compact ? Axis.horizontal : Axis.vertical,
                        spacing: HeyLaneSpacing.s2,
                        children: [
                          // Map Type Selector (Default, Satellite, Terrain, Hybrid)
                          _buildCircleMapControl(
                            icon: HeyLaneIconName.uiLayers,
                            onTap: () => _showMapTypeSheet(context),
                          ),
                          // Recenter / Locate Button
                          _buildCircleMapControl(
                            icon: HeyLaneIconName.uiLocate,
                            color: HeyLaneColors.gold,
                            onTap: _recenterOnUser,
                          ),
                        ],
                      ),
                    );
                  },
                ),

              // Google Maps attribution (tracks sheet height)
              if (mapsConfigured)
                ValueListenableBuilder<double>(
                  valueListenable: _exploreSheetFraction,
                  builder: (context, fraction, _) {
                    return Positioned(
                      left: HeyLaneSpacing.screenMargin,
                      bottom: controlBottom(fraction),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color:
                              (isNight
                                      ? HeyLaneColors.nightDeep
                                      : HeyLaneColors.paper)
                                  .withValues(alpha: 0.85),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          '© Google Maps',
                          style: HeyLaneType.caption(
                            color: context.heyLane.subtle,
                          ).copyWith(fontSize: 10.5),
                        ),
                      ),
                    );
                  },
                ),

              // 5. BOTTOM-TO-TOP DRAGGABLE BUSINESS CARDS SHEET (Explore mode)
              if (selectedPlace == null && visiblePlaces.isNotEmpty)
                NotificationListener<DraggableScrollableNotification>(
                  onNotification: (notification) {
                    _exploreSheetFraction.value = notification.extent;
                    return false;
                  },
                  child: DraggableScrollableSheet(
                    initialChildSize: 0.30,
                    minChildSize: 0.16,
                    maxChildSize: 0.78,
                    snap: true,
                    snapSizes: const [0.16, 0.30, 0.55, 0.78],
                    builder: (context, sheetScrollController) => Container(
                      decoration: BoxDecoration(
                        color: isNight
                            ? HeyLaneColors.nightSurface
                            : HeyLaneColors.white,
                        borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(26),
                        ),
                        border: Border.all(
                          color: isNight
                              ? HeyLaneColors.hairlineOnDark
                              : HeyLaneColors.hairline,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: HeyLaneColors.night.withValues(alpha: 0.18),
                            blurRadius: 24,
                            offset: const Offset(0, -6),
                          ),
                        ],
                      ),
                      child: ListView.builder(
                        controller: sheetScrollController,
                        padding: EdgeInsets.fromLTRB(
                          16,
                          10,
                          16,
                          bottomPadding + tabClearance,
                        ),
                        itemCount: visiblePlaces.length + 1,
                        itemBuilder: (context, idx) {
                          if (idx == 0) {
                            return Column(
                              children: [
                                Container(
                                  width: 40,
                                  height: 4,
                                  margin: const EdgeInsets.only(bottom: 10),
                                  decoration: BoxDecoration(
                                    color: context.heyLane.subtle.withValues(
                                      alpha: 0.4,
                                    ),
                                    borderRadius: BorderRadius.circular(99),
                                  ),
                                ),
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        context.tr('Nearby places ({0})', {
                                          '0': visiblePlaces.length,
                                        }),
                                        style:
                                            HeyLaneType.label(
                                              color: context.heyLane.text,
                                            ).copyWith(
                                              fontSize: 15,
                                              fontWeight: FontWeight.w700,
                                            ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Flexible(
                                      child: Text(
                                        context.tr('Drag up for more'),
                                        textAlign: TextAlign.end,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: HeyLaneType.caption(
                                          color: context.heyLane.muted,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 12),
                              ],
                            );
                          }
                          final index = idx - 1;
                          final place = visiblePlaces[index];
                          final wallet = wallets[place.businessId];
                          final isCardActive = _activeCardIndex == index;

                          return GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () {
                              _onPinTapped(place, visiblePlaces);
                            },
                            onDoubleTap: () => _openPlacePage(place),
                            child: Container(
                              height: 118,
                              margin: const EdgeInsets.only(bottom: 12),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: isNight
                                    ? HeyLaneColors.nightDeep
                                    : HeyLaneColors.paper,
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(
                                  color: isCardActive
                                      ? HeyLaneColors.gold
                                      : (isNight
                                            ? HeyLaneColors.hairlineOnDark
                                            : HeyLaneColors.hairline),
                                  width: isCardActive ? 2 : 1,
                                ),
                              ),
                              child: Row(
                                children: [
                                  // Thumbnail with category badge
                                  Stack(
                                    clipBehavior: Clip.none,
                                    children: [
                                      HeyLaneNetworkImage(
                                        url: place.imageUrl,
                                        width: 94,
                                        height: 94,
                                        fit: BoxFit.cover,
                                        borderRadius: BorderRadius.circular(16),
                                        fallbackIcon: HeyLaneIconName.catCafe,
                                      ),
                                      Positioned(
                                        left: 6,
                                        bottom: 6,
                                        child: Container(
                                          width: 28,
                                          height: 28,
                                          decoration: BoxDecoration(
                                            color: context.heyLane.surface,
                                            borderRadius: BorderRadius.circular(
                                              9,
                                            ),
                                            boxShadow: [
                                              BoxShadow(
                                                color: Colors.black.withValues(
                                                  alpha: 0.2,
                                                ),
                                                blurRadius: 6,
                                              ),
                                            ],
                                          ),
                                          child: Center(
                                            child: HeyLaneIcon(
                                              place.categoryKey == 'cafe'
                                                  ? HeyLaneIconName.catCafe
                                                  : HeyLaneIconName.catSalon,
                                              size: 16,
                                              color: HeyLaneColors.night,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),

                                  const SizedBox(width: HeyLaneSpacing.s3),

                                  // Place details
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                place.name,
                                                style: HeyLaneType.title3(
                                                  color: isNight
                                                      ? HeyLaneColors.textOnDark
                                                      : HeyLaneColors.ink,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                            HeyLaneIcon(
                                              HeyLaneIconName.uiBookmark,
                                              size: 18,
                                              color: context.heyLane.muted,
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          '${place.category} · ${place.distance} · ${_statusLabel(place.isOpen)}',
                                          style:
                                              HeyLaneType.caption(
                                                color: _statusColor(
                                                  place.isOpen,
                                                ),
                                              ).copyWith(
                                                fontWeight: FontWeight.w600,
                                              ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        const SizedBox(height: 4),
                                        Row(
                                          children: [
                                            if (pickedBranches.contains(
                                              place.branchId,
                                            )) ...[
                                              const HeyLaneIcon(
                                                HeyLaneIconName.uiShare,
                                                size: 16,
                                              ),
                                              const SizedBox(width: 6),
                                            ],
                                            Expanded(
                                              child: Text(
                                                place.social,
                                                style: HeyLaneType.caption(
                                                  color: context.heyLane.muted,
                                                ).copyWith(fontSize: 11),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const Spacer(),
                                        if (wallet != null)
                                          Row(
                                            children: [
                                              Expanded(
                                                child: ClipRRect(
                                                  borderRadius:
                                                      BorderRadius.circular(
                                                        999,
                                                      ),
                                                  child: LinearProgressIndicator(
                                                    value: wallet.target > 0
                                                        ? ((wallet.loyaltyType
                                                                              .toUpperCase() ==
                                                                          'STAMP'
                                                                      ? wallet
                                                                            .stamps
                                                                      : wallet
                                                                            .points) /
                                                                  wallet.target)
                                                              .clamp(0.0, 1.0)
                                                        : 0,
                                                    backgroundColor: isNight
                                                        ? HeyLaneColors
                                                              .nightSoft
                                                        : HeyLaneColors.track,
                                                    valueColor:
                                                        const AlwaysStoppedAnimation<
                                                          Color
                                                        >(HeyLaneColors.gold),
                                                    minHeight: 6,
                                                  ),
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              Text(
                                                _passLabel(wallet),
                                                style:
                                                    HeyLaneType.caption(
                                                      color: isNight
                                                          ? HeyLaneColors
                                                                .textOnDark
                                                          : HeyLaneColors.ink,
                                                    ).copyWith(
                                                      fontWeight:
                                                          FontWeight.w600,
                                                      fontSize: 11,
                                                    ),
                                              ),
                                            ],
                                          ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                ),

              if (visiblePlaces.isEmpty)
                Positioned(
                  left: HeyLaneSpacing.screenMargin,
                  right: HeyLaneSpacing.screenMargin,
                  bottom: bottomPadding + tabClearance,
                  child: _buildFilterStatus(
                    loading: loading,
                    placesFailed: _placesFailed,
                    circleFailed: circle?.hasError == true,
                    passesFailed:
                        dashboard?.hasError == true ||
                        walletState?.hasError == true ||
                        (walletState?.isOffline == true &&
                            walletState?.data == null),
                    signedIn: userId != null,
                    retryCircle: () => ref.invalidate(picksRequest),
                  ),
                ),

              // 6. PLACE SELECTED MID-SHEET (Mid Detent top: 372px)
              if (selectedPlace != null)
                _buildSelectedPlaceSheet(
                  place: selectedPlace,
                  wallet: wallets[selectedPlace.businessId],
                  isNight: isNight,
                  bottomPadding: bottomPadding,
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildFilterStatus({
    required bool loading,
    required bool placesFailed,
    required bool circleFailed,
    required bool passesFailed,
    required bool signedIn,
    required VoidCallback retryCircle,
  }) {
    final (message, action, VoidCallback? onPressed) = switch (_selectedChip) {
      _ when loading => ('Loading places…', null, null),
      _ when placesFailed => (
        'Could not refresh nearby places.',
        'Retry',
        _loadNearbyPlaces,
      ),
      _circlePicks when !signedIn => (
        'Sign in to see your circle’s picks.',
        null,
        null,
      ),
      _circlePicks when circleFailed => (
        'Could not load your circle’s picks.',
        'Retry',
        retryCircle,
      ),
      _circlePicks => (
        'No nearby recommendations from people you follow yet.',
        'Find friends',
        () => Navigator.of(context, rootNavigator: true).push<void>(
          MaterialPageRoute(
            builder: (_) => const ContactsPermissionScreen(isOnboarding: false),
          ),
        ),
      ),
      _myPasses when !signedIn => (
        'Sign in to see places where you have passes.',
        null,
        null,
      ),
      _myPasses when passesFailed => (
        'Could not load your passes.',
        'Retry',
        () => ref.invalidate(dashboardResourceProvider),
      ),
      _myPasses => (
        'No passes at nearby places.',
        'View passes',
        () => AppShellController.selectTab(HeyLaneTab.passes),
      ),
      _openNow => (
        'No nearby places with confirmed open hours.',
        'Show all',
        () => _selectFilter(null),
      ),
      null => ('No nearby places found.', null, null),
      _ => (
        'No nearby places in this category.',
        'Show all',
        () => _selectFilter(null),
      ),
    };
    return Material(
      color: context.heyLane.background,
      borderRadius: BorderRadius.circular(16),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        child: Row(
          children: [
            Expanded(
              child: Text(
                context.tr(message),
                style: HeyLaneType.caption(color: context.heyLane.muted),
              ),
            ),
            if (loading)
              const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            if (action != null)
              TextButton(onPressed: onPressed, child: Text(context.tr(action))),
          ],
        ),
      ),
    );
  }

  static ({Color bg, IconData icon}) _markerStyleFor(String categoryKey) {
    switch (categoryKey.toLowerCase()) {
      case 'cafe':
        return (bg: const Color(0xFF006B57), icon: Icons.local_cafe_rounded);
      case 'restaurant':
      case 'restro':
        return (bg: const Color(0xFFD95338), icon: Icons.restaurant_rounded);
      case 'hotel':
      case 'stay':
        return (bg: const Color(0xFF0A4F3C), icon: Icons.hotel_rounded);
      case 'salon':
        return (bg: const Color(0xFF7C3AED), icon: Icons.content_cut_rounded);
      case 'kirana':
      case 'grocery':
        return (bg: const Color(0xFFD97706), icon: Icons.shopping_basket_rounded);
      case 'pharmacy':
        return (bg: const Color(0xFF0E7480), icon: Icons.local_pharmacy_rounded);
      case 'clinic':
        return (bg: const Color(0xFFDC2626), icon: Icons.local_hospital_rounded);
      default:
        return (bg: const Color(0xFF007F5F), icon: Icons.storefront_rounded);
    }
  }

  Future<void> _preloadCategoryMarkerIcons() async {
    const keys = [
      'cafe',
      'restaurant',
      'hotel',
      'stay',
      'salon',
      'kirana',
      'pharmacy',
      'clinic',
      'default',
    ];
    final built = <String, BitmapDescriptor>{};
    for (final key in keys) {
      built['$key:0'] = await _renderSmallBusinessIconMarker(key, selected: false);
      built['$key:1'] = await _renderSmallBusinessIconMarker(key, selected: true);
    }
    if (!mounted) return;
    setState(() {
      _categoryMarkerCache.addAll(built);
    });
  }

  BitmapDescriptor _markerIconFor(String categoryKey, {required bool selected}) {
    final normalized = categoryKey.toLowerCase();
    final key = '${_categoryMarkerCache.containsKey('$normalized:0') ? normalized : 'default'}:${selected ? 1 : 0}';
    return _categoryMarkerCache[key] ??
        BitmapDescriptor.defaultMarkerWithHue(
          selected ? BitmapDescriptor.hueGreen : _hueForCategory(categoryKey),
        );
  }

  static Future<BitmapDescriptor> _renderSmallBusinessIconMarker(
    String categoryKey, {
    required bool selected,
  }) async {
    const double dpr = 3.0;
    final double logicalSize = selected ? 38.0 : 30.0;
    final double px = logicalSize * dpr;
    final style = _markerStyleFor(categoryKey);

    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder, Rect.fromLTWH(0, 0, px, px));
    final center = Offset(px / 2, px / 2);
    final radius = (px / 2) - (3.0 * dpr);

    // Subtle soft shadow underneath the small circular icon pin
    canvas.drawCircle(
      Offset(center.dx, center.dy + 1.4 * dpr),
      radius,
      Paint()
        ..color = Colors.black.withValues(alpha: selected ? 0.32 : 0.24)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 4.0),
    );

    // Outer crisp white (or gold highlight when selected) border ring
    canvas.drawCircle(
      center,
      radius,
      Paint()..color = selected ? const Color(0xFFF5B321) : Colors.white,
    );

    // Inner filled HeyLane category circle
    canvas.drawCircle(
      center,
      radius - (selected ? 2.6 * dpr : 2.0 * dpr),
      Paint()..color = selected ? const Color(0xFF063D2F) : style.bg,
    );

    // Crisp white Material icon centered inside
    final iconSize = (selected ? 17.0 : 14.0) * dpr;
    final textPainter = TextPainter(
      textDirection: TextDirection.ltr,
      text: TextSpan(
        text: String.fromCharCode(style.icon.codePoint),
        style: TextStyle(
          fontSize: iconSize,
          fontFamily: style.icon.fontFamily,
          package: style.icon.fontPackage,
          color: Colors.white,
        ),
      ),
    )..layout();

    textPainter.paint(
      canvas,
      Offset(
        center.dx - textPainter.width / 2,
        center.dy - textPainter.height / 2,
      ),
    );

    final picture = recorder.endRecording();
    final image = await picture.toImage(px.round(), px.round());
    final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
    if (byteData == null) {
      return BitmapDescriptor.defaultMarkerWithHue(_hueForCategory(categoryKey));
    }
    return BitmapDescriptor.bytes(
      byteData.buffer.asUint8List(),
      width: logicalSize,
      height: logicalSize,
    );
  }

  static double _hueForCategory(String categoryKey) {
    switch (categoryKey) {
      case 'cafe':
        return BitmapDescriptor.hueOrange;
      case 'salon':
        return BitmapDescriptor.hueViolet;
      case 'kirana':
        return BitmapDescriptor.hueYellow;
      case 'hotel':
        return BitmapDescriptor.hueBlue;
      default:
        return BitmapDescriptor.hueRed;
    }
  }

  static Color _colorForCategory(String categoryKey) {
    switch (categoryKey) {
      case 'cafe':
        return const Color(0xFFF57C00);
      case 'salon':
        return const Color(0xFF7E57C2);
      case 'kirana':
        return const Color(0xFFFBC02D);
      case 'hotel':
        return const Color(0xFF1976D2);
      default:
        return const Color(0xFFE53935);
    }
  }

  Widget _buildCircleMapControl({
    required HeyLaneIconName icon,
    required VoidCallback onTap,
    Color? color,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: context.heyLane.surface.withValues(alpha: 0.85),
          border: Border.all(color: context.heyLane.border),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.14),
              blurRadius: 18,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Center(
          child: HeyLaneIcon(
            icon,
            size: 20,
            color: color ?? context.heyLane.text,
          ),
        ),
      ),
    );
  }

  Widget _buildSelectedPlaceSheet({
    required MapPlaceItem place,
    required LoyaltyWallet? wallet,
    required bool isNight,
    required double bottomPadding,
  }) {
    return Positioned.fill(
      child: NotificationListener<DraggableScrollableNotification>(
        onNotification: (notification) {
          if (notification.extent >= 0.85 && !_openingProfile) {
            _openingProfile = true;
            _openPlacePage(place).whenComplete(() {
              if (!mounted) return;
              if (_previewSheetController.isAttached) {
                _previewSheetController.jumpTo(0.48);
              }
              _openingProfile = false;
            });
          } else if (notification.extent <= 0.31 && !_openingProfile) {
            setState(() {
              _selectedPlace = null;
            });
          }
          return false;
        },
        child: TweenAnimationBuilder<double>(
          key: ValueKey('sheet-${place.id}'),
          tween: Tween<double>(begin: 0.0, end: 1.0),
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOutCubic,
          builder: (context, t, child) => Transform.translate(
            offset: Offset(0, (1 - t) * 48),
            child: Opacity(opacity: t, child: child),
          ),
          child: DraggableScrollableSheet(
            controller: _previewSheetController,
            initialChildSize: 0.68,
            minChildSize: 0.36,
            maxChildSize: 0.96,
            snap: true,
            snapSizes: const [0.36, 0.68, 0.96],
            builder: (context, scrollController) {
              final photos = place.coverPhotos.isNotEmpty
                  ? place.coverPhotos
                  : (place.imageUrl.isNotEmpty ? [place.imageUrl] : <String>[]);
              final shareLink =
                  'https://heylane.in/place/${place.businessId.isNotEmpty ? place.businessId : place.id}?name=${Uri.encodeComponent(place.name)}';

              return ClipRRect(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(28),
                ),
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                  child: Container(
                    padding: EdgeInsets.fromLTRB(
                      HeyLaneSpacing.screenMargin,
                      8,
                      HeyLaneSpacing.screenMargin,
                      bottomPadding + TabContentViewport.bottomGap(context, 96),
                    ),
                    decoration: BoxDecoration(
                      color: isNight
                          ? const Color(0xD9161D1A)
                          : Colors.white.withValues(alpha: 0.88),
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(28),
                      ),
                      border: Border(
                        top: BorderSide(
                          color: isNight
                              ? Colors.white.withValues(alpha: 0.16)
                              : Colors.white.withValues(alpha: 0.90),
                          width: 1.2,
                        ),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(
                            alpha: isNight ? 0.34 : 0.16,
                          ),
                          blurRadius: 32,
                          offset: const Offset(0, -12),
                        ),
                      ],
                    ),
                    child: ListView(
                      controller: scrollController,
                      padding: EdgeInsets.zero,
                      physics: const ClampingScrollPhysics(),
                      children: [
                        // Sheet grab handle
                        Center(
                          child: Container(
                            width: 36,
                            height: 5,
                            decoration: BoxDecoration(
                              color: isNight
                                  ? HeyLaneColors.hairlineOnDark
                                  : HeyLaneColors.hairlineStrong,
                              borderRadius: BorderRadius.circular(999),
                            ),
                          ),
                        ),
                        const SizedBox(height: HeyLaneSpacing.s3),

                        // TOP SECTION: Name, Distance, Category, Open status, Favorite, Share & Cross icon
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: GestureDetector(
                                behavior: HitTestBehavior.opaque,
                                onTap: _expandSheetToProfile,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      place.name,
                                      style: HeyLaneType.title1(
                                        color: isNight
                                            ? HeyLaneColors.textOnDark
                                            : HeyLaneColors.ink,
                                      ),
                                    ),
                                    const SizedBox(height: 3),
                                    Text(
                                      '${place.category}${place.distance.isNotEmpty ? ' · ${place.distance}' : ''} · ${_statusLabel(place.isOpen)}',
                                      style: HeyLaneType.caption(
                                        color: _statusColor(place.isOpen),
                                      ).copyWith(fontWeight: FontWeight.w700),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    if (place.address != null &&
                                        place.address!.isNotEmpty) ...[
                                      const SizedBox(height: 2),
                                      Text(
                                        place.address!,
                                        style: HeyLaneType.caption(
                                          color: context.heyLane.muted,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            // Share button (shares proper HeyLane link)
                            _buildCircleButton(
                              icon: HeyLaneIconName.uiShare,
                              onTap: () {
                                SharePlus.instance.share(
                                  ShareParams(
                                    text:
                                        'Check out ${place.name} (${place.category}) on HeyLane!\n$shareLink',
                                  ),
                                );
                              },
                            ),
                            const SizedBox(width: 6),
                            // Cross close button
                            _buildCircleButton(
                              icon: HeyLaneIconName.uiClose,
                              onTap: () {
                                setState(() {
                                  _selectedPlace = null;
                                });
                              },
                            ),
                          ],
                        ),

                        const SizedBox(height: HeyLaneSpacing.s3),

                        // Horizontally scrollable Photo Gallery (below header)
                        SizedBox(
                          height: 172,
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(18),
                            child: photos.isEmpty
                                ? GestureDetector(
                                    onTap: _expandSheetToProfile,
                                    child: Container(
                                      color: isNight
                                          ? HeyLaneColors.nightSoft
                                          : const Color(0xFFF0E9DF),
                                      alignment: Alignment.center,
                                      child: Icon(
                                        Icons.storefront_outlined,
                                        size: 40,
                                        color: context.heyLane.muted,
                                      ),
                                    ),
                                  )
                                : Stack(
                                    fit: StackFit.expand,
                                    children: [
                                      PageView.builder(
                                        controller: _previewPhotoController,
                                        itemCount: photos.length,
                                        physics: photos.length > 1
                                            ? const BouncingScrollPhysics(
                                                parent: PageScrollPhysics(),
                                              )
                                            : const NeverScrollableScrollPhysics(),
                                        onPageChanged: (idx) {
                                          setState(
                                            () => _previewPhotoIndex = idx,
                                          );
                                        },
                                        itemBuilder: (_, idx) =>
                                            GestureDetector(
                                              onTap: _expandSheetToProfile,
                                              child: HeyLaneNetworkImage(
                                                url: photos[idx],
                                                height: 172,
                                                fit: BoxFit.cover,
                                                fallbackIcon:
                                                    HeyLaneIconName.uiPlace,
                                              ),
                                            ),
                                      ),
                                      if (photos.length > 1)
                                        Positioned(
                                          bottom: 10,
                                          left: 0,
                                          right: 0,
                                          child: Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.center,
                                            children: List.generate(
                                              photos.length,
                                              (idx) => AnimatedContainer(
                                                duration: const Duration(
                                                  milliseconds: 200,
                                                ),
                                                width: idx == _previewPhotoIndex
                                                    ? 18
                                                    : 6,
                                                height: 6,
                                                margin:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 3,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color:
                                                      idx == _previewPhotoIndex
                                                      ? Colors.white
                                                      : Colors.white54,
                                                  borderRadius:
                                                      BorderRadius.circular(3),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      Positioned(
                                        right: 8,
                                        bottom: 8,
                                        child: Container(
                                          height: 24,
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                          ),
                                          decoration: BoxDecoration(
                                            color: HeyLaneColors.nightDeep
                                                .withValues(alpha: 0.68),
                                            borderRadius: BorderRadius.circular(
                                              999,
                                            ),
                                          ),
                                          child: Center(
                                            child: Text(
                                              '${photos.length} ${photos.length == 1 ? 'photo' : 'photos'}',
                                              style:
                                                  HeyLaneType.caption(
                                                    color: HeyLaneColors.white,
                                                  ).copyWith(
                                                    fontWeight: FontWeight.w600,
                                                    fontSize: 11,
                                                  ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                          ),
                        ),

                        const SizedBox(height: HeyLaneSpacing.s3),

                        // Quick facts chips (Distance & Offer / Category)
                        Row(
                          children: [
                            if (place.walkTime.isNotEmpty)
                              Container(
                                height: 32,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                ),
                                decoration: BoxDecoration(
                                  color: isNight
                                      ? HeyLaneColors.nightSoft
                                      : HeyLaneColors.paper,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Row(
                                  children: [
                                    HeyLaneIcon(
                                      HeyLaneIconName.catRide,
                                      size: 16,
                                      color: context.heyLane.text,
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      place.walkTime,
                                      style: HeyLaneType.caption(
                                        color: context.heyLane.text,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            if (place.walkTime.isNotEmpty)
                              const SizedBox(width: 8),
                            Flexible(
                              child: Container(
                                height: 32,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                ),
                                decoration: BoxDecoration(
                                  color: HeyLaneColors.goldTint,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const HeyLaneIcon(
                                      HeyLaneIconName.tabPasses,
                                      size: 16,
                                      color: HeyLaneColors.goldInk,
                                    ),
                                    const SizedBox(width: 6),
                                    Flexible(
                                      child: Text(
                                        wallet != null
                                            ? _passLabel(wallet)
                                            : (place.offerText?.isNotEmpty ==
                                                      true
                                                  ? place.offerText!
                                                  : place.category),
                                        style: HeyLaneType.caption(
                                          color: HeyLaneColors.goldInk,
                                        ).copyWith(fontWeight: FontWeight.w700),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(height: HeyLaneSpacing.s4),

                        // Actions: Message (emerald), Go, Save
                        Row(
                          children: [
                            Expanded(
                              flex: 3,
                              child: SizedBox(
                                height: 52,
                                child: ElevatedButton.icon(
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: HeyLaneColors.emerald,
                                    foregroundColor: HeyLaneColors.white,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(16),
                                    ),
                                    elevation: 0,
                                  ),
                                  onPressed: () async {
                                    final bizId = place.businessId.isNotEmpty
                                        ? place.businessId
                                        : place.id;
                                    final chatSvc = ref.read(
                                      chatServiceProvider,
                                    );
                                    if (chatSvc != null) {
                                      try {
                                        final chatId = await chatSvc
                                            .getOrCreateChat(
                                              businessId: bizId,
                                              businessName: place.name,
                                            );
                                        if (context.mounted) {
                                          Navigator.of(
                                            context,
                                            rootNavigator: true,
                                          ).push(
                                            MaterialPageRoute(
                                              fullscreenDialog: true,
                                              builder: (_) => ChatThreadScreen(
                                                chatId: chatId,
                                                placeName: place.name,
                                              ),
                                            ),
                                          );
                                        }
                                        return;
                                      } catch (_) {}
                                    }
                                    if (context.mounted) {
                                      Navigator.of(context).pushNamed('/chat');
                                    }
                                  },
                                  icon: const HeyLaneIcon(
                                    HeyLaneIconName.tabChat,
                                    size: 20,
                                    color: HeyLaneColors.white,
                                  ),
                                  label: Text(
                                    context.tr('Message'),
                                    style: HeyLaneType.label(
                                      color: HeyLaneColors.white,
                                    ).copyWith(fontSize: 15),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              flex: 2,
                              child: SizedBox(
                                height: 52,
                                child: OutlinedButton.icon(
                                  style: OutlinedButton.styleFrom(
                                    backgroundColor:
                                        _savedPlaceIds.contains(place.id)
                                        ? context.heyLane.selection
                                        : (isNight
                                              ? HeyLaneColors.nightSoft
                                              : HeyLaneColors.paper),
                                    foregroundColor: isNight
                                        ? HeyLaneColors.textOnDark
                                        : HeyLaneColors.ink,
                                    side: BorderSide(
                                      color: _savedPlaceIds.contains(place.id)
                                          ? HeyLaneColors.emerald
                                          : (isNight
                                                ? HeyLaneColors.hairlineOnDark
                                                : HeyLaneColors.hairline),
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(16),
                                    ),
                                  ),
                                  onPressed: () => _toggleSavePlace(place),
                                  icon: HeyLaneIcon(
                                    HeyLaneIconName.uiBookmark,
                                    size: 18,
                                    color: context.heyLane.text,
                                  ),
                                  label: Text(
                                    _savedPlaceIds.contains(place.id)
                                        ? context.tr('Saved')
                                        : context.tr('Save'),
                                    style: HeyLaneType.caption(
                                      color: context.heyLane.text,
                                    ).copyWith(fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(height: HeyLaneSpacing.s4),

                        // Business Description / Admin Profile Card (tap to open full profile)
                        GestureDetector(
                          onTap: _expandSheetToProfile,
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: isNight
                                  ? HeyLaneColors.nightSoft
                                  : HeyLaneColors.paper,
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(
                                color: isNight
                                    ? HeyLaneColors.hairlineOnDark
                                    : HeyLaneColors.hairline,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  (place.description != null &&
                                          place.description!.trim().isNotEmpty)
                                      ? place.description!.trim()
                                      : (place.friendQuote.trim().isNotEmpty
                                            ? place.friendQuote.trim()
                                            : context.tr(
                                                "Tap to view full {0} profile, offerings & live details.",
                                                {'0': place.name},
                                              )),
                                  style: HeyLaneType.body(
                                    color: isNight
                                        ? HeyLaneColors.textOnDark
                                        : HeyLaneColors.ink,
                                  ),
                                  maxLines: 3,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  context.tr('Open Full Profile →'),
                                  style: HeyLaneType.caption(
                                    color: context.heyLane.accent,
                                  ).copyWith(fontWeight: FontWeight.w700),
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
      ),
    );
  }

  Widget _buildCircleButton({
    required HeyLaneIconName icon,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: context.heyLane.background,
          border: Border.all(color: context.heyLane.border),
        ),
        child: Center(
          child: HeyLaneIcon(icon, size: 18, color: context.heyLane.text),
        ),
      ),
    );
  }
}
