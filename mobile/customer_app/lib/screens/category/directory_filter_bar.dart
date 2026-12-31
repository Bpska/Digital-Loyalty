import 'dart:ui' show ImageFilter;

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/storage/saved_places_store.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

enum DirectorySortMode { distance, nameAsc, openFirst }

class DirectoryFilterState {
  const DirectoryFilterState({
    this.sortMode = DirectorySortMode.distance,
    this.openNowOnly = false,
    this.savedOnly = false,
    this.maxDistanceKm,
    this.withPhotosOnly = false,
  });

  final DirectorySortMode sortMode;
  final bool openNowOnly;
  final bool savedOnly;
  final double? maxDistanceKm;
  final bool withPhotosOnly;

  int get activeFilterCount {
    var count = 0;
    if (openNowOnly) count++;
    if (savedOnly) count++;
    if (maxDistanceKm != null) count++;
    if (withPhotosOnly) count++;
    return count;
  }

  DirectoryFilterState copyWith({
    DirectorySortMode? sortMode,
    bool? openNowOnly,
    bool? savedOnly,
    double? maxDistanceKm,
    bool clearMaxDistance = false,
    bool? withPhotosOnly,
  }) {
    return DirectoryFilterState(
      sortMode: sortMode ?? this.sortMode,
      openNowOnly: openNowOnly ?? this.openNowOnly,
      savedOnly: savedOnly ?? this.savedOnly,
      maxDistanceKm: clearMaxDistance ? null : (maxDistanceKm ?? this.maxDistanceKm),
      withPhotosOnly: withPhotosOnly ?? this.withPhotosOnly,
    );
  }
}

final savedBranchIdsProvider = FutureProvider.autoDispose<Set<String>>((ref) async {
  final all = await SavedPlacesStore.loadAll();
  final ids = <String>{};
  for (final r in all) {
    if (!r.saved) continue;
    if (r.id.isNotEmpty) ids.add(r.id);
    if (r.branchId.isNotEmpty) ids.add(r.branchId);
    if (r.businessId.isNotEmpty) ids.add(r.businessId);
  }
  return ids;
});

Future<bool> toggleDirectorySavedBranch(WidgetRef ref, NearbyBranch branch) async {
  final image = (branch.logoUrl?.trim().isNotEmpty ?? false)
      ? branch.logoUrl!.trim()
      : (branch.coverUrl?.trim().isNotEmpty ?? false)
          ? branch.coverUrl!.trim()
          : (branch.coverPhotos.isNotEmpty ? branch.coverPhotos.first : '');
  final next = await SavedPlacesStore.toggleSaved(
    SavedPlaceRecord(
      id: branch.id,
      businessId: branch.businessId,
      branchId: branch.id,
      name: branch.businessName.isNotEmpty ? branch.businessName : branch.branchName,
      category: branch.category ?? 'Place',
      address: branch.address,
      imageUrl: image,
      phone: branch.phone,
      saved: true,
      updatedAt: DateTime.now(),
    ),
  );
  ref.invalidate(savedBranchIdsProvider);
  return next;
}

bool isBranchSaved(NearbyBranch branch, Set<String> savedIds) {
  return savedIds.contains(branch.id) || savedIds.contains(branch.businessId);
}

List<NearbyBranch> applyDirectoryFiltersAndSort(
  List<NearbyBranch> source,
  DirectoryFilterState state,
  Set<String> savedIds,
) {
  final result = source.where((b) {
    if (state.openNowOnly && b.isOpen != true) return false;
    if (state.savedOnly && !isBranchSaved(b, savedIds)) return false;
    if (state.maxDistanceKm != null) {
      final d = b.distanceKm;
      if (d == null || d > state.maxDistanceKm!) return false;
    }
    if (state.withPhotosOnly) {
      final hasLogo = b.logoUrl != null && b.logoUrl!.trim().isNotEmpty;
      final hasCover = b.coverUrl != null && b.coverUrl!.trim().isNotEmpty;
      final hasPhotos = b.coverPhotos.any((p) => p.trim().isNotEmpty);
      if (!hasLogo && !hasCover && !hasPhotos) return false;
    }
    return true;
  }).toList();

  result.sort((a, b) {
    switch (state.sortMode) {
      case DirectorySortMode.nameAsc:
        return a.businessName.toLowerCase().compareTo(b.businessName.toLowerCase());
      case DirectorySortMode.openFirst:
        final aOpen = a.isOpen == true ? 0 : (a.isOpen == false ? 2 : 1);
        final bOpen = b.isOpen == true ? 0 : (b.isOpen == false ? 2 : 1);
        if (aOpen != bOpen) return aOpen.compareTo(bOpen);
        return (a.distanceKm ?? double.infinity).compareTo(b.distanceKm ?? double.infinity);
      case DirectorySortMode.distance:
        return (a.distanceKm ?? double.infinity).compareTo(b.distanceKm ?? double.infinity);
    }
  });
  return result;
}

String formatDirectoryDistance(double? distanceKm) {
  if (distanceKm == null) return '';
  if (distanceKm < 1) return '${(distanceKm * 1000).round()} m';
  return '${distanceKm.toStringAsFixed(1)} km';
}

class DirectoryFilterBar extends StatefulWidget {
  const DirectoryFilterBar({
    super.key,
    required this.state,
    required this.onChanged,
    this.savedCount = 0,
    this.padding = const EdgeInsets.symmetric(horizontal: 12),
  });

  final DirectoryFilterState state;
  final ValueChanged<DirectoryFilterState> onChanged;
  final int savedCount;
  final EdgeInsetsGeometry padding;

  @override
  State<DirectoryFilterBar> createState() => _DirectoryFilterBarState();
}

class _DirectoryFilterBarState extends State<DirectoryFilterBar>
    with SingleTickerProviderStateMixin {
  bool _expanded = true;
  late final AnimationController _controller;
  late final Animation<double> _sizeAnim;
  late final Animation<double> _fadeAnim;
  late final Animation<Offset> _slideAnim;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      value: 1.0,
      duration: const Duration(milliseconds: 300),
      reverseDuration: const Duration(milliseconds: 230),
    );
    _sizeAnim = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    );
    _fadeAnim = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.12, 1.0, curve: Curves.easeOut),
      reverseCurve: const Interval(0.0, 0.85, curve: Curves.easeIn),
    );
    _slideAnim = Tween<Offset>(
      begin: const Offset(-0.2, 0),
      end: Offset.zero,
    ).animate(_sizeAnim);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _toggleExpanded() {
    setState(() {
      _expanded = !_expanded;
      if (_expanded) {
        _controller.forward();
      } else {
        _controller.reverse();
      }
    });
  }

  String _sortLabel(BuildContext context, DirectorySortMode mode) {
    return switch (mode) {
      DirectorySortMode.distance => context.tr('Distance'),
      DirectorySortMode.nameAsc => context.tr('Name'),
      DirectorySortMode.openFirst => context.tr('Open First'),
    };
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    final activeCount = state.activeFilterCount;
    final pillBg = context.heyLane.surface;
    final pillBorder = context.heyLane.adaptive(const Color(0xFFE0DDD6), HeyLaneAppearance.darkOutline);
    final activeBg = context.heyLane.adaptive(const Color(0xFFEAF5EE), const Color(0xFF1A3329));
    final activeBorder = HeyLaneColors.emerald;
    final textCol = context.heyLane.adaptive(const Color(0xFF112A24), HeyLaneAppearance.darkText);

    return SizedBox(
      width: double.infinity,
      height: 42,
      child: Align(
        alignment: Alignment.centerLeft,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: widget.padding,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _FilterPill(
              backgroundColor: (_expanded || activeCount > 0) ? activeBg : pillBg,
              borderColor: (_expanded || activeCount > 0) ? activeBorder : pillBorder,
              onTap: _toggleExpanded,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.tune_rounded, size: 16, color: textCol),
                  const SizedBox(width: 6),
                  Text(
                    context.tr('Filters'),
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: textCol),
                  ),
                  if (activeCount > 0) ...[
                    const SizedBox(width: 6),
                    Container(
                      width: 19,
                      height: 19,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(
                        color: Color(0xFF005B46),
                        shape: BoxShape.circle,
                      ),
                      child: Text(
                        '$activeCount',
                        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                if (_controller.isDismissed) return const SizedBox.shrink();
                return IgnorePointer(
                  ignoring: !_expanded,
                  child: ClipRect(
                    child: SizeTransition(
                      sizeFactor: _sizeAnim,
                      axis: Axis.horizontal,
                      alignment: Alignment.centerLeft,
                      child: SlideTransition(
                        position: _slideAnim,
                        child: FadeTransition(
                          opacity: _fadeAnim,
                          child: child,
                        ),
                      ),
                    ),
                  ),
                );
              },
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 1,
                    height: 22,
                    margin: const EdgeInsets.symmetric(horizontal: 8),
                    color: pillBorder,
                  ),
                  PopupMenuButton<DirectorySortMode>(
                    initialValue: state.sortMode,
                    color: context.heyLane.surface,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    onSelected: (chosen) => widget.onChanged(state.copyWith(sortMode: chosen)),
                    itemBuilder: (ctx) => [
                      PopupMenuItem(
                        value: DirectorySortMode.distance,
                        child: Text(context.tr('Distance (Nearest first)')),
                      ),
                      PopupMenuItem(
                        value: DirectorySortMode.nameAsc,
                        child: Text(context.tr('Name (A to Z)')),
                      ),
                      PopupMenuItem(
                        value: DirectorySortMode.openFirst,
                        child: Text(context.tr('Open Now First')),
                      ),
                    ],
                    child: Container(
                      height: 38,
                      padding: const EdgeInsets.symmetric(horizontal: 13),
                      decoration: BoxDecoration(
                        color: state.sortMode != DirectorySortMode.distance ? activeBg : pillBg,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: state.sortMode != DirectorySortMode.distance ? activeBorder : pillBorder,
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.swap_vert_rounded, size: 16, color: textCol),
                          const SizedBox(width: 5),
                          Text(
                            '${context.tr('Sort')}: ${_sortLabel(context, state.sortMode)}',
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: textCol),
                          ),
                          const SizedBox(width: 3),
                          Icon(Icons.keyboard_arrow_down_rounded, size: 17, color: textCol),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    backgroundColor: state.openNowOnly ? activeBg : pillBg,
                    borderColor: state.openNowOnly ? activeBorder : pillBorder,
                    onTap: () => widget.onChanged(state.copyWith(openNowOnly: !state.openNowOnly)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: state.openNowOnly ? const Color(0xFF16A34A) : const Color(0xFF22C55E),
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          context.tr('Open Now'),
                          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: textCol),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    backgroundColor: state.savedOnly ? activeBg : pillBg,
                    borderColor: state.savedOnly ? activeBorder : pillBorder,
                    onTap: () => widget.onChanged(state.copyWith(savedOnly: !state.savedOnly)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          state.savedOnly ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                          size: 16,
                          color: state.savedOnly ? HeyLaneColors.emerald : textCol,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          context.tr('Saved'),
                          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: textCol),
                        ),
                      ],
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
}

class _FilterPill extends StatelessWidget {
  const _FilterPill({
    required this.backgroundColor,
    required this.borderColor,
    required this.onTap,
    required this.child,
  });

  final Color backgroundColor;
  final Color borderColor;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: backgroundColor,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          height: 38,
          padding: const EdgeInsets.symmetric(horizontal: 13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: borderColor),
          ),
          alignment: Alignment.center,
          child: child,
        ),
      ),
    );
  }
}

class DirectoryBookmarkButton extends StatelessWidget {
  const DirectoryBookmarkButton({
    super.key,
    required this.saved,
    required this.onTap,
  });

  final bool saved;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bg = saved
        ? context.heyLane.adaptive(const Color(0xFFD9EFE3), const Color(0xFF1F3C30))
        : context.heyLane.adaptive(const Color(0xFFEAF4EE), HeyLaneAppearance.darkRaised);
    final fg = context.heyLane.adaptive(const Color(0xFF006B57), HeyLaneAppearance.darkAccent);
    return Material(
      color: bg,
      shape: const CircleBorder(),
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: SizedBox(
          width: 34,
          height: 34,
          child: Icon(
            saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
            size: 18,
            color: fg,
          ),
        ),
      ),
    );
  }
}

/// Compact Filter button designed to sit on the exact same single line as the
/// Search input across all business category screens.
class DirectoryFilterButton extends StatelessWidget {
  const DirectoryFilterButton({
    super.key,
    required this.state,
    required this.onChanged,
    this.savedCount = 0,
  });

  final DirectoryFilterState state;
  final ValueChanged<DirectoryFilterState> onChanged;
  final int savedCount;

  @override
  Widget build(BuildContext context) {
    final activeCount = state.activeFilterCount +
        (state.sortMode != DirectorySortMode.distance ? 1 : 0);
    final hasActive = activeCount > 0;
    final bg = hasActive
        ? context.heyLane.adaptive(const Color(0xFF006B57), const Color(0xFF0E6E56))
        : context.heyLane.surface;
    final borderCol = hasActive
        ? const Color(0xFF006B57)
        : context.heyLane.adaptive(const Color(0xFFE2E7E4), HeyLaneAppearance.darkOutline);
    final fg = hasActive
        ? Colors.white
        : context.heyLane.adaptive(const Color(0xFF062F2B), HeyLaneAppearance.darkText);

    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: () => showDirectoryFilterSheet(
          context,
          initial: state,
          savedCount: savedCount,
          onApply: onChanged,
        ),
        borderRadius: BorderRadius.circular(16),
        child: Container(
          height: 50,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: borderCol),
            boxShadow: const [
              BoxShadow(
                color: Color(0x100F3027),
                blurRadius: 16,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.tune_rounded, size: 19, color: fg),
              const SizedBox(width: 6),
              Text(
                context.tr('Filter'),
                style: TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: fg,
                ),
              ),
              if (hasActive) ...[
                const SizedBox(width: 6),
                Container(
                  width: 18,
                  height: 18,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    '$activeCount',
                    style: const TextStyle(
                      color: Color(0xFF005B46),
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> showDirectoryFilterSheet(
  BuildContext context, {
  required DirectoryFilterState initial,
  required ValueChanged<DirectoryFilterState> onApply,
  int savedCount = 0,
}) async {
  await showModalBottomSheet<void>(
    context: context,
    useSafeArea: true,
    useRootNavigator: true,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    barrierColor: Colors.black.withValues(alpha: 0.14),
    sheetAnimationStyle: const AnimationStyle(
      duration: Duration(milliseconds: 380),
      reverseDuration: Duration(milliseconds: 280),
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    ),
    builder: (ctx) {
      var draft = initial;
      return StatefulBuilder(
        builder: (modalCtx, setModalState) {
          final isDark = modalCtx.heyLane.isDark;
          final textCol = modalCtx.heyLane.text;
          final mutedCol = modalCtx.heyLane.muted;
          final glassColors = isDark
              ? const [Color(0x3D182420), Color(0x260F1614)]
              : const [Color(0x40FFFFFF), Color(0x24FFFFFF)];
          final innerGlassFill = isDark
              ? Colors.white.withValues(alpha: 0.10)
              : Colors.white.withValues(alpha: 0.28);
          final glassBorder = isDark
              ? Colors.white.withValues(alpha: 0.32)
              : Colors.white.withValues(alpha: 0.72);

          Widget chip({
            required String label,
            required bool selected,
            required VoidCallback onTap,
          }) {
            return GestureDetector(
              onTap: onTap,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                decoration: BoxDecoration(
                  gradient: selected
                      ? LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            HeyLaneColors.emerald.withValues(alpha: 0.78),
                            HeyLaneColors.emeraldDark.withValues(alpha: 0.68),
                          ],
                        )
                      : null,
                  color: selected ? null : innerGlassFill,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: selected
                        ? Colors.white.withValues(alpha: 0.6)
                        : glassBorder,
                    width: 1.1,
                  ),
                ),
                child: Text(
                  label,
                  style: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: selected ? Colors.white : textCol,
                  ),
                ),
              ),
            );
          }

          return ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(32),
                  ),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: glassColors,
                  ),
                  border: Border(
                    top: BorderSide(color: glassBorder, width: 1.3),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 42,
                          height: 4.5,
                          decoration: BoxDecoration(
                            color: isDark
                                ? Colors.white.withValues(alpha: 0.35)
                                : Colors.black.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(99),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Text(
                            modalCtx.tr('Filters & Sort'),
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: textCol,
                            ),
                          ),
                          const Spacer(),
                          TextButton(
                            onPressed: () {
                              setModalState(
                                () => draft = const DirectoryFilterState(),
                              );
                            },
                            child: Text(
                              modalCtx.tr('Reset'),
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                color: HeyLaneColors.emerald,
                              ),
                            ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  modalCtx.tr('SORT BY'),
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.8,
                    color: mutedCol,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    chip(
                      label: modalCtx.tr('Nearest first'),
                      selected: draft.sortMode == DirectorySortMode.distance,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(sortMode: DirectorySortMode.distance),
                      ),
                    ),
                    chip(
                      label: modalCtx.tr('Open first'),
                      selected: draft.sortMode == DirectorySortMode.openFirst,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(sortMode: DirectorySortMode.openFirst),
                      ),
                    ),
                    chip(
                      label: modalCtx.tr('Name A–Z'),
                      selected: draft.sortMode == DirectorySortMode.nameAsc,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(sortMode: DirectorySortMode.nameAsc),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Text(
                  modalCtx.tr('QUICK FILTERS'),
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.8,
                    color: mutedCol,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    chip(
                      label: modalCtx.tr('Open now'),
                      selected: draft.openNowOnly,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(openNowOnly: !draft.openNowOnly),
                      ),
                    ),
                    chip(
                      label: savedCount > 0
                          ? '${modalCtx.tr('Saved')} ($savedCount)'
                          : modalCtx.tr('Saved'),
                      selected: draft.savedOnly,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(savedOnly: !draft.savedOnly),
                      ),
                    ),
                    chip(
                      label: modalCtx.tr('With photos'),
                      selected: draft.withPhotosOnly,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(withPhotosOnly: !draft.withPhotosOnly),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Text(
                  modalCtx.tr('DISTANCE'),
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.8,
                    color: mutedCol,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    chip(
                      label: modalCtx.tr('Any'),
                      selected: draft.maxDistanceKm == null,
                      onTap: () => setModalState(
                        () => draft = draft.copyWith(clearMaxDistance: true),
                      ),
                    ),
                    for (final km in [2.0, 5.0, 10.0])
                      chip(
                        label: '≤ ${km.toInt()} km',
                        selected: draft.maxDistanceKm == km,
                        onTap: () => setModalState(
                          () => draft = draft.copyWith(maxDistanceKm: km),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 22),
                SizedBox(
                  width: double.infinity,
                  height: 52,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          HeyLaneColors.emerald.withValues(alpha: 0.72),
                          HeyLaneColors.emeraldDark.withValues(alpha: 0.62),
                        ],
                      ),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.55),
                        width: 1.2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: HeyLaneColors.emerald.withValues(alpha: 0.24),
                          blurRadius: 14,
                          offset: const Offset(0, 5),
                        ),
                      ],
                    ),
                    child: Material(
                      color: Colors.transparent,
                      borderRadius: BorderRadius.circular(999),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () {
                          onApply(draft);
                          Navigator.of(modalCtx).pop();
                        },
                        child: Center(
                          child: Text(
                            modalCtx.tr('Apply Filters'),
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
                ),
              ),
            ),
          );
        },
      );
    },
  );
}
