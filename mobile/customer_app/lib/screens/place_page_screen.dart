import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:async';
import 'package:flutter/material.dart';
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
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/cafe_dining_suite.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_suite.dart';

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
  final List<String> coverPhotos;
  final String? description;
  final String? featuredQuote;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? address;
  final int points;
  final int pointsNeeded;
  final bool showMenuFlag; // Feature flag for "People order" section (default: false per spec)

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
    this.coverPhotos = const [],
    this.description,
    this.featuredQuote,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.address,
    this.points = 0,
    this.pointsNeeded = 1000,
    this.showMenuFlag = false, // Proposed feature behind flag
  });

  @override
  ConsumerState<PlacePageScreen> createState() => _PlacePageScreenState();
}

class _PlacePageScreenState extends ConsumerState<PlacePageScreen> {
  bool get isHotelOrStay {
    final bType = (widget.businessType ?? '').toUpperCase();
    final cat = '${widget.categoryEyebrow} ${widget.category ?? ''} ${widget.placeName}'.toLowerCase();
    return bType == 'HOTEL' ||
        bType == 'STAY' ||
        cat.contains('hotel') ||
        cat.contains('stay') ||
        cat.contains('resort') ||
        cat.contains('lodge') ||
        cat.contains('inn') ||
        cat.contains('suites');
  }

  bool get isCafeOrDining {
    if (isHotelOrStay) return false;
    final bType = (widget.businessType ?? '').toUpperCase();
    final cat = '${widget.categoryEyebrow} ${widget.category ?? ''} ${widget.placeName}'.toLowerCase();
    return bType == 'CAFE' ||
        bType == 'RESTAURANT' ||
        cat.contains('caf') ||
        cat.contains('coffee') ||
        cat.contains('restaurant') ||
        cat.contains('food') ||
        cat.contains('dining') ||
        cat.contains('bakery') ||
        cat.contains('eatery') ||
        cat.contains('roastery');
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
      return List.generate(4, (index) => 'asset:assets/cafe/banner-${index + 1}.png');
    }
    return const [];
  }

  String get _effectiveAddress {
    final pAddr = _profileData?['address']?.toString().trim() ?? '';
    if (pAddr.isNotEmpty) return pAddr;
    if (widget.address != null && widget.address!.trim().isNotEmpty) {
      return widget.address!.trim();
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
    if (v is num) return v.toDouble();
    return double.tryParse(v?.toString() ?? '');
  }

  double? get _effectiveLng {
    final v = _profileData?['longitude'];
    if (v is num) return v.toDouble();
    return double.tryParse(v?.toString() ?? '');
  }

  @override
  void initState() {
    super.initState();
    _photoPageController = PageController();
    _loadFavoriteState();
    _loadPlaceProfile();
    _heroAutoSlideTimer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (!mounted || !_photoPageController.hasClients) return;
      final count = _resolvedPhotos.length;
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
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = 'fav_place_${widget.businessId ?? widget.branchId ?? widget.placeName}';
      final saved = prefs.getBool(key) ?? false;
      if (mounted) setState(() => _isSaved = saved);
    } catch (_) {}
  }

  Future<void> _toggleFavorite() async {
    final next = !_isSaved;
    setState(() => _isSaved = next);
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = 'fav_place_${widget.businessId ?? widget.branchId ?? widget.placeName}';
      await prefs.setBool(key, next);
    } catch (_) {}
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(next ? context.tr("Added {0} to favorites", {'0': widget.placeName}) : context.tr('Removed from favorites')),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  Future<void> _sharePlace() async {
    final text = '${widget.placeName}\n$_effectiveAddress${_effectiveAbout.isNotEmpty ? '\n\n$_effectiveAbout' : ''}';
    await SharePlus.instance.share(ShareParams(text: text));
  }

  Future<void> _openDirections() async {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    final uri = (lat != null && lng != null)
        ? Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng')
        : Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${widget.placeName} $_effectiveAddress')}');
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

  Future<void> _computeLiveDistance() async {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    if (lat == null || lng == null) return;
    try {
      final perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) return;
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 5),
        ),
      );
      final meters = Geolocator.distanceBetween(pos.latitude, pos.longitude, lat, lng);
      final label = meters < 1000
          ? context.tr("{0} m away", {'0': meters.round()})
          : context.tr("{0} km away", {'0': (meters / 1000).toStringAsFixed(1)});
      if (mounted) setState(() => _distanceLabel = label);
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

  void _openSelectRooms() {
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        builder: (_) => HotelRoomsSelectionScreen(
          businessId: widget.businessId ?? '',
          branchId: widget.branchId,
          propertyName: widget.placeName,
          address: _effectiveAddress,
          phone: widget.phone,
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

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: Stack(
        children: [
          // Main Scrollable Content
          _buildPlaceScroll(
            // Bottom padding to clear: Dock (64) + gap (12) + TabBar (64) + safe area + margin
            bottomPadding: bottomInset + 180,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // a) HERO SECTION (500pt photo with glass buttons, eyebrow, title, photo dots)
                if (!isCafeOrDining) _buildHero(context),

                // b) QUICK-FACTS STRIP (Raised card, 76 tall, overlaps hero by 36px)
                _buildQuickFactsStrip(overlap: !isCafeOrDining),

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
    if (isCafeOrDining) {
      return FixedHeroSheet(
        hero: _buildHero(context),
        heroHeight: 500,
        bottomPadding: bottomPadding,
        child: child,
      );
    }
    return SingleChildScrollView(
      padding: EdgeInsets.only(bottom: bottomPadding), child: child,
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
            top: 59,
            left: 16,
            right: 16,
            child: Row(
              children: [
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiBack,
                  onTap: () => Navigator.of(context).maybePop(),
                ),
                const Spacer(),
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiShare,
                  onTap: _sharePlace,
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: _toggleFavorite,
                  child: Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.22),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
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
                  height: 28,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.18),
                    borderRadius: HeyLaneRadius.borderFull,
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.catCafe, size: 16, color: HeyLaneColors.gold),
                      const SizedBox(width: 6),
                      Text(
                        widget.categoryEyebrow,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.7,
                          color: HeyLaneColors.white,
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
                            style: HeyLaneType.bodyS(color: Colors.white.withValues(alpha: 0.88)),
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
                                color: isSelected ? HeyLaneColors.white : Colors.white.withValues(alpha: 0.45),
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
          color: Colors.white.withValues(alpha: 0.22),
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
  Widget _buildQuickFactsStrip({bool overlap = true}) {
    return Transform.translate(
      offset: Offset(0, overlap ? -36 : 0),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 20),
        height: 76,
        decoration: BoxDecoration(
          color: HeyLaneColors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: HeyLaneColors.hairline),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.14),
              blurRadius: 32,
              offset: const Offset(0, 14),
            ),
          ],
        ),
        child: Row(
        children: [
          // Column 1: Live distance
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.catRide, size: 16, color: HeyLaneColors.ink),
                    const SizedBox(width: 4),
                    Text(
                      _distanceLabel ?? context.tr('Directions'),
                      style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 15, fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  _distanceLabel != null ? context.tr('from you') : context.tr('Tap map'),
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                ),
              ],
            ),
          ),
          Container(width: 1, height: 40, color: HeyLaneColors.hairline),

          // Column 2: Open status
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(
                        color: HeyLaneColors.openGreen,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(context.tr('Open'), style: HeyLaneType.label(color: HeyLaneColors.openGreen).copyWith(fontSize: 16, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  (_profileData?['openingHours']?.toString().trim().isNotEmpty == true)
                      ? _profileData!['openingHours'].toString().trim()
                      : ((widget.openingHours != null && widget.openingHours!.trim().isNotEmpty)
                          ? widget.openingHours!.trim()
                          : context.tr('See hours')),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                ),
              ],
            ),
          ),
          Container(width: 1, height: 40, color: HeyLaneColors.hairline),

          // Column 3: Your points
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.tabPasses, size: 16, color: HeyLaneColors.gold),
                    const SizedBox(width: 4),
                    Text('${widget.points}', style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 2),
                Text(context.tr('your points'), style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
              ],
            ),
          ),
        ],
      ),
    ),
    );
  }

  // FRIEND PULL-QUOTE & VISITS
  Widget _buildFriendQuoteSection(BuildContext context) {
    final quote = widget.featuredQuote?.trim();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.description != null && widget.description!.trim().isNotEmpty) ...[
          Text(
            widget.description!,
            style: HeyLaneType.body(color: HeyLaneColors.ink2),
          ),
          const SizedBox(height: 20),
        ],

        if (quote != null && quote.isNotEmpty) ...[
          // Giant quotation mark
          Text(
            '“',
            style: TextStyle(
              fontFamily: 'Bricolage Grotesque',
              fontWeight: FontWeight.w700,
              fontSize: 64,
              height: 0.6,
              color: HeyLaneColors.gold,
            ),
          ),
          const SizedBox(height: 8),

          // Featured quote
          Text(
            quote,
            style: HeyLaneType.quote(color: HeyLaneColors.ink),
          ),
          const SizedBox(height: 16),
        ],
      ],
    );
  }

  // YOUR PASS HERE — Live Loyalty Program (Points, Stamp Card, Coupons & Rewards)
  Widget _buildYourPassSection(BuildContext context) {
    final rawLoyalty = _profileData?['loyalty'];
    final loyalty = rawLoyalty is Map ? Map<String, dynamic>.from(rawLoyalty) : const <String, dynamic>{};
    if (loyalty.isEmpty) return const SizedBox.shrink();

    final programName = (loyalty['programName']?.toString().trim().isNotEmpty == true)
        ? loyalty['programName'].toString().trim()
        : context.tr("{0} Rewards", {'0': widget.placeName});
    final pointsPer100 = (loyalty['pointsPer100'] as num?)?.toDouble() ?? 10.0;
    final ptValue = (loyalty['redemptionValuePerPoint'] as num?)?.toDouble() ?? 0.25;
    final minRedeem = (loyalty['minRedeemPoints'] as num?)?.toInt() ?? 100;
    final maxRedeemPct = (loyalty['maxRedeemPercent'] as num?)?.toDouble() ?? 50.0;
    final userPoints = (loyalty['userPoints'] as num?)?.toInt() ?? widget.points;
    final userStamps = (loyalty['userStamps'] as num?)?.toInt() ?? 0;

    final rawStamp = loyalty['stampCard'];
    final stampCard = rawStamp is Map ? Map<String, dynamic>.from(rawStamp) : null;
    final stampEnabled = stampCard != null && stampCard['enabled'] != false;
    final stampsRequired = (stampCard?['stampsRequired'] as num?)?.toInt() ?? 6;
    final stampReward = (stampCard?['reward']?.toString().trim() ?? '');
    final stampComplete = stampEnabled && userStamps >= stampsRequired;

    final coupons = (loyalty['coupons'] is List)
        ? (loyalty['coupons'] as List).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : const <Map<String, dynamic>>[];

    final rewards = (loyalty['rewards'] is List)
        ? (loyalty['rewards'] as List).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : const <Map<String, dynamic>>[];

    final ptsRateLabel = pointsPer100 == pointsPer100.roundToDouble()
        ? context.tr("{0} pts / ₹100", {'0': pointsPer100.toInt()})
        : context.tr("{0} pts / ₹100", {'0': pointsPer100.toStringAsFixed(1)});
    final ptValLabel = ptValue == ptValue.roundToDouble()
        ? context.tr("1 pt = ₹{0}", {'0': ptValue.toInt()})
        : context.tr("1 pt = ₹{0}", {'0': ptValue.toStringAsFixed(2)});

    final benefitLine = stampEnabled && stampReward.isNotEmpty
        ? stampReward
        : (rewards.isNotEmpty
            ? context.tr("{0} ({1} pts)", {'0': rewards.first['title'], '1': rewards.first['points']})
            : '$ptsRateLabel · $ptValLabel');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(programName, style: HeyLaneType.title2()),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: HeyLaneColors.emeraldTint,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                context.tr('Loyalty active'),
                style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 1. Konark Wheel Loyalty PassCard
        Center(
          child: PassCard(
            placeName: widget.placeName,
            kind: stampEnabled ? context.tr('STAMP & POINTS PASS') : context.tr('LOYALTY PASS'),
            points: userPoints,
            pointsNeeded: minRedeem > 0 ? minRedeem : 100,
            benefit: benefitLine,
            validity: '$ptsRateLabel · $ptValLabel',
            isActive: userPoints >= (minRedeem > 0 ? minRedeem : 100) || stampComplete,
            onTap: () {
              AppShellController.selectTab(HeyLaneTab.passes);
            },
          ),
        ),
        const SizedBox(height: 12),

        // Earn & Redemption Rate Summary Strip
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            borderRadius: HeyLaneRadius.borderM,
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          child: Wrap(
            spacing: 12,
            runSpacing: 8,
            children: [
              _buildLoyaltyPill(Icons.stars_rounded, context.tr("Earn {0}", {'0': ptsRateLabel})),
              _buildLoyaltyPill(Icons.currency_rupee_rounded, ptValLabel),
              _buildLoyaltyPill(Icons.redeem_rounded, context.tr("Min {0} pts (up to {1}% off)", {'0': minRedeem, '1': maxRedeemPct.toInt()})),
            ],
          ),
        ),

        // 2. Stamp Card Progress
        if (stampEnabled) ...[
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F2C24), Color(0xFF173D32)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      context.tr('STAMP CARD'),
                      style: HeyLaneType.overline(color: HeyLaneColors.gold),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: stampComplete
                            ? HeyLaneColors.emerald
                            : Colors.white.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        stampComplete
                            ? context.tr('STAMP COMPLETE!')
                            : context.tr("{0} / {1} stamps", {'0': userStamps, '1': stampsRequired}),
                        style: HeyLaneType.caption(color: HeyLaneColors.white).copyWith(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  stampReward.isNotEmpty
                      ? context.tr("Collect {0} stamps → {1}", {'0': stampsRequired, '1': stampReward})
                      : context.tr("Collect {0} stamps to unlock your free reward", {'0': stampsRequired}),
                  style: HeyLaneType.bodyS(color: Colors.white.withValues(alpha: 0.92)).copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: List.generate(stampsRequired.clamp(1, 12), (i) {
                    final filled = i < userStamps;
                    return Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: filled
                            ? HeyLaneColors.gold
                            : Colors.white.withValues(alpha: 0.10),
                        border: Border.all(
                          color: filled
                              ? HeyLaneColors.gold
                              : Colors.white.withValues(alpha: 0.28),
                          width: 1.5,
                        ),
                      ),
                      alignment: Alignment.center,
                      child: filled
                          ? const Icon(Icons.check_rounded, size: 18, color: Color(0xFF0F2C24))
                          : Text(
                              '${i + 1}',
                              style: HeyLaneType.caption(color: Colors.white.withValues(alpha: 0.7))
                                  .copyWith(fontWeight: FontWeight.w700),
                            ),
                    );
                  }),
                ),
                if (stampComplete) ...[
                  const SizedBox(height: 12),
                  Text(
                    context.tr('Show this card at the counter to claim your reward!'),
                    style: HeyLaneType.caption(color: HeyLaneColors.gold).copyWith(fontWeight: FontWeight.w600),
                  ),
                ],
              ],
            ),
          ),
        ],

        // 3. Business Coupon Codes
        if (coupons.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(context.tr('COUPON CODES'), style: HeyLaneType.overline()),
          const SizedBox(height: 8),
          ...coupons.map((c) {
            final code = (c['code'] ?? '').toString().toUpperCase();
            final discountType = (c['discountType'] ?? 'PERCENT').toString().toUpperCase();
            final discountVal = (c['discountValue'] as num?)?.toInt() ?? 0;
            final minSpend = (c['minSpend'] as num?)?.toInt() ?? 0;
            final expiry = (c['expiry'] ?? '').toString();
            final desc = (c['desc'] ?? '').toString();
            final discountTitle = (discountType == 'PERCENT' || discountType == 'PERCENTAGE')
                ? context.tr("Flat {0}% OFF", {'0': discountVal})
                : context.tr("₹{0} OFF", {'0': discountVal});

            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: HeyLaneColors.white,
                borderRadius: HeyLaneRadius.borderM,
                border: Border.all(color: HeyLaneColors.gold.withValues(alpha: 0.55)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          discountTitle,
                          style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w800),
                        ),
                        if (desc.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(desc, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                        ],
                        const SizedBox(height: 4),
                        Text(
                          [
                            if (minSpend > 0) context.tr("Min bill ₹{0}", {'0': minSpend}),
                            if (expiry.isNotEmpty) context.tr("Valid till {0}", {'0': expiry}),
                          ].join(' · '),
                          style: HeyLaneType.caption(color: HeyLaneColors.ink4),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  InkWell(
                    onTap: () {
                      Clipboard.setData(ClipboardData(text: code));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(context.tr("Coupon \"{0}\" copied!", {'0': code}))),
                      );
                    },
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.goldTint,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: HeyLaneColors.gold),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            code,
                            style: HeyLaneType.label(color: HeyLaneColors.goldInk).copyWith(
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.6,
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Icon(Icons.copy_rounded, size: 14, color: HeyLaneColors.goldInk),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],

        // 4. Rewards Catalogue
        if (rewards.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(context.tr('REDEEMABLE REWARDS'), style: HeyLaneType.overline()),
          const SizedBox(height: 8),
          ...rewards.map((r) {
            final title = (r['title'] ?? '').toString();
            final pts = (r['points'] as num?)?.toInt() ?? 0;
            final desc = (r['desc'] ?? '').toString();
            final unlocked = userPoints >= pts;
            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: HeyLaneColors.white,
                borderRadius: HeyLaneRadius.borderM,
                border: Border.all(color: unlocked ? HeyLaneColors.emerald : HeyLaneColors.hairline),
              ),
              child: Row(
                children: [
                  Icon(
                    unlocked ? Icons.card_giftcard_rounded : Icons.lock_outline_rounded,
                    size: 20,
                    color: unlocked ? HeyLaneColors.emerald : HeyLaneColors.ink4,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: HeyLaneType.label(color: HeyLaneColors.ink)),
                        if (desc.isNotEmpty)
                          Text(desc, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: unlocked ? HeyLaneColors.emeraldTint : HeyLaneColors.paper2,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      unlocked ? context.tr("Unlocked · {0} pts", {'0': pts}) : context.tr("{0} pts", {'0': pts}),
                      style: HeyLaneType.caption(
                        color: unlocked ? HeyLaneColors.emerald : HeyLaneColors.ink3,
                      ).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ],
    );
  }

  Widget _buildLoyaltyPill(IconData icon, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 15, color: HeyLaneColors.emerald),
        const SizedBox(width: 4),
        Text(
          label,
          style: HeyLaneType.caption(color: HeyLaneColors.ink2).copyWith(fontWeight: FontWeight.w600),
        ),
      ],
    );
  }

  // PEOPLE ORDER (MENU) - FEATURE FLAGGED
  Widget _buildMenuSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('People order'), style: HeyLaneType.title2()),
            Text(context.tr('Popular items'), style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontWeight: FontWeight.w600)),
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
                Text(item['name']!, style: HeyLaneType.bodyL(color: HeyLaneColors.ink)),
                if (hasTag) ...[
                  const SizedBox(width: 8),
                  Container(
                    height: 20,
                    padding: const EdgeInsets.symmetric(horizontal: 7),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emeraldTint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Center(
                      child: Text(
                        item['tag']!,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: HeyLaneColors.emerald,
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
                            (_) => const SizedBox(
                              width: 2,
                              height: 1,
                              child: DecoratedBox(
                                decoration: BoxDecoration(color: HeyLaneColors.ink4),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
                Text(item['price']!, style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 15)),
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
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper,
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
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper,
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
          style: HeyLaneType.title2(),
        ),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          child: Text(
            about,
            style: HeyLaneType.body(color: HeyLaneColors.ink2).copyWith(height: 1.5),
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
            Text(context.tr('Highlights'), style: HeyLaneType.title2()),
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
                style: HeyLaneType.label(color: HeyLaneColors.emerald),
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
        Text(context.tr('Facilities & Amenities'), style: HeyLaneType.title2()),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: facilities.map((facility) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.check_circle_outline, size: 16, color: HeyLaneColors.emerald),
                  const SizedBox(width: 7),
                  Text(
                    facility,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w600),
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
    final commentController = TextEditingController();
    final presetTags = [
      context.tr('Great Service'),
      context.tr('Clean & Hygienic'),
      context.tr('Peaceful & Quiet'),
      context.tr('Value for Money'),
      context.tr('Cozy Aesthetics'),
      context.tr('Fast WiFi'),
    ];
    bool submitting = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: HeyLaneColors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final bottomInset = MediaQuery.of(ctx).viewInsets.bottom;
            return Padding(
              padding: EdgeInsets.fromLTRB(20, 16, 20, 24 + bottomInset),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: HeyLaneColors.hairline,
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(context.tr('Give Lane Vibe'), style: HeyLaneType.title2(color: HeyLaneColors.ink)),
                    const SizedBox(height: 4),
                    Text(
                      context.tr("Share your experience at {0}", {'0': widget.placeName}),
                      style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(5, (i) {
                        final star = i + 1;
                        final active = star <= selectedRating;
                        return IconButton(
                          onPressed: () => setModalState(() => selectedRating = star),
                          icon: Icon(
                            active ? Icons.star_rounded : Icons.star_outline_rounded,
                            size: 36,
                            color: active ? HeyLaneColors.gold : HeyLaneColors.ink3,
                          ),
                        );
                      }),
                    ),
                    const SizedBox(height: 12),
                    Text(context.tr('What stood out?'), style: HeyLaneType.label(color: HeyLaneColors.ink)),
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
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                            decoration: BoxDecoration(
                              color: active ? HeyLaneColors.emerald : HeyLaneColors.paper,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(
                                color: active ? HeyLaneColors.emerald : HeyLaneColors.hairline,
                              ),
                            ),
                            child: Text(
                              tag,
                              style: HeyLaneType.caption(
                                color: active ? Colors.white : HeyLaneColors.ink2,
                              ).copyWith(fontWeight: FontWeight.w600),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: commentController,
                      maxLines: 3,
                      decoration:  InputDecoration(
                        labelText: context.tr('Your review (Optional)'),
                        hintText: context.tr('How was the vibe, cleanliness, or service?'),
                        border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
                      ),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: HeyLaneColors.emerald,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: submitting
                            ? null
                            : () async {
                                setModalState(() => submitting = true);
                                try {
                                  final user = ref.read(sessionControllerProvider).asData?.value?.user;
                                  final effectiveBizId = (widget.businessId != null && widget.businessId!.isNotEmpty)
                                      ? widget.businessId!
                                      : (_profileData?['businessId']?.toString() ?? '');
                                  final effectiveBranchId = (widget.branchId != null && widget.branchId!.isNotEmpty)
                                      ? widget.branchId!
                                      : (_profileData?['branchId']?.toString() ?? '');
                                  await LaneChatApiClient.request(
                                    'POST',
                                    '/customer/vibe/reviews',
                                    data: {
                                      if (effectiveBizId.isNotEmpty) 'businessId': effectiveBizId,
                                      if (effectiveBranchId.isNotEmpty) 'branchId': effectiveBranchId,
                                      if (user?.name != null && user!.name.isNotEmpty)
                                        'guestName': user.name,
                                      'rating': selectedRating,
                                      if (selectedTags.isNotEmpty) 'vibeTags': selectedTags.toList(),
                                      if (commentController.text.trim().isNotEmpty)
                                        'comment': commentController.text.trim(),
                                    },
                                  );
                                  if (ctx.mounted) Navigator.of(ctx).pop();
                                  await _loadPlaceProfile();
                                  if (mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                       SnackBar(content: Text(context.tr('Thanks for sharing your Lane Vibe!'))),
                                    );
                                  }
                                } catch (_) {
                                  setModalState(() => submitting = false);
                                  if (mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                       SnackBar(content: Text(context.tr('Could not submit Lane Vibe. Please try again.'))),
                                    );
                                  }
                                }
                              },
                        child: Text(
                          submitting ? context.tr('Submitting...') : context.tr('Submit Lane Vibe'),
                          style: HeyLaneType.label(color: Colors.white),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
    commentController.dispose();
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
      isScrollControlled: true,
      backgroundColor: HeyLaneColors.paper,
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
                    color: HeyLaneColors.hairline,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(context.tr("All Lane Vibes ({0})", {'0': totalReviews}), style: HeyLaneType.title2(color: HeyLaneColors.ink)),
                          if (score != null && totalReviews > 0)
                            Text(
                              context.tr("★ {0} average rating at {1}", {'0': score.toStringAsFixed(1), '1': widget.placeName}),
                              style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                            ),
                        ],
                      ),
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
                            style: HeyLaneType.body(color: HeyLaneColors.ink3),
                          ),
                        )
                      : ListView.separated(
                          controller: scrollController,
                          padding: const EdgeInsets.all(20),
                          itemCount: reviews.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 12),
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
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: HeyLaneColors.hairline),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Expanded(
                                        child: Text(author, style: HeyLaneType.label(color: HeyLaneColors.ink)),
                                      ),
                                      if (date.isNotEmpty)
                                        Text(date, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                                      if (rating.isNotEmpty) ...[
                                        const SizedBox(width: 8),
                                        Text('★ $rating', style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w700)),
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
                                        child: Text(t, style: HeyLaneType.caption(color: HeyLaneColors.ink2)),
                                      )).toList(),
                                    ),
                                  ],
                                  if (comment.isNotEmpty) ...[
                                    const SizedBox(height: 8),
                                    Text(comment, style: HeyLaneType.body(color: HeyLaneColors.ink2)),
                                  ],
                                  if (reply.isNotEmpty) ...[
                                    const SizedBox(height: 10),
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: HeyLaneColors.emerald.withValues(alpha: 0.08),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Text(
                                        context.tr("Reply: {0}", {'0': reply}),
                                        style: HeyLaneType.caption(color: HeyLaneColors.emerald),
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
          children: [
            Row(
              children: [
                Text(context.tr('Lane Vibe'), style: HeyLaneType.title2()),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: () => _showAllVibesSheet(
                    context,
                    reviews: reviews,
                    score: score,
                    totalReviews: totalReviews.toInt(),
                    tags: tags,
                  ),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.star_rounded, size: 15, color: HeyLaneColors.emerald),
                        const SizedBox(width: 4),
                        Text(
                          totalReviews > 0 && score != null
                              ? '${score.toStringAsFixed(1)} • ${totalReviews.toInt()} ${totalReviews.toInt() == 1 ? context.tr('Vibe') : context.tr('Vibes')} ›'
                              : context.tr('0 Vibes'),
                          style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            GestureDetector(
              onTap: () => _showGiveVibeSheet(context),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: HeyLaneColors.emerald,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.add_rounded, size: 16, color: Colors.white),
                    const SizedBox(width: 4),
                    Text(
                      context.tr('Give Vibe'),
                      style: HeyLaneType.caption(color: Colors.white).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ],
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
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: HeyLaneColors.hairline),
            ),
            child: Text(
              context.tr("No vibes shared yet. Be the first to rate {0}!", {'0': widget.placeName}),
              style: HeyLaneType.body(color: HeyLaneColors.ink3),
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
                  style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w600),
                ),
              );
            }).toList(),
          ),
        ],
        if (reviews.isNotEmpty) ...[
          const SizedBox(height: 12),
          ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 240),
            child: ListView(
              shrinkWrap: true,
              primary: false,
              padding: EdgeInsets.zero,
              children: reviews.map((r) {
                final author = (r['guestName'] ?? r['author'] ?? r['userName'] ?? r['customerName'] ?? context.tr('Guest')).toString();
                final comment = (r['comment'] ?? r['text'] ?? r['note'] ?? '').toString().trim();
                final rating = r['rating']?.toString() ?? '';
                return Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: HeyLaneColors.hairline),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(child: Text(author, maxLines: 1, overflow: TextOverflow.ellipsis, style: HeyLaneType.label(color: HeyLaneColors.ink))),
                          if (rating.isNotEmpty)
                            Text('★ $rating', style: HeyLaneType.caption(color: HeyLaneColors.emerald)),
                        ],
                      ),
                      if (comment.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(comment, style: HeyLaneType.body(color: HeyLaneColors.ink2)),
                      ],
                    ],
                  ),
                );
              }).toList(),
            ),
          ),
          if (reviews.length > 2)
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
                  style: HeyLaneType.label(color: HeyLaneColors.emerald),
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
        Text(heading, style: HeyLaneType.title2()),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: HeyLaneColors.hairline),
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
                              Text(context.tr('Check-in'), style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                              const SizedBox(height: 2),
                              Text(checkIn, style: HeyLaneType.label(color: HeyLaneColors.ink)),
                            ],
                          ),
                        ),
                      if (checkOut.isNotEmpty)
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(context.tr('Check-out'), style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                              const SizedBox(height: 2),
                              Text(checkOut, style: HeyLaneType.label(color: HeyLaneColors.ink)),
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
                      Text(cancelLabel, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                      const SizedBox(height: 2),
                      Text(cancellation, style: HeyLaneType.body(color: HeyLaneColors.ink2)),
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
                      Text(secondaryLabel, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                      const SizedBox(height: 2),
                      Text(idReq, style: HeyLaneType.body(color: HeyLaneColors.ink2)),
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
                                style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w700),
                              ),
                            if ((p['description'] ?? '').isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(p['description']!, style: HeyLaneType.body(color: HeyLaneColors.ink2)),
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
                Text(isHotelOrStay ? context.tr('House Rules') : context.tr('Guidelines & Rules'), style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                const SizedBox(height: 6),
                ...rules.map((r) => Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('• ', style: TextStyle(color: HeyLaneColors.emerald, fontWeight: FontWeight.w700)),
                          Expanded(child: Text(r, style: HeyLaneType.body(color: HeyLaneColors.ink2))),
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

  // GETTING THERE
  Widget _buildGettingThereSection(BuildContext context) {
    final lat = _effectiveLat;
    final lng = _effectiveLng;
    final hasCoords = lat != null && lng != null;
    final effectiveHours = (_profileData?['openingHours']?.toString().trim().isNotEmpty == true)
        ? _profileData!['openingHours'].toString().trim()
        : ((widget.openingHours != null && widget.openingHours!.trim().isNotEmpty)
            ? widget.openingHours!
            : '7:00 am – 11:00 pm');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(context.tr('Getting there'), style: HeyLaneType.title2()),
        const SizedBox(height: 14),

        // Interactive OpenStreetMap or fallback route preview
        GestureDetector(
          onTap: _openDirections,
          child: Container(
            height: 184,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: HeyLaneColors.hairline),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Stack(
                children: [
                  if (hasCoords)
                    Positioned.fill(
                      child: IgnorePointer(
                        child: GoogleMap(
                          initialCameraPosition: CameraPosition(
                            target: LatLng(lat, lng),
                            zoom: 15.2,
                          ),
                          zoomControlsEnabled: false,
                          scrollGesturesEnabled: false,
                          zoomGesturesEnabled: false,
                          rotateGesturesEnabled: false,
                          tiltGesturesEnabled: false,
                          myLocationButtonEnabled: false,
                          mapToolbarEnabled: false,
                          markers: {
                            Marker(
                              markerId: const MarkerId('place'),
                              position: LatLng(lat, lng),
                              icon: BitmapDescriptor.defaultMarkerWithHue(
                                BitmapDescriptor.hueGreen,
                              ),
                            ),
                          },
                        ),
                      ),
                    )
                  else ...[
                    Positioned.fill(
                      child: Container(color: const Color(0xFFEAECE6)),
                    ),
                    CustomPaint(
                      size: const Size(double.infinity, 184),
                      painter: _RoutePreviewPainter(),
                    ),
                  ],

                  // Exact distance / directions pill
                  Positioned(
                    right: 12,
                    bottom: 12,
                    child: Container(
                      height: 34,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: HeyLaneColors.hairline),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.directions_rounded, size: 15, color: HeyLaneColors.emerald),
                          const SizedBox(width: 5),
                          Text(
                            _distanceLabel ?? context.tr('Open in Maps'),
                            style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),

        const SizedBox(height: 16),

        // Hours & Address Table
        _buildInfoRow(
          icon: HeyLaneIconName.uiClock,
          title: context.tr('Today'),
          value: effectiveHours,
          valueColor: HeyLaneColors.emerald,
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
                color: HeyLaneColors.paper,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const HeyLaneIcon(HeyLaneIconName.uiDocument, size: 16, color: HeyLaneColors.ink3),
            ),
          ),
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
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: HeyLaneColors.hairline)),
        ),
        child: Row(
          children: [
            HeyLaneIcon(icon, size: 20, color: HeyLaneColors.ink3),
            const SizedBox(width: 12),
            Expanded(
              child: Text(title, style: HeyLaneType.body(color: HeyLaneColors.ink)),
            ),
            if (value != null)
              Text(
                value,
                style: HeyLaneType.label(color: valueColor ?? HeyLaneColors.ink),
              ),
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
        color: Colors.white.withValues(alpha: 0.78),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: HeyLaneColors.hairline),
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

  const HotelRoomsSelectionScreen({
    super.key,
    required this.businessId,
    this.branchId,
    required this.propertyName,
    this.address,
    this.phone,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.paper,
        foregroundColor: HeyLaneColors.ink,
        elevation: 0,
        title: Text(context.tr('Select Room'), style: HeyLaneType.title2()),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          child: HotelBookingSuite(
            businessId: businessId,
            branchId: branchId,
            propertyName: propertyName,
            address: address,
            phone: phone,
          ),
        ),
      ),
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
