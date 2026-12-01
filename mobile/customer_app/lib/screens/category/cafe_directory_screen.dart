import 'dart:async';
import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';
import 'package:scanloyal_customer/screens/category/forward_banner_slide.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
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

class _CafeDirectoryScreenState extends ConsumerState<CafeDirectoryScreen>
    with WidgetsBindingObserver {
  Timer? _timer;
  int _page = 0;
  String _query = '';
  bool _nearestFirst = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _startTimer();
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (!mounted || !TickerMode.valuesOf(context).enabled) {
        return;
      }
      setState(() => _page++);
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _startTimer();
    } else {
      _timer?.cancel();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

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
    final location = ref.watch(userLocationProvider);
    return Scaffold(
      backgroundColor: _paper,
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async =>
              ref.read(nearbyControllerProvider.notifier).refresh(),
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(18, 10, 18, 0),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          _GlassPill(
                            child: IconButton(
                              onPressed: () => Navigator.of(context).maybePop(),
                              tooltip: 'Back',
                              icon: const Icon(Icons.arrow_back, color: _ink),
                              constraints: const BoxConstraints.tightFor(
                                width: 48,
                                height: 48,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _GlassPill(
                              child: InkWell(
                                onTap: () => showCafeLocationSheet(context),
                                borderRadius: BorderRadius.circular(28),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 14,
                                  ),
                                  child: Row(
                                    children: [
                                      const Icon(
                                        Icons.location_on_outlined,
                                        size: 19,
                                        color: _green,
                                      ),
                                      const SizedBox(width: 7),
                                      Expanded(
                                        child: Text(
                                          location.location?.label ??
                                              'Choose your location',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 13,
                                            fontWeight: FontWeight.w600,
                                            color: _ink,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 4),
                                      const Icon(
                                        Icons.keyboard_arrow_down_rounded,
                                        size: 20,
                                        color: _green,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          _GlassPill(
                            child: IconButton(
                              onPressed: () => AppShellController.pushNamed(
                                context,
                                '/profile',
                              ),
                              tooltip: 'Profile',
                              icon: const Icon(
                                Icons.person_outline_rounded,
                                color: _green,
                              ),
                              constraints: const BoxConstraints.tightFor(
                                width: 48,
                                height: 48,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 22),
                      Row(
                        children: [
                          Expanded(
                            child: Container(
                              decoration: _cardDecoration(26),
                              child: TextField(
                                onChanged: (value) => setState(
                                  () => _query = value.trim().toLowerCase(),
                                ),
                                decoration: const InputDecoration(
                                  hintText: 'Search cafés or locations…',
                                  prefixIcon: Icon(Icons.search, color: _ink),
                                  border: InputBorder.none,
                                  contentPadding: EdgeInsets.symmetric(
                                    vertical: 16,
                                    horizontal: 14,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          IconButton.filledTonal(
                            style: IconButton.styleFrom(
                              backgroundColor: const Color(0xFFE0EFE1),
                              foregroundColor: _green,
                              padding: const EdgeInsets.all(15),
                            ),
                            tooltip: _nearestFirst
                                ? 'Sort cafés by name'
                                : 'Sort nearest first',
                            onPressed: () =>
                                setState(() => _nearestFirst = !_nearestFirst),
                            icon: Icon(
                              _nearestFirst ? Icons.tune : Icons.sort_by_alpha,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      DecoratedBox(
                        decoration: _cardDecoration(20),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(20),
                          child: AspectRatio(
                            aspectRatio: 2.05,
                            child: ForwardBannerSlide(
                              child: SizedBox.expand(
                                key: ValueKey(_page),
                                child: Image.asset(
                                  'assets/cafe/banner-${_page % 4 + 1}.png',
                                  semanticLabel:
                                      'Cafe banner ${_page % 4 + 1} of 4',
                                  fit: BoxFit.cover,
                                  errorBuilder: (_, error, stack) =>
                                      const ColoredBox(
                                        color: Color(0xFFF0E9DF),
                                      ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(
                          4,
                          (index) => InkWell(
                            onTap: () => setState(() {
                              _page += (index - _page % 4 + 4) % 4;
                            }),
                            child: Padding(
                              padding: const EdgeInsets.all(5),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 200),
                                width: index == _page % 4 ? 18 : 7,
                                height: 7,
                                decoration: BoxDecoration(
                                  color: index == _page % 4
                                      ? _green
                                      : const Color(0xFFD3CEC8),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          const Expanded(
                            child: Text(
                              'Nearby Cafés',
                              style: TextStyle(
                                fontSize: 23,
                                fontWeight: FontWeight.w800,
                                color: _ink,
                              ),
                            ),
                          ),
                          TextButton(
                            onPressed: () => AppShellController.selectTab(
                              HeyLaneTab.laneMaps,
                              categoryFilter: 'Cafés',
                            ),
                            child: const Text(
                              'View Map ›',
                              style: TextStyle(color: _green),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              ...nearby.when(
                loading: () => [
                  const SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.all(36),
                      child: Center(
                        child: CircularProgressIndicator(color: _green),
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

/// Individually clipped frosted surfaces keep blur out of the scrolling list.
class _GlassPill extends StatelessWidget {
  const _GlassPill({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(28);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: const [
          BoxShadow(
            color: Color(0x12062F2B),
            blurRadius: 16,
            offset: Offset(0, 5),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: radius,
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xEFFFFFFF), Color(0xB8E1EEE5)],
              ),
              border: Border.all(color: const Color(0xF2FFFFFF), width: 1.2),
            ),
            child: Material(color: Colors.transparent, child: child),
          ),
        ),
      ),
    );
  }
}

BoxDecoration _cardDecoration(double radius) => BoxDecoration(
  color: Colors.white,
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
      color: const Color(0xFFF2EEE8),
      foregroundDecoration: BoxDecoration(
        border: Border.all(color: const Color(0xFFE3DDD4)),
        borderRadius: BorderRadius.circular(16),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DecoratedBox(
        decoration: _cardDecoration(24),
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
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: _ink,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(
                              Icons.location_on_outlined,
                              size: 16,
                              color: _ink,
                            ),
                            const SizedBox(width: 3),
                            Expanded(
                              child: Text(
                                branch.address.isNotEmpty
                                    ? branch.address
                                    : branch.branchName,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: Color(0xFF59605D),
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
                            style: const TextStyle(fontSize: 12, color: _green),
                          ),
                        ],
                        if (branch.distanceKm != null) ...[
                          const SizedBox(height: 7),
                          Text(
                            '${branch.distanceKm!.toStringAsFixed(1)} km away',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: _ink,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right, color: _ink, size: 22),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
