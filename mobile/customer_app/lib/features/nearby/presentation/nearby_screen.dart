import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';

final class NearbyScreen extends ConsumerStatefulWidget {
  const NearbyScreen({super.key});
  @override
  ConsumerState<NearbyScreen> createState() => _NearbyScreenState();
}

final class _NearbyScreenState extends ConsumerState<NearbyScreen> {
  bool mapMode = false;
  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(nearbyControllerProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.nearbyBranches),
        actions: [
          IconButton(
            tooltip: mapMode ? l10n.listView : l10n.mapView,
            onPressed: () => setState(() => mapMode = !mapMode),
            icon: Icon(mapMode ? Icons.list : Icons.map),
          ),
        ],
      ),
      body: Column(children: [
        if (ref.read(nearbyControllerProvider.notifier).locationIssue case final issue?)
          MaterialBanner(
            content: Text(issue),
            actions: [TextButton(onPressed: () => ref.read(nearbyControllerProvider.notifier).refresh(), child: Text(l10n.retry))],
          ),
        Expanded(child: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: FilledButton(
            onPressed: () =>
                ref.read(nearbyControllerProvider.notifier).refresh(),
            child: Text(l10n.retry),
          ),
        ),
        data: (data) => RefreshIndicator(
          onRefresh: () =>
              ref.read(nearbyControllerProvider.notifier).refresh(),
          child: mapMode
              ? _Map(
                  branches: data.branches,
                  onBoundsChanged: ({required north, required south, required east, required west}) =>
                      ref.read(nearbyControllerProvider.notifier).loadVisibleBounds(
                        north: north, south: south, east: east, west: west,
                      ),
                )
              : _List(branches: data.branches),
        ),
      ))]),
    );
  }
}

final class _List extends StatelessWidget {
  const _List({required this.branches});
  final List<NearbyBranch> branches;
  @override
  Widget build(BuildContext context) => branches.isEmpty
      ? ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            SizedBox(
              height: 300,
              child: Center(
                child: Text(AppLocalizations.of(context).noNearbyBranches),
              ),
            ),
          ],
        )
      : ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: branches.length,
          itemBuilder: (_, i) => _BranchCard(branch: branches[i]),
        );
}

final class _BranchCard extends StatelessWidget {
  const _BranchCard({required this.branch});
  final NearbyBranch branch;
  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  backgroundImage: branch.logoUrl == null
                      ? null
                      : NetworkImage(
                          ImageUrlOptimizer.getThumbnailUrl(
                            branch.logoUrl!,
                            category: ImageCategory.logo,
                          ),
                        ),
                  child: branch.logoUrl == null
                      ? const Icon(Icons.storefront)
                      : null,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    branch.businessName,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(branch.branchName),
            Text(branch.address),
            if (RegExp(r'cafe|café|restaurant|food|coffee|bakery|dining|tea', caseSensitive: false).hasMatch(branch.category ?? ''))
              TextButton(onPressed: () => context.push('/explore/business/${branch.businessId}?branchId=${branch.id}'), child: const Text('Open profile & menu')),
            if (branch.category != null) Text(branch.category!),
            if (branch.distanceKm != null)
              Text(l10n.distanceAway(branch.distanceKm!.toStringAsFixed(1))),
            const SizedBox(height: 12),
            Row(
              children: [
                if (branch.phone != null)
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () =>
                          launchUrl(Uri.parse('tel:${branch.phone}')),
                      icon: const Icon(Icons.call),
                      label: Text(l10n.call),
                    ),
                  ),
                const SizedBox(width: 8),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () => launchUrl(
                      Uri.parse(
                        'https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}',
                      ),
                    ),
                    icon: const Icon(Icons.directions),
                    label: Text(l10n.directions),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

typedef BoundsChanged = void Function({required double north, required double south, required double east, required double west});

final class _Map extends StatefulWidget {
  const _Map({required this.branches, required this.onBoundsChanged});
  final List<NearbyBranch> branches;
  final BoundsChanged onBoundsChanged;

  @override
  State<_Map> createState() => _MapState();
}

final class _MapState extends State<_Map> {
  final MapController _mapController = MapController();
  double _zoom = 12;

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  void _requestVisibleBounds() {
    final bounds = _mapController.camera.visibleBounds;
    widget.onBoundsChanged(
      north: bounds.north,
      south: bounds.south,
      east: bounds.east,
      west: bounds.west,
    );
  }

  @override
  Widget build(BuildContext context) {
    final center = widget.branches.isEmpty
        ? const LatLng(20.2961, 85.8245)
        : LatLng(widget.branches.first.latitude, widget.branches.first.longitude);
    final markers = _clusteredMarkers(widget.branches, _zoom);
    return RepaintBoundary(child: FlutterMap(
      mapController: _mapController,
      options: MapOptions(
        initialCenter: center,
        initialZoom: 12,
        onMapReady: _requestVisibleBounds,
        onPositionChanged: (camera, hasGesture) {
          if (_zoom != camera.zoom) setState(() => _zoom = camera.zoom);
          if (!hasGesture) return;
          final bounds = camera.visibleBounds;
          widget.onBoundsChanged(
            north: bounds.north, south: bounds.south,
            east: bounds.east, west: bounds.west,
          );
        },
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.scanloyal.customer',
          maxNativeZoom: 19,
        ),
        MarkerLayer(
          markers: markers,
        ),
        RichAttributionWidget(
          attributions: [TextSourceAttribution('OpenStreetMap contributors')],
        ),
      ],
    ));
  }

  List<Marker> _clusteredMarkers(List<NearbyBranch> branches, double zoom) {
    if (branches.length < 20 || zoom >= 15) {
      return branches.map(_branchMarker).toList(growable: false);
    }
    final cellSize = zoom < 10 ? 1.0 : zoom < 13 ? 0.2 : 0.05;
    final groups = <String, List<NearbyBranch>>{};
    for (final branch in branches) {
      final key = '${(branch.latitude / cellSize).floor()}:${(branch.longitude / cellSize).floor()}';
      groups.putIfAbsent(key, () => []).add(branch);
    }
    return groups.values.map((group) {
      if (group.length == 1) return _branchMarker(group.single);
      final latitude = group.fold<double>(0, (sum, item) => sum + item.latitude) / group.length;
      final longitude = group.fold<double>(0, (sum, item) => sum + item.longitude) / group.length;
      return Marker(
        point: LatLng(latitude, longitude), width: 48, height: 48,
        child: CircleAvatar(
          backgroundColor: Colors.deepOrange,
          foregroundColor: Colors.white,
          child: Text('${group.length}', style: const TextStyle(fontWeight: FontWeight.bold)),
        ),
      );
    }).toList(growable: false);
  }

  Marker _branchMarker(NearbyBranch branch) => Marker(
    point: LatLng(branch.latitude, branch.longitude),
    width: 52, height: 52,
    child: GestureDetector(
      onTap: () {
        if (RegExp(r'cafe|café|restaurant|food|coffee|bakery|dining|tea', caseSensitive: false).hasMatch(branch.category ?? '')) { context.push('/explore/business/${branch.businessId}?branchId=${branch.id}'); }
        else { launchUrl(Uri.parse('https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}')); }
      },
      child: Tooltip(
      message: branch.businessName,
      child: const Icon(Icons.location_on, color: Colors.deepOrange, size: 40),
      ),
    ),
  );
}
