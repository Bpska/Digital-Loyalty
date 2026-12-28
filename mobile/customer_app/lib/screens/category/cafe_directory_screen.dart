import 'dart:convert';

import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/utils/time_format.dart';
import 'package:scanloyal_customer/screens/category/directory_filter_bar.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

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
  DirectoryFilterState _filterState = const DirectoryFilterState();

  bool _isCafe(NearbyBranch b) {
    final dirCat = directoryCategoryFor(b.category);
    if (dirCat != null) return dirCat == 'cafe';
    return RegExp(
      r'cafe|café|coffee|bakery|roastery|\btea\b',
      caseSensitive: false,
    ).hasMatch('${b.category ?? ''} ${b.businessName} ${b.branchName}');
  }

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
      'logoUrl': b.logoUrl,
      'coverPhotos': b.coverPhotos,
      'description': b.description ?? b.tagline,
      'featuredQuote': b.featuredQuote,
      'offerPrice': b.offerPrice,
      'offerText': b.offerText,
      'openingHours': b.openingHours,
      'openingHoursTimeFormat': b.openingHoursTimeFormat,
      'address': b.address,
      'latitude': b.latitude,
      'longitude': b.longitude,
    },
  );

  @override
  Widget build(BuildContext context) {
    final nearby = ref.watch(nearbyControllerProvider);
    final savedIds = ref.watch(savedBranchIdsProvider).value ?? const <String>{};
    final location = ref.watch(userLocationProvider.select((s) => s.location));
    final allBranches = nearby.value?.branches ?? const <NearbyBranch>[];
    final searchMatched = allBranches
        .where(_isCafe)
        .where(
          (b) => '${b.businessName} ${b.branchName} ${b.address} ${b.tagline ?? ''}'
              .toLowerCase()
              .contains(_query),
        )
        .toList();
    final cafes = applyDirectoryFiltersAndSort(searchMatched, _filterState, savedIds);
    final cityLabel = location?.label.split(',').first.trim() ?? '';
    final searchHint = cityLabel.isNotEmpty
        ? context.tr('Search cafés in {0}...', {'0': cityLabel})
        : context.tr('Search cafés or locations…');

    return Scaffold(
      backgroundColor: context.heyLane.adaptive(_paper, HeyLaneAppearance.darkBackground),
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(categoryBannersProvider('cafe'));
            ref.invalidate(savedBranchIdsProvider);
            await ref.read(nearbyControllerProvider.notifier).refresh();
          },
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    CategoryDirectoryHeader(
                      category: 'cafe',
                      title: context.tr('Cafés'),
                      subtitle: context.tr('Great coffee, good vibes!'),
                      count: cafes.length,
                      searchHint: searchHint,
                      onSearchChanged: (value) =>
                          setState(() => _query = value.trim().toLowerCase()),
                      onMapPressed: () => AppShellController.selectTab(
                        HeyLaneTab.laneMaps,
                        categoryFilter: 'Cafés',
                      ),
                      filterAction: DirectoryFilterButton(
                        state: _filterState,
                        savedCount: savedIds.length,
                        onChanged: (next) => setState(() => _filterState = next),
                      ),
                    ),
                    const SizedBox(height: 12),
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
                data: (_) {
                  if (cafes.isEmpty) {
                    return [
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Column(
                            children: [
                              Text(
                                _filterState.savedOnly
                                    ? context.tr('No saved cafés yet. Tap the bookmark icon on any café card to save it.')
                                    : _filterState.activeFilterCount > 0
                                        ? context.tr('No cafés match the active filters.')
                                        : _query.isEmpty
                                            ? context.tr('No cafés available in this area yet.')
                                            : context.tr('No cafés match your search.'),
                                textAlign: TextAlign.center,
                              ),
                              if (_filterState.activeFilterCount > 0) ...[
                                const SizedBox(height: 10),
                                TextButton(
                                  onPressed: () => setState(
                                    () => _filterState = DirectoryFilterState(sortMode: _filterState.sortMode),
                                  ),
                                  child: Text(context.tr('Clear Filters')),
                                ),
                              ],
                            ],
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
                        itemBuilder: (_, index) {
                          final branch = cafes[index];
                          return DirectoryPlaceCard(
                            branch: branch,
                            isSaved: isBranchSaved(branch, savedIds),
                            onToggleSave: () => toggleDirectorySavedBranch(ref, branch),
                            onTap: () => _open(branch),
                          );
                        },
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

class DirectoryPlaceCard extends StatelessWidget {
  const DirectoryPlaceCard({
    super.key,
    required this.branch,
    required this.isSaved,
    required this.onToggleSave,
    required this.onTap,
    this.fallbackIcon,
    this.stayModeFilter,
    this.onSelectHourlyTier,
  });

  final NearbyBranch branch;
  final bool isSaved;
  final VoidCallback onToggleSave;
  final VoidCallback onTap;
  final IconData? fallbackIcon;
  final String? stayModeFilter;
  final ValueChanged<int>? onSelectHourlyTier;

  List<({int packHours, num tariffRate})> _parseHourlyTiers() {
    final raw = branch.icons['hourlyTiers'];
    if (raw != null && raw.isNotEmpty) {
      try {
        final decoded = jsonDecode(raw);
        if (decoded is List) {
          final parsed = <({int packHours, num tariffRate})>[];
          for (final item in decoded) {
            if (item is Map) {
              final hrs = (item['packHours'] as num?)?.toInt() ?? 0;
              final rate = num.tryParse(item['tariffRate']?.toString() ?? '') ?? 0;
              if (hrs > 0 && rate > 0) {
                parsed.add((packHours: hrs, tariffRate: rate));
              }
            }
          }
          if (parsed.isNotEmpty) {
            parsed.sort((a, b) => a.packHours.compareTo(b.packHours));
            return parsed;
          }
        }
      } catch (_) {}
    }
    final fallbackRate = num.tryParse(branch.icons['hourlyStartingPrice'] ?? '') ?? 0;
    final fallbackHours = int.tryParse(branch.icons['hourlyPackHours'] ?? '3') ?? 3;
    if (branch.icons['stayHourly'] == 'true' && fallbackRate > 0) {
      return [(packHours: fallbackHours, tariffRate: fallbackRate)];
    }
    return const [];
  }

  @override
  Widget build(BuildContext context) {
    final photos = [
      branch.logoUrl,
      branch.coverUrl,
      ...branch.coverPhotos,
    ].whereType<String>().where((url) => url.trim().isNotEmpty).toList();
    final photo = photos.firstOrNull;
    final uploadedPhotoCount = branch.coverPhotos.where((u) => u.trim().isNotEmpty).length;
    final frame = Container(
      color: context.heyLane.adaptive(const Color(0xFFF2EEE8), HeyLaneAppearance.darkRaised),
      foregroundDecoration: BoxDecoration(
        border: Border.all(color: context.heyLane.adaptive(const Color(0xFFE3DDD4), HeyLaneAppearance.darkOutline)),
        borderRadius: BorderRadius.circular(16),
      ),
      alignment: Alignment.center,
      child: fallbackIcon != null
          ? Icon(
              fallbackIcon,
              size: 32,
              color: context.heyLane.adaptive(const Color(0xFF9AA39E), HeyLaneAppearance.darkMuted),
            )
          : null,
    );
    final thumbWidth = MediaQuery.sizeOf(context).width < 360 ? 100.0 : 124.0;
    final distText = formatDirectoryDistance(branch.distanceKm);
    final taglineText = branch.tagline?.trim() ?? '';
    final descriptionText = branch.description?.trim() ?? '';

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
              padding: const EdgeInsets.all(10),
              child: IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Align(
                      alignment: Alignment.topLeft,
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(16),
                        child: SizedBox(
                          width: thumbWidth,
                          height: 116,
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              if (photo == null)
                                frame
                              else
                                HeyLaneNetworkImage(
                                  url: photo,
                                  width: thumbWidth,
                                  height: 116,
                                  fit: BoxFit.cover,
                                  fallback: frame,
                                ),
                              if (uploadedPhotoCount > 1)
                                Positioned(
                                  left: 6,
                                  bottom: 6,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: const Color(0xCC064E3B),
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        const Icon(Icons.photo_camera_outlined, size: 11, color: Colors.white),
                                        const SizedBox(width: 4),
                                        Text(
                                          '$uploadedPhotoCount photos',
                                          style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700),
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
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                            ),
                          ),
                          if (taglineText.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              taglineText,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                              ),
                            ),
                          ],
                          const SizedBox(height: 4),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Icon(
                                Icons.location_on_outlined,
                                size: 15,
                                color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                              ),
                              const SizedBox(width: 3),
                              Expanded(
                                child: Text(
                                  branch.address.isNotEmpty
                                      ? branch.address
                                      : branch.branchName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: context.heyLane.adaptive(const Color(0xFF59605D), HeyLaneAppearance.darkMuted),
                                  ),
                                ),
                              ),
                              if (distText.isNotEmpty) ...[
                                const SizedBox(width: 6),
                                Text(
                                  distText,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          if (branch.isOpen != null || (branch.openingHours?.isNotEmpty ?? false)) ...[
                            const SizedBox(height: 5),
                            Row(
                              children: [
                                if (branch.isOpen != null) ...[
                                  Container(
                                    width: 7,
                                    height: 7,
                                    decoration: BoxDecoration(
                                      color: branch.isOpen! ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    branch.isOpen! ? context.tr('Open now') : context.tr('Closed'),
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: branch.isOpen! ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                                    ),
                                  ),
                                  if (branch.openingHours?.isNotEmpty ?? false)
                                    Text(
                                      ' · ',
                                      style: TextStyle(fontSize: 12, color: context.heyLane.muted),
                                    ),
                                ],
                                if (branch.openingHours?.isNotEmpty ?? false)
                                  Expanded(
                                    child: Text(
                                      formatBusinessHours(
                                        branch.openingHours!,
                                        timeFormat: branch.openingHoursTimeFormat,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ],
                          if (stayModeFilter == 'hourly' &&
                              branch.icons['stayHourly'] == 'true') ...[
                            Builder(
                              builder: (context) {
                                final tiers = _parseHourlyTiers();
                                if (tiers.isEmpty) return const SizedBox.shrink();
                                return Padding(
                                  padding: const EdgeInsets.only(top: 9),
                                  child: Row(
                                    children: [
                                      for (var i = 0; i < tiers.length; i++) ...[
                                        if (i > 0) const SizedBox(width: 8),
                                        Expanded(
                                          child: Material(
                                            color: context.heyLane.adaptive(
                                              Colors.white,
                                              HeyLaneAppearance.darkRaised,
                                            ),
                                            shape: RoundedRectangleBorder(
                                              borderRadius: BorderRadius.circular(10),
                                              side: BorderSide(
                                                color: context.heyLane.adaptive(
                                                  const Color(0xFFD6DDD9),
                                                  HeyLaneAppearance.darkOutline,
                                                ),
                                              ),
                                            ),
                                            child: InkWell(
                                              borderRadius: BorderRadius.circular(10),
                                              onTap: onSelectHourlyTier != null
                                                  ? () => onSelectHourlyTier!(tiers[i].packHours)
                                                  : onTap,
                                              child: Padding(
                                                padding: const EdgeInsets.symmetric(
                                                  vertical: 8,
                                                  horizontal: 6,
                                                ),
                                                child: Column(
                                                  mainAxisSize: MainAxisSize.min,
                                                  children: [
                                                    Text(
                                                      '₹${tiers[i].tariffRate.toStringAsFixed(0)}',
                                                      maxLines: 1,
                                                      overflow: TextOverflow.ellipsis,
                                                      style: TextStyle(
                                                        fontFamily: 'Geist',
                                                        fontSize: 14,
                                                        fontWeight: FontWeight.w800,
                                                        color: context.heyLane.adaptive(
                                                          _ink,
                                                          HeyLaneAppearance.darkText,
                                                        ),
                                                      ),
                                                    ),
                                                    const SizedBox(height: 1),
                                                    Text(
                                                      '${tiers[i].packHours}Hrs',
                                                      style: TextStyle(
                                                        fontFamily: 'Geist',
                                                        fontSize: 11,
                                                        fontWeight: FontWeight.w500,
                                                        color: context.heyLane.muted,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                );
                              },
                            ),
                          ] else if (branch.icons['stayFullDay'] == 'true' ||
                              branch.icons['stayHourly'] == 'true') ...[
                            const SizedBox(height: 7),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: [
                                if (branch.icons['stayFullDay'] == 'true' &&
                                    stayModeFilter != 'hourly')
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 9,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                        begin: Alignment.topLeft,
                                        end: Alignment.bottomRight,
                                        colors: context.heyLane.isDark
                                            ? [
                                                const Color(0xFF0F3D31)
                                                    .withValues(alpha: 0.72),
                                                const Color(0xFF0A2A22)
                                                    .withValues(alpha: 0.54),
                                              ]
                                            : [
                                                Colors.white
                                                    .withValues(alpha: 0.88),
                                                const Color(0xFFE6F4EF)
                                                    .withValues(alpha: 0.82),
                                              ],
                                      ),
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: context.heyLane.isDark
                                            ? Colors.white
                                                .withValues(alpha: 0.16)
                                            : const Color(0xFF006B57)
                                                .withValues(alpha: 0.22),
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withValues(
                                            alpha: context.heyLane.isDark
                                                ? 0.20
                                                : 0.04,
                                          ),
                                          blurRadius: 8,
                                          offset: const Offset(0, 2),
                                        ),
                                      ],
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.nights_stay_rounded,
                                          size: 12,
                                          color: context.heyLane.adaptive(
                                            _green,
                                            HeyLaneAppearance.darkAccent,
                                          ),
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          (branch.icons['fullDayStartingPrice'] ?? '')
                                                  .isNotEmpty
                                              ? 'Full Day · ₹${branch.icons['fullDayStartingPrice']}+'
                                              : context.tr('Full Day'),
                                          style: TextStyle(
                                            fontFamily: 'Geist',
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: context.heyLane.adaptive(
                                              _ink,
                                              HeyLaneAppearance.darkText,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                if (branch.icons['stayHourly'] == 'true' &&
                                    stayModeFilter != 'full_day')
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 9,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                        begin: Alignment.topLeft,
                                        end: Alignment.bottomRight,
                                        colors: context.heyLane.isDark
                                            ? [
                                                const Color(0xFF3E2D12)
                                                    .withValues(alpha: 0.78),
                                                const Color(0xFF281D0B)
                                                    .withValues(alpha: 0.60),
                                              ]
                                            : [
                                                Colors.white
                                                    .withValues(alpha: 0.90),
                                                const Color(0xFFFEF3DC)
                                                    .withValues(alpha: 0.85),
                                              ],
                                      ),
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: context.heyLane.isDark
                                            ? const Color(0xFFF5B321)
                                                .withValues(alpha: 0.30)
                                            : const Color(0xFFD97706)
                                                .withValues(alpha: 0.26),
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withValues(
                                            alpha: context.heyLane.isDark
                                                ? 0.20
                                                : 0.04,
                                          ),
                                          blurRadius: 8,
                                          offset: const Offset(0, 2),
                                        ),
                                      ],
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.schedule_rounded,
                                          size: 12,
                                          color: context.heyLane.isDark
                                              ? const Color(0xFFFCD34D)
                                              : const Color(0xFFB45309),
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          (branch.icons['hourlyStartingPrice'] ?? '')
                                                  .isNotEmpty
                                              ? 'Hourly ${branch.icons['hourlyPackHours'] ?? '3'}h · ₹${branch.icons['hourlyStartingPrice']}+'
                                              : context.tr('Hourly'),
                                          style: TextStyle(
                                            fontFamily: 'Geist',
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: context.heyLane.isDark
                                                ? const Color(0xFFFDE68A)
                                                : const Color(0xFF92400E),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ],
                          if (descriptionText.isNotEmpty) ...[
                            const SizedBox(height: 5),
                            Text(
                              descriptionText,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                color: context.heyLane.adaptive(const Color(0xFF59605D), HeyLaneAppearance.darkMuted),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    Column(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        DirectoryBookmarkButton(
                          saved: isSaved,
                          onTap: onToggleSave,
                        ),
                        Padding(
                          padding: const EdgeInsets.only(right: 2, bottom: 2),
                          child: Icon(
                            Icons.chevron_right,
                            color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                            size: 22,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
