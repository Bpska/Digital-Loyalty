import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// HeyLane Category Directory Screen
/// Opens when any of the 8 category tiles on the Home screen is tapped.
/// Fetches REAL businesses from the live backend API (/customer/nearby-branches),
/// filters them according to the selected category (Cafés, Restaurants, Stays, etc.),
/// and displays their details: Name, Category, Address, Distance, Open status, and contact.
class CategoryDirectoryScreen extends ConsumerStatefulWidget {
  final String categoryTitle;
  final HeyLaneIconName categoryIcon;
  final String categoryKey;

  const CategoryDirectoryScreen({
    super.key,
    required this.categoryTitle,
    required this.categoryIcon,
    required this.categoryKey,
  });

  @override
  ConsumerState<CategoryDirectoryScreen> createState() =>
      _CategoryDirectoryScreenState();
}

class _CategoryDirectoryScreenState
    extends ConsumerState<CategoryDirectoryScreen> {
  String _searchQuery = '';
  bool _nearestFirst = true;

  Future<void> _refresh() async {
    ref.invalidate(categoryBannersProvider(widget.categoryKey));
    await ref.read(nearbyControllerProvider.notifier).refresh();
  }

  bool _matchesCategory(NearbyBranch branch) {
    final cat = (branch.category ?? '').toLowerCase();
    final name = branch.businessName.toLowerCase();
    final branchName = branch.branchName.toLowerCase();
    final combined = '$cat $name $branchName';

    switch (widget.categoryKey) {
      case 'cafe':
        return combined.contains('cafe') ||
            combined.contains('café') ||
            combined.contains('coffee') ||
            combined.contains('bakery') ||
            combined.contains('roastery') ||
            combined.contains('tea');
      case 'restaurant':
        return combined.contains('restaurant') ||
            combined.contains('dining') ||
            combined.contains('kitchen') ||
            combined.contains('bistro') ||
            combined.contains('food') ||
            combined.contains('eatery');
      case 'stay':
        return combined.contains('hotel') ||
            combined.contains('stay') ||
            combined.contains('resort') ||
            combined.contains('palace') ||
            combined.contains('lodge') ||
            combined.contains('inn') ||
            combined.contains('suites') ||
            combined.contains('villa') ||
            combined.contains('hostel');
      case 'grocery':
        return combined.contains('kirana') ||
            combined.contains('mart') ||
            combined.contains('grocery') ||
            combined.contains('store') ||
            combined.contains('super');
      case 'pharmacy':
        return combined.contains('pharmacy') ||
            combined.contains('med') ||
            combined.contains('chemist') ||
            combined.contains('drug');
      case 'clinic':
        return combined.contains('clinic') ||
            combined.contains('hospital') ||
            combined.contains('doctor') ||
            combined.contains('health') ||
            combined.contains('dental');
      case 'salon':
        return combined.contains('salon') ||
            combined.contains('spa') ||
            combined.contains('beauty') ||
            combined.contains('hair');
      case 'ride':
        return combined.contains('ride') ||
            combined.contains('auto') ||
            combined.contains('cab');
      default:
        return true;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.categoryKey == 'cafe') return const CafeDirectoryScreen();
    final nearbyAsync = ref.watch(nearbyControllerProvider);

    return Scaffold(
      backgroundColor: context.heyLane.adaptive(categoryHeaderPaper, HeyLaneAppearance.darkBackground),
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: _refresh,
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: CategoryDirectoryHeader(
                  category: widget.categoryKey,
                  searchHint: context.tr('Search {0} or locations…', {
                    '0': widget.categoryTitle.toLowerCase(),
                  }),
                  onSearchChanged: (value) =>
                      setState(() => _searchQuery = value.trim().toLowerCase()),
                  nearestFirst: _nearestFirst,
                  onSortPressed: () =>
                      setState(() => _nearestFirst = !_nearestFirst),
                ),
              ),
              nearbyAsync.when<Widget>(
                loading: () => SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 100),
                  sliver: SliverList.separated(
                    itemCount: 4,
                    separatorBuilder: (_, __) => const SizedBox(height: 14),
                    itemBuilder: (_, __) => Container(
                      height: 100,
                      decoration: HeyLaneElevation.cardDecoration(context,
                        borderRadius: HeyLaneRadius.borderL,
                      ),
                      padding: const EdgeInsets.all(16),
                      child: const Row(
                        children: [
                          HeyLaneSkeletonLoader(
                            width: 60,
                            height: 60,
                            borderRadius: HeyLaneRadius.borderM,
                          ),
                          SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                HeyLaneSkeletonLoader(width: 140, height: 18),
                                SizedBox(height: 8),
                                HeyLaneSkeletonLoader(width: 200, height: 14),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                error: (err, _) => SliverFillRemaining(
                  hasScrollBody: false,
                  child: HeyLaneErrorState(
                    message: context.tr(
                      'Could not connect to live backend. Please ensure the server is running.',
                    ),
                    onRetry: _refresh,
                  ),
                ),
                data: (snapshot) {
                  final allBranches = snapshot.branches;
                  // Filter strictly by category — no cross-category dummy fallback
                  var matching = allBranches.where(_matchesCategory).toList();

                  // Apply search query filter
                  if (_searchQuery.isNotEmpty) {
                    matching = matching.where((b) {
                      return '${b.businessName} ${b.branchName} ${b.address}'
                          .toLowerCase()
                          .contains(_searchQuery);
                    }).toList();
                  }

                  if (matching.isEmpty) {
                    return SliverFillRemaining(
                      hasScrollBody: false,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            width: 64,
                            height: 64,
                            decoration: BoxDecoration(
                              color: context.heyLane.surface,
                              borderRadius: HeyLaneRadius.borderFull,
                              border: Border.all(color: context.heyLane.border),
                            ),
                            child: Center(
                              child: HeyLaneIcon(
                                widget.categoryIcon,
                                size: 28,
                                color: context.heyLane.muted,
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Text(
                            _searchQuery.isEmpty
                                ? context.tr('No registered {0} yet', {
                                    '0': widget.categoryTitle.toLowerCase(),
                                  })
                                : context.tr('No places match your search.'),
                            style: HeyLaneType.title3(color: context.heyLane.text),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    );
                  }

                  matching.sort(
                    (a, b) => _nearestFirst
                        ? (a.distanceKm ?? double.infinity).compareTo(
                            b.distanceKm ?? double.infinity,
                          )
                        : a.businessName.toLowerCase().compareTo(
                            b.businessName.toLowerCase(),
                          ),
                  );

                  return SliverPadding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 120),
                    sliver: SliverList.separated(
                      itemCount: matching.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 14),
                      itemBuilder: (context, index) {
                        final b = matching[index];
                        final distance = b.distanceKm != null
                            ? context.tr("{0} km away", {
                                '0': b.distanceKm!.toStringAsFixed(1),
                              })
                            : (b.address.isNotEmpty ? b.address : '');

                        return GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () {
                            AppShellController.pushNamed(
                              context,
                              '/place',
                              arguments: {
                                'businessId': b.businessId,
                                'branchId': b.id,
                                'businessType': widget.categoryKey == 'stay'
                                    ? 'HOTEL'
                                    : (widget.categoryKey == 'cafe'
                                          ? 'CAFE'
                                          : (widget.categoryKey == 'restaurant'
                                                ? 'RESTAURANT'
                                                : b.category)),
                                'category': b.category,
                                'phone': b.phone,
                                'placeName': b.businessName,
                                'categoryEyebrow':
                                    b.category ?? widget.categoryTitle,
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
                          },
                          child: Container(
                            decoration: HeyLaneElevation.cardDecoration(context,
                              borderRadius: HeyLaneRadius.borderL,
                            ),
                            padding: const EdgeInsets.all(16),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                // Business Avatar / Thumbnail
                                HeyLaneAvatar(
                                  name: b.businessName,
                                  size: 54,
                                  image:
                                      (b.logoUrl != null &&
                                          b.logoUrl!.isNotEmpty)
                                      ? Image.network(
                                          b.logoUrl!,
                                          fit: BoxFit.cover,
                                        )
                                      : null,
                                ),
                                const SizedBox(width: 14),
                                // Details
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        b.businessName,
                                        style: HeyLaneType.title3(
                                          color: context.heyLane.text,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 4),
                                      if (b.branchName.isNotEmpty &&
                                          b.branchName != b.businessName) ...[
                                        Text(
                                          b.branchName,
                                          style: HeyLaneType.caption(
                                            color: context.heyLane.secondaryText,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        const SizedBox(height: 2),
                                      ],
                                      Text(
                                        b.address.isNotEmpty
                                            ? b.address
                                            : context.tr(
                                                'Address not provided',
                                              ),
                                        style: HeyLaneType.caption(
                                          color: context.heyLane.muted,
                                        ),
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 8),
                                      Row(
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 8,
                                              vertical: 3,
                                            ),
                                            decoration: BoxDecoration(
                                              color: HeyLaneColors.openGreen
                                                  .withValues(alpha: 0.12),
                                              borderRadius:
                                                  HeyLaneRadius.borderS,
                                            ),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Container(
                                                  width: 6,
                                                  height: 6,
                                                  decoration:
                                                      const BoxDecoration(
                                                        color: HeyLaneColors
                                                            .openGreen,
                                                        shape: BoxShape.circle,
                                                      ),
                                                ),
                                                const SizedBox(width: 5),
                                                Text(
                                                  context.tr('Open'),
                                                  style:
                                                      HeyLaneType.caption(
                                                        color: HeyLaneColors
                                                            .openGreen,
                                                      ).copyWith(
                                                        fontWeight:
                                                            FontWeight.w600,
                                                      ),
                                                ),
                                              ],
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          Text(
                                            distance,
                                            style: HeyLaneType.caption(
                                              color: context.heyLane.muted,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                Icon(
                                  Icons.chevron_right,
                                  color: context.heyLane.subtle,
                                  size: 22,
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
