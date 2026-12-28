import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preferences/nav_haptics_provider.dart';
import 'dart:ui' show ImageFilter;
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/directory_filter_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/features/nearby/domain/directory_category.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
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
  DirectoryFilterState _filterState = const DirectoryFilterState();
  bool get _isStayDirectory =>
      const {'stay', 'hotel', 'stays'}.contains(widget.categoryKey);

  String _stayBookingMode = 'all'; // all | full_day | hourly

  String _subtitleForKey(BuildContext context, String key) {
    return switch (key) {
      'restaurant' => context.tr('Great food, memorable dining!'),
      'stay' || 'hotel' || 'stays' => context.tr('Comfortable stays nearby!'),
      'salon' => context.tr('Fresh looks, self-care!'),
      'kirana' => context.tr('Daily essentials & groceries!'),
      'pharmacy' => context.tr('Medicines & health essentials!'),
      'clinic' => context.tr('Trusted care near you!'),
      _ => context.tr('Explore trusted places nearby!'),
    };
  }

  bool get _useCafeDirectoryStyle =>
      widget.categoryKey == 'stay' ||
      widget.categoryKey == 'salon' ||
      widget.categoryKey == 'restaurant';

  void _openBranchPlace(NearbyBranch b, {int? selectedPackHours}) {
    AppShellController.pushNamed(
      context,
      '/place',
      arguments: {
        'businessId': b.businessId,
        'branchId': b.id,
        'businessType': widget.categoryKey == 'stay'
            ? 'HOTEL'
            : (widget.categoryKey == 'salon'
                  ? 'SALON'
                  : (widget.categoryKey == 'cafe'
                        ? 'CAFE'
                        : (widget.categoryKey == 'restaurant'
                              ? 'RESTAURANT'
                              : b.category))),
        'category': b.category,
        'phone': b.phone,
        'placeName': b.businessName,
        'categoryEyebrow': b.category ?? widget.categoryTitle,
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
        if (_isStayDirectory) 'stayModeFilter': _stayBookingMode,
        if (_isStayDirectory && (_stayBookingMode == 'hourly' || selectedPackHours != null))
          'preferHourly': true,
        if (_isStayDirectory && selectedPackHours != null)
          'selectedPackHours': selectedPackHours,
      },
    );
  }

  Future<void> _refresh() async {
    ref.invalidate(categoryBannersProvider(widget.categoryKey));
    ref.invalidate(savedBranchIdsProvider);
    if (widget.categoryKey == 'salon') {
      ref.invalidate(salonBookingsProvider);
    }
    await ref.read(nearbyControllerProvider.notifier).refresh();
  }

  bool _matchesCategory(NearbyBranch branch) {
    final dirCat = directoryCategoryFor(branch.category);
    if (dirCat != null) {
      return switch (widget.categoryKey) {
        'cafe' => dirCat == 'cafe',
        'restaurant' => dirCat == 'restaurant',
        'stay' || 'hotel' || 'stays' => dirCat == 'stay',
        'grocery' => dirCat == 'grocery',
        'pharmacy' => dirCat == 'pharmacy',
        'clinic' => dirCat == 'clinic',
        'salon' => dirCat == 'salon',
        'ride' => dirCat == 'ride',
        _ => true,
      };
    }

    final cat = (branch.category ?? '').toLowerCase();
    final name = branch.businessName.toLowerCase();
    final branchName = branch.branchName.toLowerCase();
    final combined = '$cat $name $branchName';
    final isRestroBranch = RegExp(r'restro[_ -]?(caf[eé]|hotel)').hasMatch(cat);

    switch (widget.categoryKey) {
      case 'cafe':
        return RegExp(r'restro[_ -]?caf[eé]').hasMatch(cat) ||
            combined.contains('cafe') ||
            combined.contains('café') ||
            combined.contains('coffee') ||
            combined.contains('bakery') ||
            combined.contains('roastery') ||
            combined.contains('tea');
      case 'restaurant':
        return isRestroBranch ||
            combined.contains('restaurant') ||
            combined.contains('dining') ||
            combined.contains('kitchen') ||
            combined.contains('bistro') ||
            combined.contains('food') ||
            combined.contains('eatery');
      case 'stay':
        if (isRestroBranch) return false;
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
    final savedIds = ref.watch(savedBranchIdsProvider).value ?? const <String>{};
    final location = ref.watch(userLocationProvider.select((s) => s.location));
    final cityLabel = location?.label.split(',').first.trim() ?? '';
    final rawBranches = nearbyAsync.value?.branches ?? const <NearbyBranch>[];
    final searchMatched = rawBranches.where(_matchesCategory).where((b) {
      if (_searchQuery.isEmpty) return true;
      return '${b.businessName} ${b.branchName} ${b.address} ${b.tagline ?? ''}'
          .toLowerCase()
          .contains(_searchQuery);
    }).toList();
    final filteredBase = applyDirectoryFiltersAndSort(searchMatched, _filterState, savedIds);
    final filteredMatching = !_isStayDirectory
        ? filteredBase
        : _stayBookingMode == 'hourly'
            ? filteredBase.where((b) => b.icons['stayHourly'] == 'true').toList()
            : _stayBookingMode == 'full_day'
                ? filteredBase.where((b) => b.icons['stayFullDay'] != 'false').toList()
                : filteredBase;
    final searchHint = widget.categoryKey == 'stay'
        ? (cityLabel.isNotEmpty
            ? context.tr('Search hotels in {0}...', {'0': cityLabel})
            : context.tr('Search hotels or locations…'))
        : widget.categoryKey == 'salon'
            ? (cityLabel.isNotEmpty
                ? context.tr('Search salons in {0}...', {'0': cityLabel})
                : context.tr('Search salons or locations…'))
            : widget.categoryKey == 'restaurant'
                ? (cityLabel.isNotEmpty
                    ? context.tr('Search restaurants in {0}...', {'0': cityLabel})
                    : context.tr('Search restaurants or locations…'))
                : context.tr('Search {0} or locations…', {
                    '0': widget.categoryTitle.toLowerCase(),
                  });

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
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    CategoryDirectoryHeader(
                      category: widget.categoryKey,
                      title: widget.categoryTitle,
                      subtitle: _subtitleForKey(context, widget.categoryKey),
                      count: filteredMatching.length,
                      searchHint: searchHint,
                      onSearchChanged: (value) =>
                          setState(() => _searchQuery = value.trim().toLowerCase()),
                      onMapPressed: () => AppShellController.selectTab(
                        HeyLaneTab.laneMaps,
                        categoryFilter: widget.categoryTitle,
                      ),
                      filterAction: DirectoryFilterButton(
                        state: _filterState,
                        savedCount: savedIds.length,
                        onChanged: (next) => setState(() => _filterState = next),
                      ),
                      filterBar: _isStayDirectory
                          ? _LiquidGlassStayModeBar(
                              selectedMode: _stayBookingMode,
                              hourlyCount: filteredBase
                                  .where((b) => b.icons['stayHourly'] == 'true')
                                  .length,
                              onSelect: (mode) {
                                if (mode != _stayBookingMode) {
                                  if (ref.read(navVibrationEnabledProvider)) {
                                    HapticFeedback.lightImpact();
                                  }
                                  setState(() => _stayBookingMode = mode);
                                }
                              },
                            )
                          : null,
                    ),
                    if (_useCafeDirectoryStyle) const SizedBox(height: 12),
                  ],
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
                data: (_) {
                  final matching = filteredMatching;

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
                            _isStayDirectory && _stayBookingMode == 'hourly'
                                ? context.tr('No hotels offering hourly stays yet.')
                                : _isStayDirectory && _stayBookingMode == 'full_day'
                                    ? context.tr('No hotels offering full-day stays yet.')
                                    : _filterState.savedOnly
                                        ? context.tr('No saved places yet. Tap the bookmark icon on any card to save it.')
                                        : _filterState.activeFilterCount > 0
                                            ? context.tr('No places match the active filters.')
                                            : _searchQuery.isEmpty
                                                ? context.tr('No registered {0} yet', {
                                                    '0': widget.categoryTitle.toLowerCase(),
                                                  })
                                                : context.tr('No places match your search.'),
                            style: HeyLaneType.title3(color: context.heyLane.text),
                            textAlign: TextAlign.center,
                          ),
                          if (_isStayDirectory && _stayBookingMode != 'all') ...[
                            const SizedBox(height: 10),
                            TextButton(
                              onPressed: () => setState(() => _stayBookingMode = 'all'),
                              child: Text(context.tr('Show All Hotels')),
                            ),
                          ] else if (_filterState.activeFilterCount > 0) ...[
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
                    );
                  }

                  if (_useCafeDirectoryStyle) {
                    return SliverPadding(
                      padding: const EdgeInsets.fromLTRB(12, 0, 12, 130),
                      sliver: SliverList.builder(
                        itemCount: matching.length,
                        itemBuilder: (_, index) {
                          final b = matching[index];
                          return DirectoryPlaceCard(
                            branch: b,
                            stayModeFilter: _isStayDirectory ? _stayBookingMode : null,
                            onSelectHourlyTier: _isStayDirectory
                                ? (hrs) {
                                    HapticFeedback.selectionClick();
                                    _openBranchPlace(b, selectedPackHours: hrs);
                                  }
                                : null,
                            isSaved: isBranchSaved(b, savedIds),
                            onToggleSave: () => toggleDirectorySavedBranch(ref, b),
                            onTap: () => _openBranchPlace(b),
                            fallbackIcon: switch (widget.categoryKey) {
                              'stay' => Icons.hotel_outlined,
                              'salon' => Icons.content_cut_rounded,
                              'restaurant' => Icons.restaurant_rounded,
                              _ => Icons.storefront_outlined,
                            },
                          );
                        },
                      ),
                    );
                  }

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
                          onTap: () => _openBranchPlace(b),
                          child: Container(
                            decoration: HeyLaneElevation.cardDecoration(context,
                              borderRadius: HeyLaneRadius.borderL,
                            ),
                            padding: const EdgeInsets.all(16),
                            child: IntrinsicHeight(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  // Business Avatar / Thumbnail
                                  Align(
                                    alignment: Alignment.topLeft,
                                    child: HeyLaneAvatar(
                                      name: b.businessName,
                                      size: 54,
                                      imageUrl: b.logoUrl,
                                      borderRadius: 14,
                                    ),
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
                                        if (b.tagline != null && b.tagline!.trim().isNotEmpty) ...[
                                          const SizedBox(height: 2),
                                          Text(
                                            b.tagline!.trim(),
                                            style: HeyLaneType.caption(
                                              color: context.heyLane.accent,
                                            ).copyWith(fontWeight: FontWeight.w600),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ],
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
                                          if (b.isOpen != null)
                                            Container(
                                              padding: const EdgeInsets.symmetric(
                                                horizontal: 8,
                                                vertical: 3,
                                              ),
                                              decoration: BoxDecoration(
                                                color: (b.isOpen! ? HeyLaneColors.openGreen : const Color(0xFFDC2626))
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
                                                    decoration: BoxDecoration(
                                                      color: b.isOpen! ? HeyLaneColors.openGreen : const Color(0xFFDC2626),
                                                      shape: BoxShape.circle,
                                                    ),
                                                  ),
                                                  const SizedBox(width: 5),
                                                  Text(
                                                    b.isOpen! ? context.tr('Open') : context.tr('Closed'),
                                                    style: HeyLaneType.caption(
                                                      color: b.isOpen! ? HeyLaneColors.openGreen : const Color(0xFFDC2626),
                                                    ).copyWith(
                                                      fontWeight: FontWeight.w600,
                                                    ),
                                                  ),
                                                ],
                                              ),
                                            ),
                                          if (b.isOpen != null) const SizedBox(width: 8),
                                          Text(
                                            distance,
                                            style: HeyLaneType.caption(
                                              color: context.heyLane.muted,
                                            ),
                                          ),
                                        ],
                                      ),
                                      if (b.description != null && b.description!.trim().isNotEmpty) ...[
                                        const SizedBox(height: 6),
                                        Text(
                                          b.description!.trim(),
                                          style: HeyLaneType.caption(
                                            color: context.heyLane.secondaryText,
                                          ),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Column(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    DirectoryBookmarkButton(
                                      saved: isBranchSaved(b, savedIds),
                                      onTap: () => toggleDirectorySavedBranch(ref, b),
                                    ),
                                    Icon(
                                      Icons.chevron_right,
                                      color: context.heyLane.subtle,
                                      size: 22,
                                    ),
                                  ],
                                ),
                              ],
                            ),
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

  // ignore: unused_element
  Widget _buildUpcomingSalonBookingsSliver(BuildContext context) {
    final salonAsync = ref.watch(salonBookingsProvider);
    final upcoming = (salonAsync.value ?? const <Map<String, dynamic>>[])
        .where((b) {
          final st = (b['status'] ?? 'pending').toString().toLowerCase();
          return st == 'pending' || st == 'confirmed';
        })
        .toList();
    if (upcoming.isEmpty) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }

    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  context.tr('Upcoming Bookings'),
                  style: HeyLaneType.title3(color: context.heyLane.text),
                ),
                TextButton(
                  onPressed: () => Navigator.of(context, rootNavigator: true).push(
                    MaterialPageRoute(builder: (_) => const MyBookingsScreen()),
                  ),
                  child: Text(
                    context.tr('All bookings'),
                    style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 110,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: upcoming.length,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (_, i) {
                  final b = upcoming[i];
                  final service = (b['serviceName'] ?? context.tr('Salon Appointment')).toString();
                  final salonName = (b['businessName'] ?? context.tr('Salon')).toString();
                  final date = (b['date'] ?? '').toString();
                  final time = (b['timeSlot'] ?? '').toString();
                  final status = (b['status'] ?? 'pending').toString();
                  return Container(
                    width: 248,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: context.heyLane.surface,
                      borderRadius: HeyLaneRadius.borderM,
                      border: Border.all(color: context.heyLane.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                salonName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: HeyLaneType.label(color: context.heyLane.text),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: status == 'confirmed'
                                    ? HeyLaneColors.emerald.withValues(alpha: 0.14)
                                    : HeyLaneColors.gold.withValues(alpha: 0.18),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                status.toUpperCase(),
                                style: HeyLaneType.caption(
                                  color: status == 'confirmed'
                                      ? HeyLaneColors.emerald
                                      : HeyLaneColors.gold,
                                ).copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                              ),
                            ),
                          ],
                        ),
                        Text(
                          service,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: HeyLaneType.bodyS(color: context.heyLane.muted),
                        ),
                        Row(
                          children: [
                            Icon(Icons.event_rounded, size: 13, color: context.heyLane.muted),
                            const SizedBox(width: 4),
                            Text(
                              '$date · $time',
                              style: HeyLaneType.caption(color: context.heyLane.text),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LiquidGlassStayModeBar extends StatelessWidget {
  final String selectedMode;
  final int hourlyCount;
  final ValueChanged<String> onSelect;

  const _LiquidGlassStayModeBar({
    required this.selectedMode,
    required this.hourlyCount,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final options = <(String, String, IconData)>[
      ('all', context.tr('All Hotels'), Icons.hotel_rounded),
      ('full_day', context.tr('Full Day'), Icons.nights_stay_rounded),
      (
        'hourly',
        hourlyCount > 0
            ? '${context.tr('Hourly')} ($hourlyCount)'
            : context.tr('Hourly'),
        Icons.schedule_rounded,
      ),
    ];
    final activeIndex = switch (selectedMode) {
      'full_day' => 1,
      'hourly' => 2,
      _ => 0,
    };

    return RepaintBoundary(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(999),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
          child: Container(
            height: 48,
            padding: const EdgeInsets.all(4.5),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(999),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: isDark
                    ? [
                        const Color(0xFF24302D).withValues(alpha: 0.78),
                        const Color(0xFF151D1B).withValues(alpha: 0.68),
                      ]
                    : [
                        Colors.white.withValues(alpha: 0.88),
                        Colors.white.withValues(alpha: 0.64),
                      ],
              ),
              border: Border.all(
                color: isDark
                    ? Colors.white.withValues(alpha: 0.16)
                    : Colors.white.withValues(alpha: 0.94),
                width: 1.1,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: isDark ? 0.30 : 0.07),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                ),
                BoxShadow(
                  color: const Color(0xFF006B57)
                      .withValues(alpha: isDark ? 0.10 : 0.05),
                  blurRadius: 12,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final segmentWidth = constraints.maxWidth / options.length;
                return Stack(
                  children: [
                    // Buttery-smooth gliding Liquid Glass active pill
                    AnimatedPositioned(
                      duration: const Duration(milliseconds: 300),
                      curve: Curves.easeOutQuart,
                      left: activeIndex * segmentWidth,
                      top: 0,
                      bottom: 0,
                      width: segmentWidth,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(999),
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: isDark
                                ? const [
                                    Color(0xFF127A5E),
                                    Color(0xFF0A4F3C),
                                  ]
                                : const [
                                    Color(0xFF0A634C),
                                    Color(0xFF063D2F),
                                  ],
                          ),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.30),
                            width: 0.9,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF006B57)
                                  .withValues(alpha: isDark ? 0.44 : 0.28),
                              blurRadius: 14,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                      ),
                    ),
                    // Interactive segments with smooth color & weight transitions
                    Row(
                      children: [
                        for (final opt in options)
                          Expanded(
                            child: GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onTap: () {
                                if (selectedMode != opt.$1) {
                                  onSelect(opt.$1);
                                }
                              },
                              child: Center(
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 6),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      TweenAnimationBuilder<Color?>(
                                        duration: const Duration(milliseconds: 240),
                                        curve: Curves.easeOutCubic,
                                        tween: ColorTween(
                                          end: selectedMode == opt.$1
                                              ? Colors.white
                                              : context.heyLane.muted,
                                        ),
                                        builder: (context, color, _) => Icon(
                                          opt.$3,
                                          size: 14,
                                          color: color,
                                        ),
                                      ),
                                      const SizedBox(width: 5),
                                      Flexible(
                                        child: AnimatedDefaultTextStyle(
                                          duration: const Duration(milliseconds: 240),
                                          curve: Curves.easeOutCubic,
                                          style: TextStyle(
                                            fontFamily: 'Geist',
                                            fontSize: 12.5,
                                            fontWeight: selectedMode == opt.$1
                                                ? FontWeight.w800
                                                : FontWeight.w600,
                                            letterSpacing: -0.1,
                                            color: selectedMode == opt.$1
                                                ? Colors.white
                                                : context.heyLane.text,
                                          ),
                                          child: Text(
                                            opt.$2,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}
