import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';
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
      body: state.when(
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
              ? _Map(branches: data.branches)
              : _List(branches: data.branches),
        ),
      ),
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
                      : NetworkImage(branch.logoUrl!),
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

final class _Map extends StatelessWidget {
  const _Map({required this.branches});
  final List<NearbyBranch> branches;
  @override
  Widget build(BuildContext context) {
    final center = branches.isEmpty
        ? const LatLng(20.2961, 85.8245)
        : LatLng(branches.first.latitude, branches.first.longitude);
    return FlutterMap(
      options: MapOptions(initialCenter: center, initialZoom: 12),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.scanloyal.customer',
        ),
        MarkerLayer(
          markers: branches
              .map(
                (branch) => Marker(
                  point: LatLng(branch.latitude, branch.longitude),
                  width: 52,
                  height: 52,
                  child: Tooltip(
                    message: branch.businessName,
                    child: const Icon(
                      Icons.location_on,
                      color: Colors.deepOrange,
                      size: 40,
                    ),
                  ),
                ),
              )
              .toList(),
        ),
      ],
    );
  }
}
