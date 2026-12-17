import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/storage/saved_places_store.dart';
import 'package:scanloyal_customer/screens/place/place_page_placeholder.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class SavedPlacesScreen extends StatefulWidget {
  const SavedPlacesScreen({super.key});

  @override
  State<SavedPlacesScreen> createState() => _SavedPlacesScreenState();
}

class _SavedPlacesScreenState extends State<SavedPlacesScreen> {
  List<SavedPlaceRecord> _items = [];
  bool _loading = true;
  int _tab = 0; // 0 = Saved, 1 = Favorites

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final items = await SavedPlacesStore.loadAll();
    if (mounted) {
      setState(() {
        _items = items;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final filtered = _tab == 0
        ? _items.where((e) => e.saved).toList()
        : _items.where((e) => e.favorite).toList();

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Text(
          context.tr('Saved & Favorites'),
          style: HeyLaneType.title2(color: context.heyLane.text),
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: Row(
              children: [
                _tabPill(
                  label: context.tr('Saved ({0})', {
                    '0': _items.where((e) => e.saved).length,
                  }),
                  icon: Icons.bookmark_rounded,
                  selected: _tab == 0,
                  onTap: () => setState(() => _tab = 0),
                ),
                const SizedBox(width: 10),
                _tabPill(
                  label: context.tr('Favorites ({0})', {
                    '0': _items.where((e) => e.favorite).length,
                  }),
                  icon: Icons.favorite_rounded,
                  selected: _tab == 1,
                  onTap: () => setState(() => _tab = 1),
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : filtered.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(
                            _tab == 0
                                ? context.tr('No saved places yet. Tap Save on any place in Lane Maps.')
                                : context.tr('No favorite places yet. Tap the heart icon on any place.'),
                            textAlign: TextAlign.center,
                            style: HeyLaneType.body(color: context.heyLane.muted),
                          ),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
                        itemCount: filtered.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 12),
                        itemBuilder: (_, idx) {
                          final place = filtered[idx];
                          return GestureDetector(
                            onTap: () {
                              Navigator.of(context, rootNavigator: true).push(
                                MaterialPageRoute(
                                  builder: (_) => PlacePagePlaceholder(
                                    businessId: place.businessId,
                                    branchId: place.branchId,
                                    businessType: place.category,
                                    category: place.category,
                                    phone: place.phone,
                                    placeName: place.name,
                                    heroImageUrl: place.imageUrl,
                                    address: place.address,
                                  ),
                                ),
                              ).then((_) => _load());
                            },
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(20),
                              child: BackdropFilter(
                                filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                                child: Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? const Color(0xCC1C2228)
                                        : Colors.white.withValues(alpha: 0.85),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                      color: isDark
                                          ? Colors.white.withValues(alpha: 0.14)
                                          : Colors.black.withValues(alpha: 0.08),
                                    ),
                                  ),
                                  child: Row(
                                    children: [
                                      ClipRRect(
                                        borderRadius: BorderRadius.circular(14),
                                        child: HeyLaneNetworkImage(
                                          url: place.imageUrl,
                                          width: 68,
                                          height: 68,
                                          fit: BoxFit.cover,
                                          fallbackIcon: HeyLaneIconName.uiPlace,
                                        ),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              place.name,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: HeyLaneType.title3(color: context.heyLane.text),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              place.category,
                                              style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                                  .copyWith(fontWeight: FontWeight.w700),
                                            ),
                                            if (place.address != null &&
                                                place.address!.isNotEmpty) ...[
                                              const SizedBox(height: 2),
                                              Text(
                                                place.address!,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: HeyLaneType.caption(color: context.heyLane.muted),
                                              ),
                                            ],
                                          ],
                                        ),
                                      ),
                                      IconButton(
                                        onPressed: () async {
                                          await SavedPlacesStore.toggleFavorite(place);
                                          await _load();
                                        },
                                        icon: Icon(
                                          place.favorite
                                              ? Icons.favorite_rounded
                                              : Icons.favorite_border_rounded,
                                          color: place.favorite
                                              ? const Color(0xFFE11D48)
                                              : context.heyLane.muted,
                                        ),
                                      ),
                                      IconButton(
                                        onPressed: () async {
                                          await SavedPlacesStore.toggleSaved(place);
                                          await _load();
                                        },
                                        icon: Icon(
                                          place.saved
                                              ? Icons.bookmark_rounded
                                              : Icons.bookmark_border_rounded,
                                          color: place.saved
                                              ? HeyLaneColors.emerald
                                              : context.heyLane.muted,
                                        ),
                                      ),
                                    ],
                                  ),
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

  Widget _tabPill({
    required String label,
    required IconData icon,
    required bool selected,
    required VoidCallback onTap,
  }) {
    final isDark = context.heyLane.isDark;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: selected
              ? HeyLaneColors.emerald
              : (isDark ? const Color(0xCC1C2228) : Colors.white.withValues(alpha: 0.80)),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: selected
                ? HeyLaneColors.emerald
                : (isDark ? Colors.white.withValues(alpha: 0.14) : Colors.black.withValues(alpha: 0.08)),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 15,
              color: selected ? Colors.white : context.heyLane.text,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: selected ? Colors.white : context.heyLane.text,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
