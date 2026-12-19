import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/storage/saved_places_store.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

const _categories = {
  'cafe': ('Cafés', Icons.local_cafe_outlined, HeyLaneIconName.catCafe),
  'restaurant': (
    'Restaurants',
    Icons.restaurant_rounded,
    HeyLaneIconName.catRestaurant,
  ),
  'stay': ('Stays', Icons.bed_outlined, HeyLaneIconName.catStay),
  'salon': ('Salons', Icons.content_cut_rounded, HeyLaneIconName.catSalon),
  'grocery': (
    'Grocery',
    Icons.shopping_basket_outlined,
    HeyLaneIconName.catGrocery,
  ),
  'pharmacy': (
    'Pharmacies',
    Icons.medication_outlined,
    HeyLaneIconName.catPharmacy,
  ),
  'clinic': (
    'Clinics',
    Icons.medical_services_outlined,
    HeyLaneIconName.catClinic,
  ),
  'ride': ('Rides', Icons.directions_car_outlined, HeyLaneIconName.catRide),
};

bool _hasOffer(NearbyBranch place) =>
    place.offerPrice?.trim().isNotEmpty == true ||
    place.offerText?.trim().isNotEmpty == true;

class HomeNearbySection extends ConsumerStatefulWidget {
  const HomeNearbySection({super.key, required this.onViewMap});

  final VoidCallback onViewMap;

  @override
  ConsumerState<HomeNearbySection> createState() => _HomeNearbySectionState();
}

class _HomeNearbySectionState extends ConsumerState<HomeNearbySection> {
  String _filter = 'all';
  List<SavedPlaceRecord> _saved = const [];
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _loadSaved();
  }

  Future<void> _loadSaved() async {
    final saved = await SavedPlacesStore.loadAll();
    if (mounted) setState(() => _saved = saved);
  }

  Future<void> _open(NearbyBranch place, String? image, String label) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => PlacePageScreen(
          businessId: place.businessId,
          branchId: place.id,
          placeName: place.businessName,
          category: place.category,
          categoryEyebrow: label,
          phone: place.phone,
          address: place.address,
          heroImageUrl: image ?? '',
          coverPhotos: place.coverPhotos,
          logoUrl: place.logoUrl,
          description: place.description,
          offerPrice: place.offerPrice,
          offerText: place.offerText,
          openingHours: place.openingHours,
          openingHoursTimeFormat: place.openingHoursTimeFormat,
          latitude: place.latitude,
          longitude: place.longitude,
        ),
      ),
    );
    if (mounted) await _loadSaved();
  }

  Future<void> _toggleFavorite(NearbyBranch place, String? image) async {
    if (_saving) return;
    setState(() => _saving = true);
    try {
      await SavedPlacesStore.toggleFavorite(
        SavedPlaceRecord(
          id: place.id,
          businessId: place.businessId,
          branchId: place.id,
          name: place.businessName,
          category: place.category ?? '',
          address: place.address,
          imageUrl: image ?? '',
          phone: place.phone,
          updatedAt: DateTime.now(),
        ),
      );
      await _loadSaved();
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final nearby = ref.watch(nearbyControllerProvider);
    final places = nearby.value?.branches ?? const <NearbyBranch>[];
    final availableCategories = places
        .map((place) => directoryCategoryFor(place.category))
        .toSet();
    final filters = [
      ('all', 'All', null),
      for (final key in ['cafe', 'restaurant', 'stay', 'salon'])
        (key, _categories[key]!.$1, _categories[key]!.$2),
      ('offers', 'Offers', Icons.local_offer_outlined),
      for (final key in ['grocery', 'pharmacy', 'clinic', 'ride'])
        if (availableCategories.contains(key))
          (key, _categories[key]!.$1, _categories[key]!.$2),
    ];
    final visible = places
        .where(
          (place) => switch (_filter) {
            'all' => true,
            'offers' => _hasOffer(place),
            _ => directoryCategoryFor(place.category) == _filter,
          },
        )
        .toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              context.tr('Around You'),
              style: HeyLaneType.title3(color: appearance.text),
            ),
            FilledButton.tonalIcon(
              onPressed: widget.onViewMap,
              icon: const Icon(Icons.location_on_outlined, size: 17),
              label: Text(context.tr('View on Map')),
              style: FilledButton.styleFrom(
                backgroundColor: appearance.selection,
                foregroundColor: appearance.accent,
                minimumSize: const Size(0, 44),
                padding: const EdgeInsets.symmetric(horizontal: 12),
              ),
            ),
          ],
        ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final (key, label, icon) in filters)
                Padding(
                  padding: const EdgeInsets.only(right: 7),
                  child: ChoiceChip(
                    selected: _filter == key,
                    showCheckmark: false,
                    avatar: icon == null ? null : Icon(icon, size: 16),
                    label: Text(context.tr(label)),
                    onSelected: (_) => setState(() => _filter = key),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        if (visible.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Text(
              context.tr(
                nearby.isLoading
                    ? 'Finding nearby places…'
                    : 'No nearby places found for this filter.',
              ),
              style: HeyLaneType.bodyS(color: appearance.secondaryText),
            ),
          )
        else
          SizedBox(
            height: 110 + MediaQuery.textScalerOf(context).scale(58),
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.zero,
              itemCount: visible.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final place = visible[index];
                final category =
                    _categories[directoryCategoryFor(place.category)];
                final label = category == null
                    ? (place.category ?? '')
                    : context.tr(category.$1);
                final image =
                    [place.coverUrl, ...place.coverPhotos, place.logoUrl]
                        .whereType<String>()
                        .where((url) => url.trim().isNotEmpty)
                        .firstOrNull;
                final favorite = _saved.any(
                  (item) =>
                      item.businessId == place.businessId && item.favorite,
                );
                return _NearbyPlaceCard(
                  place: place,
                  label: label,
                  image: image,
                  fallbackIcon: category?.$3 ?? HeyLaneIconName.uiPlace,
                  favorite: favorite,
                  onTap: () => _open(place, image, label),
                  onFavorite: _saving
                      ? null
                      : () => _toggleFavorite(place, image),
                );
              },
            ),
          ),
      ],
    );
  }
}

class _NearbyPlaceCard extends StatelessWidget {
  const _NearbyPlaceCard({
    required this.place,
    required this.label,
    required this.image,
    required this.fallbackIcon,
    required this.favorite,
    required this.onTap,
    this.onFavorite,
  });

  final NearbyBranch place;
  final String label;
  final String? image;
  final HeyLaneIconName fallbackIcon;
  final bool favorite;
  final VoidCallback onTap;
  final VoidCallback? onFavorite;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final distance = place.distanceKm;
    final details = [
      if (label.isNotEmpty) label,
      if (place.offerPrice?.trim().isNotEmpty == true) place.offerPrice!,
      if (place.isOpen != null) context.tr(place.isOpen! ? 'Open' : 'Closed'),
    ];
    return SizedBox(
      width: 184,
      child: Material(
        color: appearance.surface,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: appearance.border),
        ),
        child: InkWell(
          onTap: onTap,
          child: Column(
            children: [
              SizedBox(
                height: 101,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    HeyLaneNetworkImage(url: image, fallbackIcon: fallbackIcon),
                    Positioned(
                      left: 6,
                      right: 6,
                      bottom: 5,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          if (place.vibeScore > 0)
                            _badge(
                              context,
                              Icons.star_rounded,
                              '${place.vibeScore.toStringAsFixed(1)}${place.reviewCount > 0 ? ' (${place.reviewCount})' : ''}',
                            ),
                          if (distance != null)
                            _badge(
                              context,
                              Icons.location_on_outlined,
                              distance < 1
                                  ? '${(distance * 1000).round()} m'
                                  : '${distance.toStringAsFixed(1)} km',
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Row(
                  children: [
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            place.businessName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.label(color: appearance.text),
                          ),
                          if (details.isNotEmpty)
                            Text(
                              details.join(' · '),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: HeyLaneType.caption(
                                color: appearance.secondaryText,
                              ),
                            ),
                        ],
                      ),
                    ),
                    IconButton(
                      tooltip: context.tr(
                        favorite ? 'Remove from favorites' : 'Add to favorites',
                      ),
                      onPressed: onFavorite,
                      icon: Icon(
                        favorite
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: 20,
                        color: appearance.accent,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _badge(BuildContext context, IconData icon, String text) => Flexible(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: context.heyLane.accent),
          const SizedBox(width: 3),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: HeyLaneType.caption(color: context.heyLane.text),
            ),
          ),
        ],
      ),
    ),
  );
}
