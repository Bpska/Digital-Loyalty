import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_map_pin.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/screens/search/search_screen.dart';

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
  final String openStatus;
  final String social;
  final String pointsText;
  final double pointsProgress;
  final bool hasPass;
  final String? friendBadge;
  final String imageUrl;
  final String? secondaryImageUrl;
  final List<String> coverPhotos;
  final String? description;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? address;
  final String walkTime;
  final String friendQuote;
  final String friendQuoteAuthor;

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
    required this.openStatus,
    required this.social,
    required this.pointsText,
    required this.pointsProgress,
    this.hasPass = false,
    this.friendBadge,
    required this.imageUrl,
    this.secondaryImageUrl,
    this.coverPhotos = const [],
    this.description,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.address,
    required this.walkTime,
    required this.friendQuote,
    required this.friendQuoteAuthor,
  });
}

/// LaneMapsScreen - The primary map exploration interface.
/// Features:
/// 1. Muted custom basemap with OpenFreeMap vector / raster tiles with Day / Night support.
/// 2. Custom native markers (Puck with heading cone, Category badge pins, Selected pill, Clusters).
/// 3. Top glass search bar + profile avatar + horizontal scrollable filter chips.
/// 4. Map controls (Layers, Locate) & 'List · N places' button.
/// 5. Horizontal snapping photo card carousel (304x118) synced bidirectionally with map pins.
/// 6. Selected place mid-sheet with route polyline, action buttons (Message, Go, Save) and friend recommendation.
/// 7. Attribution '© OpenStreetMap contributors' positioned above cards.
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
  late final MapController _mapController;
  late final PageController _cardPageController;

  // A broad browsing view is not presented as the user's position.
  LatLng _userLocation = const LatLng(20.5937, 78.9629);
  LatLng _initialCenter = const LatLng(20.5937, 78.9629);
  double _initialZoom = 4.5;
  bool _hasUserLocation = false;
  int _placesRevision = 0;

  double _currentZoom = 4.5;
  String _selectedChip = 'Open now';
  MapPlaceItem? _selectedPlace;
  bool _isNightMode = false;
  int _activeCardIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _mapController = MapController();
    _cardPageController = PageController(viewportFraction: 0.82);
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
      _loadNearbyPlaces();
    });
  }

  void _syncUserLocation(UserLocationState next) {
    final location = next.location;
    setState(() {
      _hasUserLocation = location != null;
      _selectedPlace = null;
      if (location != null) {
        _userLocation = LatLng(location.latitude, location.longitude);
        _currentZoom = 15;
      }
    });
    if (location != null) _mapController.move(_userLocation, _currentZoom);
    _loadNearbyPlaces();
  }

  /// Loads real merchant branches from the backend (`/customer/nearby-branches`)
  /// around the current map centre and maps them into [MapPlaceItem] markers.
  Future<void> _loadNearbyPlaces() async {
    final revision = ++_placesRevision;
    try {
      final snapshot = await ref
          .read(nearbyRepositoryProvider)
          .load(
            latitude: _hasUserLocation ? _userLocation.latitude : null,
            longitude: _hasUserLocation ? _userLocation.longitude : null,
          );
      if (!mounted || revision != _placesRevision) return;
      final mapped = snapshot.branches.map(_toMapPlaceItem).toList();
      setState(() => _places = mapped);
    } catch (_) {
      // Clear places on failure
      if (mounted && revision == _placesRevision) setState(() => _places = []);
    }
  }

  static String _categoryKeyFor(String? category) {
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

  MapPlaceItem _toMapPlaceItem(NearbyBranch b) {
    final computedKm = !_hasUserLocation
        ? null
        : b.distanceKm ??
              (Geolocator.distanceBetween(
                    _userLocation.latitude,
                    _userLocation.longitude,
                    b.latitude,
                    b.longitude,
                  ) /
                  1000.0);
    final distance = computedKm == null
        ? 'Distance unavailable'
        : computedKm < 1
        ? '${(computedKm * 1000).round()} m'
        : '${computedKm.toStringAsFixed(1)} km';
    final catKey = _categoryKeyFor(b.category);
    final fallbackImg = _fallbackImageFor(catKey);

    final String img = (b.coverUrl != null && b.coverUrl!.isNotEmpty)
        ? b.coverUrl!
        : (b.coverPhotos.isNotEmpty
              ? b.coverPhotos.first
              : ((b.logoUrl != null && b.logoUrl!.isNotEmpty)
                    ? b.logoUrl!
                    : fallbackImg));

    return MapPlaceItem(
      id: b.id,
      businessId: b.businessId,
      branchId: b.id,
      businessType: b.category,
      phone: b.phone,
      name: b.businessName.isNotEmpty ? b.businessName : b.branchName,
      category: b.category ?? 'Place',
      categoryKey: catKey,
      point: LatLng(b.latitude, b.longitude),
      distance: distance,
      openStatus: 'Open',
      social: b.address,
      pointsText: '',
      pointsProgress: 0,
      hasPass: false,
      imageUrl: img,
      secondaryImageUrl: b.coverPhotos.length > 1 ? b.coverPhotos[1] : '',
      coverPhotos: b.coverPhotos.isNotEmpty
          ? b.coverPhotos
          : (img.isNotEmpty ? [img] : const []),
      description: b.description ?? b.tagline,
      offerPrice: b.offerPrice,
      offerText: b.offerText,
      openingHours: b.openingHours,
      address: b.address,
      walkTime: distance,
      friendQuote: b.featuredQuote ?? '',
      friendQuoteAuthor: '',
    );
  }

  /// Public method to update the filter chip dynamically
  void setFilterCategory(String category) {
    if (mounted) {
      setState(() {
        _selectedChip = category;
        _selectedPlace = null;
      });
    }
  }

  // Filter chips
  final List<Map<String, dynamic>> _filterChips = [
    {'label': 'Open now', 'icon': HeyLaneIconName.uiClock},
    {'label': "Circle's picks", 'icon': HeyLaneIconName.uiShare},
    {'label': 'My passes', 'icon': HeyLaneIconName.tabPasses},
    {'label': 'Cafés', 'icon': HeyLaneIconName.catCafe},
    {'label': 'Salons', 'icon': HeyLaneIconName.catSalon},
    {'label': 'Restaurants', 'icon': HeyLaneIconName.catRestaurant},
  ];

  // Places list — populated dynamically from the backend
  List<MapPlaceItem> _places = [];
  final Set<String> _savedPlaceIds = {};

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
    _mapController.dispose();
    _cardPageController.dispose();
    super.dispose();
  }

  void _onPinTapped(MapPlaceItem place) {
    setState(() {
      _selectedPlace = place;
    });

    final index = _places.indexWhere((p) => p.id == place.id);
    if (index != -1 && _cardPageController.hasClients) {
      _cardPageController.animateToPage(
        index,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
      );
    }

    // Ease camera so pin sits ~30% from the top
    _mapController.move(
      LatLng(place.point.latitude + 0.0022, place.point.longitude),
      16.0,
    );
  }

  void _onCardSwiped(int index) {
    if (index >= 0 && index < _places.length) {
      final place = _places[index];
      setState(() {
        _activeCardIndex = index;
        if (_selectedPlace != null) {
          _selectedPlace = place;
        }
      });
      _mapController.move(place.point, _currentZoom);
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
              'Could not find your location. Please try again.',
        ),
      ),
    );
  }

  void _openPlacePage(MapPlaceItem place) {
    final area = (place.address != null && place.address!.trim().isNotEmpty)
        ? place.address!.trim()
        : 'LIVE';
    Navigator.of(context).pushNamed(
      '/place',
      arguments: {
        'businessId': place.businessId.isNotEmpty ? place.businessId : place.id,
        'branchId': place.branchId.isNotEmpty ? place.branchId : place.id,
        'businessType': place.businessType ?? place.category,
        'category': place.category,
        'phone': place.phone,
        'placeName': place.name,
        'categoryEyebrow':
            '${place.category.toUpperCase()} · ${area.toUpperCase()}',
        'heroImageUrl': place.imageUrl,
        'coverPhotos': place.coverPhotos,
        'description': place.description,
        'featuredQuote': place.friendQuote,
        'offerPrice': place.offerPrice,
        'offerText': place.offerText,
        'openingHours': place.openingHours,
        'address': place.address,
      },
    );
  }

  void _openSearchScreen() {
    Navigator.of(
      context,
    ).push(MaterialPageRoute(builder: (_) => const SearchScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final isNight =
        _isNightMode || Theme.of(context).brightness == Brightness.dark;
    final topPadding = MediaQuery.of(context).padding.top;
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    final tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    return Scaffold(
      backgroundColor: isNight ? HeyLaneColors.nightDeep : HeyLaneColors.paper,
      body: Stack(
        children: [
          // 1. MAP LAYER
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: _initialCenter,
              initialZoom: _initialZoom,
              minZoom: 3.5,
              maxZoom: 18.0,
              onPositionChanged: (pos, hasGesture) {
                if ((pos.zoom - _currentZoom).abs() > 0.4) {
                  setState(() {
                    _currentZoom = pos.zoom;
                  });
                }
              },
              onTap: (tapPosition, point) {
                if (_selectedPlace != null) {
                  setState(() {
                    _selectedPlace = null;
                  });
                }
              },
            ),
            children: [
              // Muted Basemap Layer
              TileLayer(
                urlTemplate: tileUrl,
                userAgentPackageName: 'com.heylane.customer',
                tileBuilder: (context, tileWidget, tile) {
                  return ColorFiltered(
                    colorFilter: isNight
                        ? const ColorFilter.matrix([
                            0.2,
                            0.4,
                            0.1,
                            0,
                            -35,
                            0.2,
                            0.4,
                            0.1,
                            0,
                            -35,
                            0.2,
                            0.4,
                            0.1,
                            0,
                            -30,
                            0,
                            0,
                            0,
                            1,
                            0,
                          ])
                        : const ColorFilter.matrix([
                            0.92,
                            0.04,
                            0.04,
                            0,
                            10,
                            0.04,
                            0.90,
                            0.04,
                            0,
                            10,
                            0.04,
                            0.04,
                            0.86,
                            0,
                            8,
                            0,
                            0,
                            0,
                            1,
                            0,
                          ]),
                    child: tileWidget,
                  );
                },
              ),

              // Walking route polyline when place is selected
              if (_selectedPlace != null && _hasUserLocation)
                PolylineLayer(
                  polylines: [
                    // Outer white glow line
                    Polyline(
                      points: [
                        _userLocation,
                        LatLng(
                          (_userLocation.latitude +
                                      _selectedPlace!.point.latitude) /
                                  2 +
                              0.0004,
                          _userLocation.longitude,
                        ),
                        LatLng(
                          _selectedPlace!.point.latitude,
                          _selectedPlace!.point.longitude,
                        ),
                      ],
                      strokeWidth: 8.0,
                      color: isNight
                          ? HeyLaneColors.nightSurface
                          : HeyLaneColors.white,
                    ),
                    // Inner emerald dashed polyline
                    Polyline(
                      points: [
                        _userLocation,
                        LatLng(
                          (_userLocation.latitude +
                                      _selectedPlace!.point.latitude) /
                                  2 +
                              0.0004,
                          _userLocation.longitude,
                        ),
                        LatLng(
                          _selectedPlace!.point.latitude,
                          _selectedPlace!.point.longitude,
                        ),
                      ],
                      strokeWidth: 4.0,
                      color: HeyLaneColors.emerald,
                      pattern: const StrokePattern.dotted(spacingFactor: 2.0),
                    ),
                  ],
                ),

              // Markers Layer: Native custom pins
              MarkerLayer(
                markers: [
                  // 'You' puck with heading cone
                  if (_hasUserLocation)
                    Marker(
                      point: _userLocation,
                      width: 70,
                      height: 70,
                      child: const HeyLaneMapPinWidget(
                        type: HeyLanePinType.youPuck,
                        categoryKey: 'you',
                      ),
                    ),

                  // Map place pins
                  ..._places.map((place) {
                    final isSelected = _selectedPlace?.id == place.id;
                    HeyLanePinType pinType;

                    if (isSelected) {
                      pinType = HeyLanePinType.selectedPill;
                    } else if (_currentZoom <= 13.5) {
                      pinType = HeyLanePinType.dot;
                    } else {
                      pinType = HeyLanePinType.badge;
                    }

                    return Marker(
                      point: place.point,
                      width: isSelected ? 180 : 54,
                      height: isSelected ? 68 : 58,
                      alignment: Alignment.topCenter,
                      child: HeyLaneMapPinWidget(
                        type: pinType,
                        categoryKey: place.categoryKey,
                        placeName: place.name,
                        metaText:
                            '${place.distance} · ${place.openStatus.split(' ').first}',
                        hasPointsOrPass: place.hasPass,
                        friendName: place.friendBadge,
                        isNight: isNight,
                        onTap: () => _onPinTapped(place),
                      ),
                    );
                  }),
                ],
              ),
            ],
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
                // Top Glass Search Bar
                GestureDetector(
                  onTap: _openSearchScreen,
                  child: Container(
                    height: 52,
                    padding: const EdgeInsets.symmetric(
                      horizontal: HeyLaneSpacing.s3,
                    ),
                    decoration: BoxDecoration(
                      color: isNight
                          ? HeyLaneColors.nightSurface.withValues(alpha: 0.7)
                          : HeyLaneColors.white.withValues(alpha: 0.85),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: isNight
                            ? HeyLaneColors.hairlineOnDark
                            : HeyLaneColors.hairline,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: HeyLaneColors.ink.withValues(alpha: 0.08),
                          blurRadius: 18,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        HeyLaneIcon(
                          HeyLaneIconName.uiSearch,
                          size: 22,
                          color: isNight
                              ? HeyLaneColors.ink4
                              : HeyLaneColors.ink3,
                        ),
                        const SizedBox(width: HeyLaneSpacing.s3),
                        Expanded(
                          child: Text(
                            'Search places nearby',
                            style: HeyLaneType.body(
                              color: isNight
                                  ? HeyLaneColors.ink4
                                  : HeyLaneColors.ink3,
                            ),
                          ),
                        ),
                        // Profile avatar on the right
                        GestureDetector(
                          onTap: () {
                            Navigator.of(context).pushNamed('/profile');
                          },
                          child: HeyLaneAvatar(
                            name:
                                ref
                                    .watch(sessionControllerProvider)
                                    .value
                                    ?.user
                                    .name ??
                                'User',
                            size: 38,
                          ),
                        ),
                      ],
                    ),
                  ),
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
                      final isSelected = chip['label'] == _selectedChip;

                      return GestureDetector(
                        onTap: () {
                          setState(() {
                            _selectedChip = chip['label'] as String;
                          });
                        },
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          height: 40,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? (isNight
                                      ? HeyLaneColors.gold
                                      : HeyLaneColors.night)
                                : (isNight
                                      ? HeyLaneColors.nightSurface.withValues(
                                          alpha: 0.75,
                                        )
                                      : HeyLaneColors.white.withValues(
                                          alpha: 0.85,
                                        )),
                            borderRadius: HeyLaneRadius.borderFull,
                            border: Border.all(
                              color: isSelected
                                  ? Colors.transparent
                                  : (isNight
                                        ? HeyLaneColors.hairlineOnDark
                                        : HeyLaneColors.hairline),
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: HeyLaneColors.ink.withValues(
                                  alpha: 0.06,
                                ),
                                blurRadius: 12,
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
                      );
                    },
                  ),
                ),
              ],
            ),
          ),

          // 4. MAP CONTROLS & ATTRIBUTION (Positioned above carousel / sheet)
          Positioned(
            right: HeyLaneSpacing.screenMargin,
            bottom: bottomPadding + 190,
            child: Column(
              children: [
                // Day / Night Toggle button
                _buildCircleMapControl(
                  icon: isNight
                      ? HeyLaneIconName.uiClock
                      : HeyLaneIconName.uiLayers,
                  onTap: () {
                    setState(() {
                      _isNightMode = !_isNightMode;
                    });
                  },
                ),
                const SizedBox(height: HeyLaneSpacing.s2),
                // Recenter / Locate Button
                _buildCircleMapControl(
                  icon: HeyLaneIconName.uiLocate,
                  color: HeyLaneColors.gold,
                  onTap: _recenterOnUser,
                ),
              ],
            ),
          ),

          // Left-side List button and OpenStreetMap Attribution
          Positioned(
            left: HeyLaneSpacing.screenMargin,
            bottom: bottomPadding + 190,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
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
                    '© OpenStreetMap contributors',
                    style: HeyLaneType.caption(
                      color: isNight ? HeyLaneColors.ink4 : HeyLaneColors.ink3,
                    ).copyWith(fontSize: 10.5),
                  ),
                ),
                const SizedBox(height: HeyLaneSpacing.s2),
                // 'List · N places' glass pill
                GestureDetector(
                  onTap: () {
                    _openSearchScreen();
                  },
                  child: Container(
                    height: 40,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: isNight
                          ? HeyLaneColors.nightSurface.withValues(alpha: 0.8)
                          : HeyLaneColors.white.withValues(alpha: 0.9),
                      borderRadius: HeyLaneRadius.borderFull,
                      border: Border.all(
                        color: isNight
                            ? HeyLaneColors.hairlineOnDark
                            : HeyLaneColors.hairline,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: HeyLaneColors.ink.withValues(alpha: 0.12),
                          blurRadius: 16,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const HeyLaneIcon(
                          HeyLaneIconName.uiList,
                          size: 16,
                          color: HeyLaneColors.ink,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'List · ${_places.length} places',
                          style: HeyLaneType.caption(
                            color: HeyLaneColors.ink,
                          ).copyWith(fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // 5. BOTTOM PHOTO CARD CAROUSEL (Explore mode)
          if (_selectedPlace == null && _places.isNotEmpty)
            Positioned(
              left: 0,
              right: 0,
              bottom:
                  bottomPadding +
                  64 +
                  20 +
                  12, // 12px above floating glass tab bar
              height: 118,
              child: PageView.builder(
                controller: _cardPageController,
                itemCount: _places.length,
                onPageChanged: _onCardSwiped,
                itemBuilder: (context, index) {
                  final place = _places[index];
                  final isCardActive = _activeCardIndex == index;

                  return GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      _onPinTapped(place);
                    },
                    onDoubleTap: () => _openPlacePage(place),
                    child: Container(
                      margin: const EdgeInsets.symmetric(horizontal: 6),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isNight
                            ? HeyLaneColors.nightSurface
                            : HeyLaneColors.white,
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(
                          color: isCardActive
                              ? HeyLaneColors.gold
                              : (isNight
                                    ? HeyLaneColors.hairlineOnDark
                                    : HeyLaneColors.hairline),
                          width: isCardActive ? 2 : 1,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: HeyLaneColors.night.withValues(alpha: 0.20),
                            blurRadius: 30,
                            offset: const Offset(0, 12),
                          ),
                        ],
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
                                    color: HeyLaneColors.white,
                                    borderRadius: BorderRadius.circular(9),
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
                              crossAxisAlignment: CrossAxisAlignment.start,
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
                                    const HeyLaneIcon(
                                      HeyLaneIconName.uiBookmark,
                                      size: 18,
                                      color: HeyLaneColors.ink3,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '${place.category} · ${place.distance} · ${place.openStatus}',
                                  style: HeyLaneType.caption(
                                    color: HeyLaneColors.openGreen,
                                  ).copyWith(fontWeight: FontWeight.w600),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    HeyLaneAvatar(
                                      name: place.friendBadge ?? 'AR',
                                      size: 18,
                                    ),
                                    const SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        place.social,
                                        style: HeyLaneType.caption(
                                          color: HeyLaneColors.ink3,
                                        ).copyWith(fontSize: 11),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                                const Spacer(),
                                // Points progress bar
                                Row(
                                  children: [
                                    Expanded(
                                      child: ClipRRect(
                                        borderRadius: BorderRadius.circular(
                                          999,
                                        ),
                                        child: LinearProgressIndicator(
                                          value: place.pointsProgress,
                                          backgroundColor: isNight
                                              ? HeyLaneColors.nightSoft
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
                                      place.pointsText,
                                      style:
                                          HeyLaneType.caption(
                                            color: isNight
                                                ? HeyLaneColors.textOnDark
                                                : HeyLaneColors.ink,
                                          ).copyWith(
                                            fontWeight: FontWeight.w600,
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

          // 6. PLACE SELECTED MID-SHEET (Mid Detent top: 372px)
          if (_selectedPlace != null)
            _buildSelectedPlaceSheet(
              place: _selectedPlace!,
              isNight: isNight,
              bottomPadding: bottomPadding,
            ),
        ],
      ),
    );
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
          color: HeyLaneColors.white.withValues(alpha: 0.85),
          border: Border.all(color: HeyLaneColors.hairline),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.14),
              blurRadius: 18,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Center(
          child: HeyLaneIcon(icon, size: 20, color: color ?? HeyLaneColors.ink),
        ),
      ),
    );
  }

  Widget _buildSelectedPlaceSheet({
    required MapPlaceItem place,
    required bool isNight,
    required double bottomPadding,
  }) {
    return Positioned(
      left: 0,
      right: 0,
      top: 372,
      bottom: 0,
      child: Container(
        padding: EdgeInsets.fromLTRB(
          HeyLaneSpacing.screenMargin,
          8,
          HeyLaneSpacing.screenMargin,
          bottomPadding + 96, // Clear the floating tab bar
        ),
        decoration: BoxDecoration(
          color: isNight ? HeyLaneColors.nightSurface : HeyLaneColors.white,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.24),
              blurRadius: 32,
              offset: const Offset(0, -12),
            ),
          ],
        ),
        child: ListView(
          padding: EdgeInsets.zero,
          physics: const BouncingScrollPhysics(),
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

            // Two Photos preview with photo count badge
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => _openPlacePage(place),
              child: SizedBox(
                height: 124,
                child: Stack(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: HeyLaneNetworkImage(
                            url: place.imageUrl,
                            height: 124,
                            fit: BoxFit.cover,
                            borderRadius: BorderRadius.circular(18),
                            fallbackIcon: HeyLaneIconName.uiPlace,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 1,
                          child: HeyLaneNetworkImage(
                            url: place.secondaryImageUrl ?? place.imageUrl,
                            height: 124,
                            fit: BoxFit.cover,
                            borderRadius: BorderRadius.circular(18),
                            fallbackIcon: HeyLaneIconName.uiCamera,
                          ),
                        ),
                      ],
                    ),
                    Positioned(
                      right: 8,
                      bottom: 8,
                      child: Container(
                        height: 24,
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.nightDeep.withValues(
                            alpha: 0.68,
                          ),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Center(
                          child: Text(
                            '${place.coverPhotos.length} ${place.coverPhotos.length == 1 ? 'photo' : 'photos'}',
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

            // Title, area, open status, Share and Close buttons
            Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => _openPlacePage(place),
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
                        const SizedBox(height: 2),
                        Text(
                          '${place.category}${place.address != null && place.address!.isNotEmpty ? ' · ${place.address}' : ''} · ${place.openStatus}',
                          style: HeyLaneType.caption(
                            color: HeyLaneColors.openGreen,
                          ).copyWith(fontWeight: FontWeight.w600),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ),
                // Share button
                _buildCircleButton(
                  icon: HeyLaneIconName.uiShare,
                  onTap: () {
                    SharePlus.instance.share(
                      ShareParams(
                        text:
                            '${place.name} (${place.category})${place.address != null && place.address!.isNotEmpty ? ' — ${place.address}' : ''}',
                      ),
                    );
                  },
                ),
                const SizedBox(width: 8),
                // Close button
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

            // Quick facts chips (Distance & Offer / Category)
            Row(
              children: [
                if (place.walkTime.isNotEmpty)
                  Container(
                    height: 32,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: isNight
                          ? HeyLaneColors.nightSoft
                          : HeyLaneColors.paper,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      children: [
                        const HeyLaneIcon(
                          HeyLaneIconName.catRide,
                          size: 16,
                          color: HeyLaneColors.ink,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          place.walkTime,
                          style: HeyLaneType.caption(color: HeyLaneColors.ink),
                        ),
                      ],
                    ),
                  ),
                if (place.walkTime.isNotEmpty) const SizedBox(width: 8),
                Flexible(
                  child: Container(
                    height: 32,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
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
                            place.pointsText.isNotEmpty
                                ? place.pointsText
                                : (place.offerText?.isNotEmpty == true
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
                        final chatSvc = ref.read(chatServiceProvider);
                        if (chatSvc != null) {
                          try {
                            final chatId = await chatSvc.getOrCreateChat(
                              businessId: bizId,
                              businessName: place.name,
                            );
                            if (context.mounted) {
                              Navigator.of(context, rootNavigator: true).push(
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
                        'Message',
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
                        backgroundColor: isNight
                            ? HeyLaneColors.nightSoft
                            : HeyLaneColors.paper,
                        foregroundColor: isNight
                            ? HeyLaneColors.textOnDark
                            : HeyLaneColors.ink,
                        side: BorderSide(
                          color: isNight
                              ? HeyLaneColors.hairlineOnDark
                              : HeyLaneColors.hairline,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      onPressed: () async {
                        final uri = Uri.parse(
                          'https://www.google.com/maps/dir/?api=1&destination=${place.point.latitude},${place.point.longitude}',
                        );
                        await launchUrl(
                          uri,
                          mode: LaunchMode.externalApplication,
                        );
                      },
                      icon: const HeyLaneIcon(
                        HeyLaneIconName.uiDirections,
                        size: 18,
                        color: HeyLaneColors.ink,
                      ),
                      label: Text(
                        'Go',
                        style: HeyLaneType.caption(
                          color: HeyLaneColors.ink,
                        ).copyWith(fontWeight: FontWeight.w600),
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
                        backgroundColor: _savedPlaceIds.contains(place.id)
                            ? HeyLaneColors.emeraldTint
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
                      onPressed: () {
                        setState(() {
                          if (_savedPlaceIds.contains(place.id)) {
                            _savedPlaceIds.remove(place.id);
                          } else {
                            _savedPlaceIds.add(place.id);
                          }
                        });
                      },
                      icon: const HeyLaneIcon(
                        HeyLaneIconName.uiBookmark,
                        size: 18,
                        color: HeyLaneColors.ink,
                      ),
                      label: Text(
                        _savedPlaceIds.contains(place.id) ? 'Saved' : 'Save',
                        style: HeyLaneType.caption(
                          color: HeyLaneColors.ink,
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
              onTap: () => _openPlacePage(place),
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
                                : 'Tap to view full ${place.name} profile, offerings & live details.'),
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
                      'Open Full Profile →',
                      style: HeyLaneType.caption(
                        color: HeyLaneColors.emerald,
                      ).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
              ),
            ),
          ],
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
          color: HeyLaneColors.paper,
          border: Border.all(color: HeyLaneColors.hairline),
        ),
        child: Center(
          child: HeyLaneIcon(icon, size: 18, color: HeyLaneColors.ink),
        ),
      ),
    );
  }
}
