import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/utils/smart_place_search.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// SearchScreen: Pushed screen from search field (08b-search.png).
/// Floating tab bar remains visible.
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocus = FocusNode();
  String _query = '';
  String _activeChip = 'Open now';

  final List<String> _recentSearches = [];
  List<_PickedItem> _places = [];

  @override
  void initState() {
    super.initState();
    _searchController.addListener(() {
      final next = _searchController.text.trim();
      if (next != _query) {
        setState(() => _query = next);
      }
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _hydrateFromNearby();
      Future<void>.delayed(const Duration(milliseconds: 230), () {
        if (mounted) _searchFocus.requestFocus();
      });
    });
  }

  void _hydrateFromNearby() {
    final existing = ref.read(nearbyControllerProvider).value;
    if (existing != null && existing.branches.isNotEmpty) {
      _applyBranches(existing.branches);
      return;
    }
    _loadPlaces();
  }

  void _applyBranches(List<dynamic> branches) {
    final mapped = branches.map((b) {
      final dist = b.distanceKm != null
          ? (b.distanceKm! < 1
              ? context.tr("{0} m", {'0': (b.distanceKm! * 1000).round()})
              : context.tr("{0} km", {'0': b.distanceKm!.toStringAsFixed(1)}))
          : 'Nearby';
      return _PickedItem(
        businessId: b.businessId,
        branchId: b.branchId,
        businessType: b.businessType,
        name: b.businessName.isNotEmpty ? b.businessName : b.branchName,
        category: b.category ?? context.tr('Place'),
        distance: dist,
        reason: b.tagline?.isNotEmpty == true ? b.tagline! : b.address,
        address: b.address,
        city: b.city,
        heroImageUrl: b.heroImageUrl ?? '',
        openingHours: b.openingHours,
        openingHoursTimeFormat: b.openingHoursTimeFormat,
        phone: b.phone,
        points: 0,
      );
    }).toList();
    setState(() {
      _places = mapped;
    });
  }

  Future<void> _loadPlaces() async {
    try {
      final snapshot = await ref.read(nearbyRepositoryProvider).load();
      if (!mounted) return;
      _applyBranches(snapshot.branches);
    } catch (_) {
      // Ignored
    }
  }

  @override
  void dispose() {
    _searchFocus.dispose();
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: context.heyLane.background,
        elevation: 0,
        titleSpacing: HeyLaneSpacing.screenMargin,
        title: Row(
          children: [
            // Focused input field with emerald ring
            Expanded(
              child: Container(
                height: 48,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: context.heyLane.surface,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: HeyLaneColors.emerald, width: 1.6),
                  boxShadow: [
                    BoxShadow(
                      color: HeyLaneColors.emerald.withValues(alpha: 0.14),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.emerald),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: _searchController,
                        focusNode: _searchFocus,
                        style: HeyLaneType.input(color: context.heyLane.text),
                        decoration: InputDecoration(
                          hintText: context.tr('Search places, vibes, items...'),
                          hintStyle: HeyLaneType.body(color: context.heyLane.subtle),
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.zero,
                        ),
                      ),
                    ),
                    if (_query.isNotEmpty)
                      GestureDetector(
                        onTap: () => _searchController.clear(),
                        child: HeyLaneIcon(HeyLaneIconName.uiClose, size: 18, color: context.heyLane.subtle),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 8),
            // Cancel button
            HeyLaneButton.text(
              label: context.tr('Cancel'),
              onPressed: () => Navigator.of(context).pop(),
            ),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s3,
        ),
        children: [
          // Quick Chips: Open now, Circle's picks, My passes
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                context.tr('Open now'),
                context.tr("Circle's picks"),
                context.tr('My passes'),
                context.tr('Cafés'),
                context.tr('Grocery'),
              ].map((chip) {
                final isSelected = chip == _activeChip;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: HeyLaneFilterChip(
                    label: chip,
                    isSelected: isSelected,
                    onTap: () => setState(() => _activeChip = chip),
                  ),
                );
              }).toList(),
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),

          // 1. RECENT SEARCHES
          if (_query.isEmpty) ...[
            if (_recentSearches.isNotEmpty) ...[
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(context.tr('RECENT'), style: HeyLaneType.overline(color: context.heyLane.muted)),
                  HeyLaneButton.text(
                    label: context.tr('Clear'),
                    onPressed: () => setState(() => _recentSearches.clear()),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Container(
                decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
                child: Column(
                  children: _recentSearches.map((item) {
                    return ListTile(
                      leading: HeyLaneIcon(HeyLaneIconName.uiClock, size: 18, color: context.heyLane.subtle),
                      title: Text(item, style: HeyLaneType.body(color: context.heyLane.text)),
                      trailing: HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: context.heyLane.subtle),
                      onTap: () {
                        _searchController.text = item;
                      },
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: HeyLaneSpacing.sectionGap),
            ],

            // 2. PICKED FOR YOU (From real merchant places)
            if (_places.isNotEmpty) ...[
              Text(context.tr('PLACES AROUND YOU'), style: HeyLaneType.overline(color: context.heyLane.muted)),
              const SizedBox(height: 12),
              ..._places.take(5).map((place) => _buildPickedItem(place)),
              const SizedBox(height: HeyLaneSpacing.sectionGap),
            ],

            // 3. BROWSE CATEGORIES
            Text(context.tr('BROWSE CATEGORIES'), style: HeyLaneType.overline(color: context.heyLane.muted)),
            const SizedBox(height: 12),
            _buildBrowseRow(),
          ] else ...() {
            final result = SmartPlaceSearch.search<_PickedItem>(
              query: _query,
              items: _places,
              extractor: (p) => SearchablePlace(
                name: p.name,
                category: p.category,
                address: p.address,
                city: p.city,
                tagline: p.reason,
              ),
            );
            return [
              if (result.correctedQuery != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Row(
                    children: [
                      const Icon(Icons.auto_fix_high_rounded, size: 16, color: HeyLaneColors.emerald),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          context.tr('Showing results for "{0}"', {'0': result.correctedQuery!}),
                          style: HeyLaneType.caption(color: HeyLaneColors.emeraldDark)
                              .copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ),
              Text(context.tr('MATCHING SPOTS'), style: HeyLaneType.overline(color: context.heyLane.muted)),
              const SizedBox(height: 12),
              if (result.items.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 32, horizontal: 16),
                  child: Center(
                    child: Column(
                      children: [
                        HeyLaneIcon(HeyLaneIconName.uiSearch, size: 36, color: context.heyLane.subtle),
                        const SizedBox(height: 12),
                        Text(context.tr('No places found'), style: HeyLaneType.title3(color: context.heyLane.text)),
                        const SizedBox(height: 4),
                        Text(
                          context.tr('Try another keyword or suggest this business to join HeyLane.'),
                          textAlign: TextAlign.center,
                          style: HeyLaneType.caption(color: context.heyLane.muted),
                        ),
                        const SizedBox(height: 16),
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: HeyLaneColors.emerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                          ),
                          onPressed: () => _showSuggestBusinessDialog(context),
                          icon: const Icon(Icons.add_business_rounded, size: 18),
                          label: Text(context.tr('Suggest a Business')),
                        ),
                      ],
                    ),
                  ),
                )
              else
                ...result.items.map((place) => _buildLiveMatchItem(place, _query)),
            ];
          }(),

          // 128px bottom padding to clear floating tab bar
          SizedBox(height: TabContentViewport.bottomGap(context, 24)),
        ],
      ),
    );
  }

  Future<void> _showSuggestBusinessDialog(BuildContext context) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(
          context.tr('Suggest a Business'),
          style: HeyLaneType.title3(color: context.heyLane.text),
        ),
        content: Text(
          context.tr('Want to see "{0}" on HeyLane? Invite the owner or register the business at app.heylane.in.', {'0': _query}),
          style: HeyLaneType.body(color: context.heyLane.muted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(context.tr('Close')),
          ),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: HeyLaneColors.emerald,
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              Navigator.pop(ctx);
              await launchUrl(
                Uri.parse('https://app.heylane.in'),
                mode: LaunchMode.externalApplication,
              );
            },
            icon: const Icon(Icons.open_in_new_rounded, size: 16),
            label: const Text('app.heylane.in'),
          ),
        ],
      ),
    );
  }

  void _openPlace(_PickedItem item) {
    final trimmed = _query.trim();
    if (trimmed.isNotEmpty && !_recentSearches.contains(trimmed)) {
      _recentSearches.insert(0, trimmed);
      if (_recentSearches.length > 5) _recentSearches.removeLast();
    }
    final isHotel = directoryCategoryFor(item.category) == 'stay' ||
        const {'HOTEL', 'STAY'}.contains(item.businessType?.toUpperCase());
    Navigator.of(context, rootNavigator: !isHotel).push(
      MaterialPageRoute(
        builder: (_) => PlacePageScreen(
          businessId: item.businessId.isNotEmpty ? item.businessId : null,
          branchId: item.branchId.isNotEmpty ? item.branchId : null,
          businessType: item.businessType,
          category: item.category,
          phone: item.phone,
          placeName: item.name,
          categoryEyebrow: '${item.category.toUpperCase()}${item.city.isNotEmpty ? ' · ${item.city.toUpperCase()}' : ''}',
          subtitle: item.city,
          heroImageUrl: item.heroImageUrl,
          address: item.address,
          openingHours: item.openingHours,
          openingHoursTimeFormat: item.openingHoursTimeFormat,
          points: item.points,
        ),
      ),
    );
  }

  Widget _buildPickedItem(_PickedItem item) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _openPlace(item),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
        child: Row(
          children: [
            HeyLaneAvatar(name: item.name, size: 44),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.name, style: HeyLaneType.label(color: context.heyLane.text)),
                  const SizedBox(height: 2),
                  Text(
                    '${item.category} · ${item.distance}',
                    style: HeyLaneType.caption(color: context.heyLane.subtle),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.uiStar, size: 14, color: HeyLaneColors.gold),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          item.reason,
                          style: HeyLaneType.caption(color: context.heyLane.muted).copyWith(
                            fontWeight: FontWeight.w500,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: context.heyLane.subtle),
          ],
        ),
      ),
    );
  }

  Widget _buildLiveMatchItem(_PickedItem item, String match) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _openPlace(item),
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(14),
        decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderM),
        child: Row(
          children: [
            const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 20, color: HeyLaneColors.emerald),
            const SizedBox(width: 12),
            Expanded(
              child: RichText(
                text: TextSpan(
                  style: HeyLaneType.body(color: context.heyLane.text),
                  children: [
                    TextSpan(
                      text: item.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    TextSpan(
                      text: ' · ${item.category} (${item.distance})',
                      style: TextStyle(color: context.heyLane.subtle),
                    ),
                  ],
                ),
              ),
            ),
            HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: context.heyLane.subtle),
          ],
        ),
      ),
    );
  }

  Widget _buildBrowseRow() {
    final list = [
      {'name': context.tr('Cafés'), 'icon': HeyLaneIconName.catCafe},
      {'name': context.tr('Grocery'), 'icon': HeyLaneIconName.catGrocery},
      {'name': context.tr('Pharmacies'), 'icon': HeyLaneIconName.catPharmacy},
      {'name': context.tr('Stays'), 'icon': HeyLaneIconName.catStay},
    ];

    return Row(
      children: list.map((cat) {
        return Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () {
              Navigator.of(context).pop();
              AppShellController.selectTab(HeyLaneTab.laneMaps, categoryFilter: cat['name'] as String);
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 4),
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderM),
              child: Column(
                children: [
                  HeyLaneIcon(cat['icon'] as HeyLaneIconName, size: 24),
                  const SizedBox(height: 6),
                  Text(
                    cat['name'] as String,
                    style: HeyLaneType.caption(color: context.heyLane.text),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }
}

class _PickedItem {
  final String businessId;
  final String branchId;
  final String? businessType;
  final String name;
  final String category;
  final String distance;
  final String reason;
  final String address;
  final String city;
  final String heroImageUrl;
  final String? openingHours;
  final String? openingHoursTimeFormat;
  final String? phone;
  final int points;

  _PickedItem({
    this.businessId = '',
    this.branchId = '',
    this.businessType,
    required this.name,
    required this.category,
    required this.distance,
    required this.reason,
    this.address = '',
    this.city = '',
    this.heroImageUrl = '',
    this.openingHours,
    this.openingHoursTimeFormat,
    this.phone,
    required this.points,
  });
}
