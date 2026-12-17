part of 'lane_maps_screen.dart';

class _LaneGlassApplyButton extends StatelessWidget {
  const _LaneGlassApplyButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(28);
    final reduceTransparency = MediaQuery.accessibleNavigationOf(context);
    return ClipRRect(
      borderRadius: radius,
      child: GlassContainer(
        borderRadius: radius,
        forceFallback: reduceTransparency,
        spec: const HeyLaneGlassSpec(
          fill: Color(0xDE075843),
          blur: 20,
          saturate: 1.45,
          borderColor: Color(0xB59FE6CF),
          borderWidth: 1.3,
        ),
        child: FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: Colors.transparent,
            foregroundColor: reduceTransparency
                ? context.heyLane.text
                : Colors.white,
            minimumSize: const Size.fromHeight(52),
            shape: RoundedRectangleBorder(borderRadius: radius),
          ),
          onPressed: onPressed,
          child: Text(
            context.tr('Apply'),
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }
}

enum _LaneSort {
  distance('Distance'),
  name('Name'),
  rating('Rating');

  const _LaneSort(this.label);
  final String label;
}

List<MapPlaceItem> _sortedPlaces(
  Iterable<MapPlaceItem> places,
  _LaneSort sort,
) => places.toList()
  ..sort((a, b) {
    final order = switch (sort) {
      _LaneSort.distance => (a.distanceKm ?? double.infinity).compareTo(
        b.distanceKm ?? double.infinity,
      ),
      _LaneSort.name => a.name.toLowerCase().compareTo(b.name.toLowerCase()),
      _LaneSort.rating => b.rating.compareTo(a.rating),
    };
    return order != 0
        ? order
        : a.name.toLowerCase().compareTo(b.name.toLowerCase());
  });

String _categoryLabel(MapPlaceItem place) => switch (place.categoryKey) {
  'cafe' => 'Café',
  'restaurant' => 'Restaurant',
  'stay' => 'Stay',
  'salon' => 'Salon',
  'clinic' => 'Clinic',
  'pharmacy' => 'Pharmacy',
  'grocery' => 'Grocery',
  'ride' => 'Ride',
  _ => place.category.replaceAll('_', ' '),
};

HeyLaneIconName _categoryImageIcon(String category) => switch (category) {
  'cafe' => HeyLaneIconName.catCafe,
  'restaurant' => HeyLaneIconName.catRestaurant,
  'stay' => HeyLaneIconName.catStay,
  'salon' => HeyLaneIconName.catSalon,
  'clinic' => HeyLaneIconName.catClinic,
  'pharmacy' => HeyLaneIconName.catPharmacy,
  'grocery' => HeyLaneIconName.catGrocery,
  'ride' => HeyLaneIconName.catRide,
  _ => HeyLaneIconName.uiLocate,
};

Future<BitmapDescriptor> _drawCategoryPin(String category) async {
  final (color, icon) = switch (category) {
    'cafe' => (const Color(0xFF00583E), Icons.coffee_outlined),
    'restaurant' => (const Color(0xFFE77C00), Icons.restaurant),
    'stay' => (const Color(0xFF7334A8), Icons.hotel_outlined),
    'salon' => (const Color(0xFF168226), Icons.content_cut),
    'clinic' => (const Color(0xFF116B7C), Icons.medical_services_outlined),
    'pharmacy' => (const Color(0xFF12685F), Icons.local_pharmacy_outlined),
    'grocery' => (const Color(0xFF496D29), Icons.shopping_basket_outlined),
    'ride' => (const Color(0xFF32628A), Icons.directions_car_outlined),
    _ => (const Color(0xFF386358), Icons.place_outlined),
  };
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder)..scale(3);
  final path = Path()
    ..moveTo(22, 46)
    ..quadraticBezierTo(4, 29, 4, 19)
    ..cubicTo(4, -1, 40, -1, 40, 19)
    ..quadraticBezierTo(40, 29, 22, 46)
    ..close();
  canvas.drawShadow(path, Colors.black54, 2, false);
  canvas.drawPath(path, Paint()..color = color);
  canvas.drawPath(
    path,
    Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2,
  );
  final glyph = TextPainter(
    text: TextSpan(
      text: String.fromCharCode(icon.codePoint),
      style: TextStyle(
        color: Colors.white,
        fontSize: 23,
        fontFamily: icon.fontFamily,
        package: icon.fontPackage,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout();
  glyph.paint(canvas, Offset(22 - glyph.width / 2, 19 - glyph.height / 2));
  glyph.dispose();
  final picture = recorder.endRecording();
  final image = await picture.toImage(132, 144);
  try {
    final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
    return BitmapDescriptor.bytes(
      bytes!.buffer.asUint8List(),
      width: 44,
      height: 48,
    );
  } finally {
    image.dispose();
    picture.dispose();
  }
}

class _LaneBusinessCard extends StatelessWidget {
  const _LaneBusinessCard({
    super.key,
    required this.place,
    required this.saved,
    required this.onOpen,
    required this.onSave,
    this.highlighted = false,
    this.badge,
    this.showDetails = false,
    this.compact = false,
    this.onShowMap,
  });

  final MapPlaceItem place;
  final bool saved;
  final bool highlighted;
  final VoidCallback onOpen;
  final VoidCallback onSave;
  final String? badge;
  final bool showDetails;
  final bool compact;
  final VoidCallback? onShowMap;

  @override
  Widget build(BuildContext context) {
    final theme = context.heyLane;
    final status = switch (place.isOpen) {
      true => 'Open now',
      false => 'Closed',
      null => 'Hours unavailable',
    };
    final subtitle = [
      context.tr(_categoryLabel(place)),
      ...place.tags.take(2),
    ].join(' · ');
    final distance = place.distanceKm != null ? place.distance : null;
    final tagline = place.tagline?.trim() ?? '';
    final address = place.address?.trim() ?? '';
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
      side: BorderSide(
        color: highlighted
            ? HeyLaneColors.emerald
            : theme.muted.withValues(alpha: .23),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 9),
      child: Material(
        shape: shape,
        clipBehavior: Clip.antiAlias,
        color: highlighted
            ? Color.alphaBlend(
                HeyLaneColors.emerald.withValues(alpha: .05),
                theme.surface,
              )
            : theme.surface,
        child: InkWell(
          onTap: onOpen,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 4, 8),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                HeyLaneNetworkImage(
                  url: place.imageUrl,
                  width: showDetails ? 102 : 98,
                  height: showDetails ? 106 : 87,
                  fit: BoxFit.cover,
                  borderRadius: BorderRadius.circular(12),
                  fallbackIcon: _categoryImageIcon(place.categoryKey),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        place.name,
                        maxLines: compact ? 1 : 2,
                        overflow: TextOverflow.ellipsis,
                        style: HeyLaneType.label(
                          color: theme.text,
                        ).copyWith(fontSize: 16, fontWeight: FontWeight.w800),
                      ),
                      Text(
                        subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: HeyLaneType.caption(color: theme.text),
                      ),
                      if (showDetails && tagline.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            tagline,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.caption(color: theme.muted),
                          ),
                        ),
                      if (showDetails ||
                          place.reviewCount > 0 ||
                          distance != null)
                        Wrap(
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 5,
                          children: [
                            if (showDetails || place.reviewCount > 0) ...[
                              const Icon(
                                Icons.star_rounded,
                                color: HeyLaneColors.gold,
                                size: 15,
                              ),
                              Text(
                                showDetails
                                    ? '${context.tr('Lane Vibe')} · ${place.reviewCount > 0 ? '${place.rating.toStringAsFixed(1)} (${place.reviewCount})' : context.tr('No reviews yet')}'
                                    : '${place.rating.toStringAsFixed(1)} (${place.reviewCount})',
                                style: HeyLaneType.caption(color: theme.text),
                              ),
                            ],
                            if (distance != null) ...[
                              const Icon(Icons.location_on_outlined, size: 15),
                              Text(
                                distance,
                                style: HeyLaneType.caption(color: theme.text),
                              ),
                            ],
                          ],
                        ),
                      Wrap(
                        spacing: 5,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          if (place.isOpen == true)
                            const Icon(
                              Icons.circle,
                              size: 8,
                              color: HeyLaneColors.openGreen,
                            ),
                          Text(
                            context.tr(status),
                            style: HeyLaneType.caption(
                              color: place.isOpen == true
                                  ? HeyLaneColors.openGreen
                                  : theme.muted,
                            ).copyWith(fontWeight: FontWeight.w700),
                          ),
                          if (place.openingHours?.trim().isNotEmpty == true &&
                              (compact || place.isOpen != null))
                            if (compact)
                              DecoratedBox(
                                decoration: BoxDecoration(
                                  color: theme.muted.withValues(alpha: .10),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 5,
                                    vertical: 2,
                                  ),
                                  child: Text(
                                    place.openingHours!.trim(),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.caption(
                                      color: theme.text,
                                    ),
                                  ),
                                ),
                              )
                            else
                              Text(
                                place.openingHours!,
                                style: HeyLaneType.caption(color: theme.text),
                              ),
                          if (badge != null)
                            Text(
                              badge!,
                              style: HeyLaneType.caption(color: theme.muted),
                            ),
                        ],
                      ),
                      if (showDetails && address.isNotEmpty)
                        Text(
                          address,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: HeyLaneType.caption(color: theme.muted),
                        ),
                      if (showDetails && !place.hasRegisteredLocation)
                        Text(
                          context.tr('Map location unavailable'),
                          style: HeyLaneType.caption(color: theme.muted),
                        ),
                    ],
                  ),
                ),
                Column(
                  children: [
                    IconButton(
                      tooltip: context.tr(
                        saved ? 'Remove saved place' : 'Save place',
                      ),
                      onPressed: onSave,
                      icon: Icon(
                        saved ? Icons.bookmark : Icons.bookmark_border,
                        size: 21,
                      ),
                    ),
                    if (onShowMap != null)
                      IconButton(
                        tooltip: context.tr('Show on map'),
                        onPressed: onShowMap,
                        icon: const Icon(Icons.location_on_outlined, size: 21),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _LanePlacesList extends StatefulWidget {
  const _LanePlacesList({
    required this.places,
    required this.initialSort,
    required this.isSaved,
    required this.onSave,
    required this.onOpen,
    required this.onShowMap,
    this.initialCategory,
    this.initialKeyword = '',
    this.onCategory,
    this.onKeyword,
    this.onLoadMore,
    this.onRetry,
    this.loading = false,
    this.emptyLabel,
  });

  final List<MapPlaceItem> places;
  final _LaneSort initialSort;
  final bool Function(MapPlaceItem) isSaved;
  final Future<void> Function(MapPlaceItem) onSave;
  final Future<void> Function(MapPlaceItem) onOpen;
  final ValueChanged<MapPlaceItem?> onShowMap;
  final String? initialCategory;
  final String initialKeyword;
  final ValueChanged<String?>? onCategory;
  final ValueChanged<String>? onKeyword;
  final VoidCallback? onLoadMore;
  final VoidCallback? onRetry;
  final bool loading;
  final String? emptyLabel;

  @override
  State<_LanePlacesList> createState() => _LanePlacesListState();
}

class _LanePlacesListState extends State<_LanePlacesList> {
  late _LaneSort _sort = widget.initialSort;
  late String? _category = widget.initialCategory;
  late String _query = widget.initialKeyword;
  bool _openOnly = false;

  @override
  Widget build(BuildContext context) {
    final categories = {
      if (widget.onCategory != null) ...const {
        'cafe': 'Cafés',
        'restaurant': 'Restaurants',
        'stay': 'Stays',
        'salon': 'Salons',
        'clinic': 'Clinics',
        'pharmacy': 'Pharmacies',
        'grocery': 'Grocery',
        'ride': 'Rides',
      },
      for (final place in widget.places)
        if (place.categoryKey.isNotEmpty)
          place.categoryKey: _categoryLabel(place),
    };
    final places = _sortedPlaces(
      widget.places.where(
        (place) =>
            (widget.onCategory != null ||
                _category == null ||
                place.categoryKey == _category) &&
            (!_openOnly || place.isOpen == true) &&
            (widget.onKeyword != null ||
                '${place.name} ${_categoryLabel(place)} ${place.tagline ?? ''} ${place.address ?? ''} ${place.tags.join(' ')}'
                    .toLowerCase()
                    .contains(_query)),
      ),
      _sort,
    );
    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('Nearby places ({0})', {'0': places.length})),
        actions: [
          _laneSortMenu(context, _sort, (sort) => setState(() => _sort = sort)),
          IconButton(
            tooltip: context.tr('Map View'),
            icon: const Icon(Icons.map_outlined),
            onPressed: () => widget.onShowMap(null),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
            child: TextFormField(
              initialValue: _query,
              maxLength: widget.onKeyword == null ? null : 100,
              textInputAction: TextInputAction.search,
              onFieldSubmitted: widget.onKeyword,
              onChanged: widget.onKeyword != null
                  ? null
                  : (value) =>
                        setState(() => _query = value.trim().toLowerCase()),
              decoration: InputDecoration(
                counterText: '',
                prefixIcon: const Icon(Icons.search),
                hintText: context.tr('Search places nearby'),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(20),
                ),
              ),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: Row(
              children: [
                ChoiceChip(
                  label: Text(context.tr('All')),
                  selected: _category == null,
                  onSelected: (_) {
                    setState(() => _category = null);
                    widget.onCategory?.call(null);
                  },
                ),
                for (final entry in categories.entries)
                  Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: ChoiceChip(
                      label: Text(context.tr(entry.value)),
                      selected: _category == entry.key,
                      onSelected: (selected) {
                        setState(() => _category = selected ? entry.key : null);
                        widget.onCategory?.call(_category);
                      },
                    ),
                  ),
                const SizedBox(width: 6),
                FilterChip(
                  label: Text(context.tr('Open now')),
                  selected: _openOnly,
                  onSelected: (value) => setState(() => _openOnly = value),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          if (widget.loading) const LinearProgressIndicator(),
          if (widget.onRetry case final retry?)
            TextButton(onPressed: retry, child: Text(context.tr('Retry'))),
          Expanded(
            child: places.isEmpty
                ? Center(
                    child: Text(
                      context.tr(widget.emptyLabel ?? 'No matching places.'),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(14, 4, 14, 18),
                    itemCount: places.length,
                    itemBuilder: (_, index) {
                      final place = places[index];
                      final card = _LaneBusinessCard(
                        place: place,
                        showDetails: true,
                        saved: widget.isSaved(place),
                        onShowMap: place.hasRegisteredLocation
                            ? () => widget.onShowMap(place)
                            : null,
                        onOpen: () => widget.onOpen(place),
                        onSave: () async {
                          await widget.onSave(place);
                          if (mounted) setState(() {});
                        },
                      );
                      final animate =
                          index < 5 && !MediaQuery.disableAnimationsOf(context);
                      return TweenAnimationBuilder<double>(
                        key: ValueKey(place.id),
                        tween: Tween(begin: animate ? 0 : 1, end: 1),
                        duration: animate
                            ? Duration(milliseconds: 200 + index * 28)
                            : Duration.zero,
                        curve: Curves.easeOutCubic,
                        child: card,
                        builder: (_, progress, child) => Opacity(
                          opacity: 0.75 + progress * 0.25,
                          child: Transform.translate(
                            offset: Offset(0, (1 - progress) * 10),
                            child: child,
                          ),
                        ),
                      );
                    },
                  ),
          ),
          if (widget.onLoadMore case final loadMore?)
            TextButton(
              onPressed: widget.loading ? null : loadMore,
              child: Text(context.tr('Load more')),
            ),
        ],
      ),
    );
  }
}

Widget _laneSortMenu(
  BuildContext context,
  _LaneSort sort,
  ValueChanged<_LaneSort> onChanged,
) => PopupMenuButton<_LaneSort>(
  tooltip: context.tr('Sort places'),
  initialValue: sort,
  onSelected: onChanged,
  itemBuilder: (_) => [
    for (final option in _LaneSort.values)
      PopupMenuItem(value: option, child: Text(context.tr(option.label))),
  ],
  child: Padding(
    padding: const EdgeInsets.all(8),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          '${context.tr('Sort')}: ${context.tr(sort.label)}',
          style: HeyLaneType.caption(
            color: context.heyLane.text,
          ).copyWith(fontWeight: FontWeight.w700),
        ),
        const Icon(Icons.expand_more, size: 17),
      ],
    ),
  ),
);
