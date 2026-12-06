import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

const _green = Color(0xFF006B57);
const _ink = Color(0xFF062F2B);
const _paper = Color(0xFFFBF6F1);

class CafeDirectoryScreen extends ConsumerStatefulWidget {
  const CafeDirectoryScreen({super.key});

  @override
  ConsumerState<CafeDirectoryScreen> createState() =>
      _CafeDirectoryScreenState();
}

class _CafeDirectoryScreenState extends ConsumerState<CafeDirectoryScreen> {
  String _query = '';
  bool _nearestFirst = true;

  bool _isCafe(NearbyBranch b) => RegExp(
    r'cafe|café|coffee|bakery|roastery|\btea\b',
    caseSensitive: false,
  ).hasMatch('${b.category ?? ''} ${b.businessName} ${b.branchName}');

  void _open(NearbyBranch b) => AppShellController.pushNamed(
    context,
    '/place',
    arguments: {
      'businessId': b.businessId,
      'branchId': b.id,
      'businessType': 'CAFE',
      'category': b.category,
      'phone': b.phone,
      'placeName': b.businessName,
      'categoryEyebrow': b.category ?? 'Café',
      'subtitle': b.tagline,
      'heroImageUrl': b.coverUrl,
      'coverPhotos': b.coverPhotos,
      'description': b.description ?? b.tagline,
      'featuredQuote': b.featuredQuote,
      'offerPrice': b.offerPrice,
      'offerText': b.offerText,
      'openingHours': b.openingHours,
      'address': b.address,
    },
  );

  @override
  Widget build(BuildContext context) {
    final nearby = ref.watch(nearbyControllerProvider);
    return Scaffold(
      backgroundColor: context.heyLane.adaptive(_paper, HeyLaneAppearance.darkBackground),
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(categoryBannersProvider('cafe'));
            await ref.read(nearbyControllerProvider.notifier).refresh();
          },
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: Column(
                  children: [
                    CategoryDirectoryHeader(
                      category: 'cafe',
                      searchHint: 'Search cafés or locations…',
                      onSearchChanged: (value) =>
                          setState(() => _query = value.trim().toLowerCase()),
                      nearestFirst: _nearestFirst,
                      onSortPressed: () =>
                          setState(() => _nearestFirst = !_nearestFirst),
                    ),
                    const SizedBox(height: 12),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 18),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Nearby Cafés',
                              style: TextStyle(
                                fontSize: 23,
                                fontWeight: FontWeight.w800,
                                color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                              ),
                            ),
                          ),
                          IconButton(
                            tooltip: 'Scan table QR',
                            color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                            onPressed: () => TableMenuOrderingScreen.open(context, ref),
                            icon: const Icon(Icons.qr_code_scanner_rounded),
                          ),
                          TextButton(
                            onPressed: () => AppShellController.selectTab(
                              HeyLaneTab.laneMaps,
                              categoryFilter: 'Cafés',
                            ),
                            child: Text(
                              'View Map ›',
                              style: TextStyle(color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              ...nearby.when(
                loading: () => [
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.all(36),
                      child: Center(
                        child: CircularProgressIndicator(color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                      ),
                    ),
                  ),
                ],
                error: (error, stack) => [
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        children: [
                          const Text('Could not load cafés. Please try again.'),
                          TextButton(
                            onPressed: () => ref
                                .read(nearbyControllerProvider.notifier)
                                .refresh(),
                            child: const Text('Retry'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                data: (snapshot) {
                  final cafes = snapshot.branches
                      .where(_isCafe)
                      .where(
                        (b) => '${b.businessName} ${b.branchName} ${b.address}'
                            .toLowerCase()
                            .contains(_query),
                      )
                      .toList();
                  cafes.sort(
                    (a, b) => _nearestFirst
                        ? (a.distanceKm ?? double.infinity).compareTo(
                            b.distanceKm ?? double.infinity,
                          )
                        : a.businessName.toLowerCase().compareTo(
                            b.businessName.toLowerCase(),
                          ),
                  );
                  if (cafes.isEmpty) {
                    return [
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Text(
                            _query.isEmpty
                                ? 'No cafés available in this area yet.'
                                : 'No cafés match your search.',
                            textAlign: TextAlign.center,
                          ),
                        ),
                      ),
                    ];
                  }
                  return [
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      sliver: SliverList.builder(
                        itemCount: cafes.length,
                        itemBuilder: (_, index) => _CafeCard(
                          branch: cafes[index],
                          onTap: () => _open(cafes[index]),
                        ),
                      ),
                    ),
                  ];
                },
              ),
              const SliverToBoxAdapter(child: SizedBox(height: 130)),
            ],
          ),
        ),
      ),
    );
  }
}

BoxDecoration _cardDecoration(BuildContext context, double radius) => BoxDecoration(
  color: context.heyLane.surface,
  borderRadius: BorderRadius.circular(radius),
  boxShadow: const [
    BoxShadow(color: Color(0x100F3027), blurRadius: 16, offset: Offset(0, 6)),
  ],
);

class _CafeCard extends StatelessWidget {
  const _CafeCard({required this.branch, required this.onTap});
  final NearbyBranch branch;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final photos = [
      branch.coverUrl,
      ...branch.coverPhotos,
      branch.logoUrl,
    ].whereType<String>().where((url) => url.trim().isNotEmpty);
    final photo = photos.firstOrNull;
    final frame = Container(
      color: context.heyLane.adaptive(const Color(0xFFF2EEE8), HeyLaneAppearance.darkRaised),
      foregroundDecoration: BoxDecoration(
        border: Border.all(color: context.heyLane.adaptive(const Color(0xFFE3DDD4), HeyLaneAppearance.darkOutline)),
        borderRadius: BorderRadius.circular(16),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DecoratedBox(
        decoration: _cardDecoration(context, 24),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      width: MediaQuery.sizeOf(context).width < 360 ? 100 : 124,
                      height: 116,
                      child: photo == null
                          ? frame
                          : Image.network(
                              photo,
                              fit: BoxFit.cover,
                              loadingBuilder: (_, child, progress) =>
                                  progress == null ? child : frame,
                              errorBuilder: (_, error, stack) => frame,
                            ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          branch.businessName,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(
                              Icons.location_on_outlined,
                              size: 16,
                              color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                            ),
                            const SizedBox(width: 3),
                            Expanded(
                              child: Text(
                                branch.address.isNotEmpty
                                    ? branch.address
                                    : branch.branchName,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: context.heyLane.adaptive(const Color(0xFF59605D), HeyLaneAppearance.darkMuted),
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (branch.openingHours?.isNotEmpty ?? false) ...[
                          const SizedBox(height: 6),
                          Text(
                            branch.openingHours!,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 12, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                          ),
                        ],
                        if (branch.distanceKm != null) ...[
                          const SizedBox(height: 7),
                          Text(
                            '${branch.distanceKm!.toStringAsFixed(1)} km away',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  Icon(Icons.chevron_right, color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText), size: 22),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
