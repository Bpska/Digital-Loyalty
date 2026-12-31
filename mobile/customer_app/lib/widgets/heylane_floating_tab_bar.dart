import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show lerpDouble;
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_motion.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

enum HeyLaneTab {
  home(label: 'Home', iconName: HeyLaneIconName.tabHome),
  laneMaps(label: 'Lane Maps', iconName: HeyLaneIconName.tabLaneMaps),
  chat(label: 'Chat', iconName: HeyLaneIconName.tabChat),
  passes(label: 'Passes', iconName: HeyLaneIconName.tabPasses);

  final String label;
  final HeyLaneIconName iconName;
  const HeyLaneTab({required this.label, required this.iconName});
}

enum TabBarGlassVariant { day, night, fallback }

double floatingTabBarHeight(BuildContext context) {
  final lineHeight = MediaQuery.textScalerOf(context).scale(11) * (14 / 11);
  return math.max(HeyLaneSpacing.tabBarHeight, 42 + lineHeight * 2);
}

double floatingTabBarBottom(BuildContext context) =>
    ResponsiveLayout.navigationSafeBottom(context) + 8;

/// Shared vertical scroll tracker for hiding [HeyLaneFloatingTabBar] to the left
/// while scrolling down and smoothly restoring it when scrolling stops.
class TabBarScrollVisibilityController {
  TabBarScrollVisibilityController({ValueChanged<bool>? onVisibilityChanged})
    : _onVisibilityChanged = onVisibilityChanged;

  final ValueChanged<bool>? _onVisibilityChanged;
  final ValueNotifier<bool> visibility = ValueNotifier<bool>(true);
  Timer? _revealTimer;

  bool get visible => visibility.value;

  void _setVisible(bool next) {
    if (visibility.value == next) return;
    visibility.value = next;
    _onVisibilityChanged?.call(next);
  }

  void forceShow() {
    _revealTimer?.cancel();
    _setVisible(true);
  }

  void _hideForScrollDown() {
    _revealTimer?.cancel();
    _setVisible(false);
    _revealTimer = Timer(const Duration(milliseconds: 280), forceShow);
  }

  void _scheduleReveal({Duration delay = const Duration(milliseconds: 100)}) {
    _revealTimer?.cancel();
    _revealTimer = Timer(delay, forceShow);
  }

  bool handleNotification(ScrollNotification notification) {
    if (notification.metrics.axis != Axis.vertical) return false;
    if (notification.metrics.maxScrollExtent <= 0) return false;

    if (notification is ScrollUpdateNotification) {
      final delta = notification.scrollDelta ?? 0;
      if (notification.metrics.pixels <= 8 || delta < -1.5) {
        forceShow();
      } else if (delta > 1.0 && notification.metrics.pixels > 8) {
        _hideForScrollDown();
      }
    } else if (notification is UserScrollNotification) {
      if (notification.direction == ScrollDirection.reverse &&
          notification.metrics.pixels > 8) {
        _hideForScrollDown();
      } else if (notification.direction == ScrollDirection.forward ||
          notification.metrics.pixels <= 8) {
        forceShow();
      } else if (notification.direction == ScrollDirection.idle) {
        _scheduleReveal();
      }
    } else if (notification is ScrollEndNotification) {
      _scheduleReveal();
    }
    return false;
  }

  void dispose() {
    _revealTimer?.cancel();
    visibility.dispose();
  }
}

/// The official HeyLane floating glass tab bar.
/// Full pill, height 64, inner padding 6.
/// Floats 16 from left and right edges, 20 above bottom safe edge.
class HeyLaneFloatingTabBar extends StatefulWidget {
  final HeyLaneTab activeTab;
  final ValueChanged<HeyLaneTab> onTabSelected;
  final int unreadChatCount;
  final TabBarGlassVariant variant;
  final bool visible;
  final bool enableHaptics;
  final PageController? pageController;

  const HeyLaneFloatingTabBar({
    super.key,
    required this.activeTab,
    required this.onTabSelected,
    this.unreadChatCount = 0,
    this.variant = TabBarGlassVariant.day,
    this.visible = true,
    this.enableHaptics = true,
    this.pageController,
  });

  @override
  State<HeyLaneFloatingTabBar> createState() => _HeyLaneFloatingTabBarState();
}

class _HeyLaneFloatingTabBarState extends State<HeyLaneFloatingTabBar>
    with SingleTickerProviderStateMixin {
  late final AnimationController _visibilityController;
  Animation<double>? _expandAnimation;
  double? _dragPage;
  int? _lastHapticIndex;

  void _updateDragFromLocalX(double dx, double itemWidth) {
    final maxPage = (HeyLaneTab.values.length - 1).toDouble();
    final nextPage = ((dx / itemWidth) - 0.5).clamp(0.0, maxPage).toDouble();
    setState(() => _dragPage = nextPage);
    final nearest = nextPage.round();
    if (_lastHapticIndex != nearest) {
      _lastHapticIndex = nearest;
      if (widget.enableHaptics) HapticFeedback.selectionClick();
    }
    final controller = widget.pageController;
    if (controller != null &&
        controller.hasClients &&
        controller.positions.length == 1) {
      final pos = controller.position;
      if (pos.hasViewportDimension && pos.viewportDimension > 0) {
        final targetOffset = (nextPage * pos.viewportDimension).clamp(
          pos.minScrollExtent,
          pos.maxScrollExtent,
        );
        controller.jumpTo(targetOffset);
      }
    }
  }

  void _finishDrag() {
    final dragged = _dragPage;
    setState(() {
      _dragPage = null;
      _lastHapticIndex = null;
    });
    if (dragged != null) {
      final targetIndex = dragged.round().clamp(
        0,
        HeyLaneTab.values.length - 1,
      );
      widget.onTabSelected(HeyLaneTab.values[targetIndex]);
    }
  }

  Animation<double> get _resolvedExpandAnimation =>
      _expandAnimation ??= CurvedAnimation(
        parent: _visibilityController,
        curve: Curves.easeOutCubic,
        reverseCurve: Curves.easeInOutCubic,
      );

  @override
  void initState() {
    super.initState();
    _visibilityController = AnimationController(
      vsync: this,
      value: widget.visible ? 1.0 : 0.0,
      duration: const Duration(milliseconds: 380),
      reverseDuration: const Duration(milliseconds: 310),
    );
    _expandAnimation = CurvedAnimation(
      parent: _visibilityController,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInOutCubic,
    );
  }

  @override
  void didUpdateWidget(covariant HeyLaneFloatingTabBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.visible != widget.visible) {
      final disableAnimations =
          MediaQuery.maybeOf(context)?.disableAnimations == true;
      if (disableAnimations) {
        _visibilityController.value = widget.visible ? 1.0 : 0.0;
      } else if (widget.visible) {
        _visibilityController.forward();
      } else {
        _visibilityController.reverse();
      }
    }
  }

  @override
  void dispose() {
    _visibilityController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final barHeight = floatingTabBarHeight(context);
    final safe = MediaQuery.viewPaddingOf(context);
    final side = MediaQuery.sizeOf(context).width < 360
        ? 8.0
        : HeyLaneSpacing.tabBarInsetSide;

    // Check system accessibility reduced transparency setting
    final bool reduceTransparency =
        MediaQuery.maybeOf(context)?.accessibleNavigation == true ||
        widget.variant == TabBarGlassVariant.fallback;

    final isNight =
        widget.variant == TabBarGlassVariant.night || context.heyLane.isDark;

    // Spec colors based on tokens & V4Nav spec
    final Color barBackground = reduceTransparency
        ? (isNight ? HeyLaneAppearance.darkSurface : const Color(0xF5FBF9F4))
        : isNight
        ? const Color(0xE6222D28)
        : const Color(0x9EFFFFFF); // white 62%

    final double blurSigma = reduceTransparency ? 0.0 : 24.0;
    final double saturateMultiplier = reduceTransparency ? 1.0 : 1.8;

    final Color innerEdge = isNight
        ? const Color(0x14FFFFFF)
        : const Color(0x8CFFFFFF); // rgba(255, 255, 255, 0.55)

    final Color outerHairline = isNight
        ? const Color(0x1FFFFFFF)
        : const Color(0x8CFFFFFF); // crisp neutral glass rim (no green tint)

    final Color lensColor = isNight
        ? const Color(0x2EFFFFFF) // neutral frosted glass pill in dark mode
        : const Color(0xB8FFFFFF); // crystal-clear white glass pill in light mode

    const double innerPadding = 6.0;

    return Positioned(
      left: safe.left + side,
      right: safe.right + side,
      bottom: floatingTabBarBottom(context),
      height: barHeight,
      child: LayoutBuilder(
        builder: (context, outerConstraints) {
          final fullWidth = math.min(520.0, outerConstraints.maxWidth);
          final fullInnerWidth = (fullWidth - innerPadding * 2).clamp(
            0.0,
            double.infinity,
          );
          final itemWidth = fullInnerWidth / HeyLaneTab.values.length;
          final collapsedWidth = barHeight.clamp(0.0, fullWidth);
          // Account for 6px inner padding on both sides plus 1px borders on GlassContainer and inner Container
          final collapsedInner = (collapsedWidth - innerPadding * 2 - 4.0)
              .clamp(0.0, itemWidth);
          final activeIndex = HeyLaneTab.values.indexOf(widget.activeTab);
          final bool disableAnimations =
              MediaQuery.maybeOf(context)?.disableAnimations == true;

          final expandAnimation = _resolvedExpandAnimation;
          return AnimatedBuilder(
            animation: expandAnimation,
            builder: (context, _) {
              final t = expandAnimation.value.clamp(0.0, 1.0);
              final currentWidth = lerpDouble(collapsedWidth, fullWidth, t)!;

              return Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: (outerConstraints.maxWidth - fullWidth) / 2,
                ),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: SizedBox(
                    width: currentWidth,
                    height: barHeight,
                    child: Container(
                      decoration: BoxDecoration(
                        borderRadius: HeyLaneRadius.borderFull,
                        boxShadow: const [
                          BoxShadow(
                            color: Color(
                              0x14000000,
                            ), // soft neutral shadow (no green glow)
                            offset: Offset(0, 14),
                            blurRadius: 34,
                            spreadRadius: 0,
                          ),
                        ],
                      ),
                      child: ClipRRect(
                        borderRadius: HeyLaneRadius.borderFull,
                        child: Stack(
                          children: [
                            Positioned.fill(
                              child: GlassContainer(
                                width: currentWidth,
                                height: barHeight,
                                forceFallback: reduceTransparency,
                                spec: HeyLaneGlassSpec(
                                  fill: barBackground,
                                  blur: blurSigma,
                                  saturate: saturateMultiplier,
                                  borderColor: innerEdge,
                                  borderWidth: 1.0,
                                ),
                                borderRadius: HeyLaneRadius.borderFull,
                                child: const SizedBox.expand(),
                              ),
                            ),
                            Container(
                              width: currentWidth,
                              height: barHeight,
                              margin: const EdgeInsets.all(1.0),
                              padding: const EdgeInsets.all(innerPadding),
                              decoration: BoxDecoration(
                                borderRadius: HeyLaneRadius.borderFull,
                                border: Border.all(
                                  color: outerHairline,
                                  width: 1.0,
                                ),
                              ),
                              child: ClipRRect(
                                borderRadius: HeyLaneRadius.borderFull,
                                child: GestureDetector(
                                  behavior: HitTestBehavior.translucent,
                                  onHorizontalDragStart: (details) =>
                                      _updateDragFromLocalX(
                                        details.localPosition.dx,
                                        itemWidth,
                                      ),
                                  onHorizontalDragUpdate: (details) =>
                                      _updateDragFromLocalX(
                                        details.localPosition.dx,
                                        itemWidth,
                                      ),
                                  onHorizontalDragEnd: (_) => _finishDrag(),
                                  onHorizontalDragCancel: _finishDrag,
                                  child: Stack(
                                  clipBehavior: Clip.hardEdge,
                                  children: [
                                    Positioned(
                                      left: 0,
                                      top: 0,
                                      bottom: 0,
                                      width: fullInnerWidth,
                                      child: Stack(
                                        children: [
                                          // Live finger-tracked liquid glass lens pill (stretches smoothly like liquid between tabs)
                                          if (widget.pageController != null)
                                            AnimatedBuilder(
                                              animation: widget.pageController!,
                                              builder: (context, child) {
                                                final controller =
                                                    widget.pageController!;
                                                final rawPage = _dragPage != null
                                                    ? _dragPage!
                                                    : (controller.hasClients &&
                                                            controller.positions
                                                                    .length ==
                                                                1 &&
                                                            controller.page !=
                                                                null
                                                        ? controller.page!.clamp(
                                                            0.0,
                                                            (HeyLaneTab
                                                                        .values
                                                                        .length -
                                                                    1)
                                                                .toDouble(),
                                                          )
                                                        : activeIndex
                                                              .toDouble());
                                                final frac =
                                                    rawPage - rawPage.floor();
                                                // Smooth water-drop stretch peaks halfway between tabs.
                                                final liquidWave = math.sin(
                                                  frac * math.pi,
                                                );
                                                final dragBoost =
                                                    _dragPage != null
                                                    ? 1.15
                                                    : 1.0;
                                                final stretchWidth =
                                                    itemWidth *
                                                    0.34 *
                                                    liquidWave *
                                                    dragBoost;
                                                final baseWidth = lerpDouble(
                                                  collapsedInner,
                                                  itemWidth,
                                                  t,
                                                )!;
                                                final pillWidth =
                                                    baseWidth +
                                                    stretchWidth * t;
                                                final rawLeft =
                                                    rawPage * itemWidth -
                                                    (stretchWidth * t) / 2;
                                                final clampedLeft = rawLeft
                                                    .clamp(
                                                      0.0,
                                                      math.max(
                                                        0.0,
                                                        fullInnerWidth -
                                                            pillWidth,
                                                      ),
                                                    )
                                                    .toDouble();
                                                return Positioned(
                                                  left: clampedLeft,
                                                  top: 0,
                                                  bottom: 0,
                                                  width: pillWidth,
                                                  child: Transform.translate(
                                                    offset: Offset(
                                                      activeIndex == 0 &&
                                                              _dragPage == null
                                                          ? 0.0
                                                          : -clampedLeft *
                                                                (1.0 - t),
                                                      0.0,
                                                    ),
                                                    child: Opacity(
                                                      opacity:
                                                          activeIndex == 0 ||
                                                              _dragPage != null
                                                          ? 1.0
                                                          : t,
                                                      child: Transform.scale(
                                                        scaleY:
                                                            1.0 -
                                                            0.11 *
                                                                liquidWave *
                                                                t,
                                                        child: child,
                                                      ),
                                                    ),
                                                  ),
                                                );
                                              },
                                              child: Container(
                                                key: const ValueKey(
                                                  'floating-tab-pill',
                                                ),
                                                decoration: BoxDecoration(
                                                  gradient: LinearGradient(
                                                    begin: Alignment.topCenter,
                                                    end: Alignment.bottomCenter,
                                                    colors: isNight
                                                        ? [
                                                            Colors.white
                                                                .withValues(
                                                                  alpha: .22,
                                                                ),
                                                            lensColor
                                                                .withValues(
                                                                  alpha: .72,
                                                                ),
                                                          ]
                                                        : [
                                                            Colors.white
                                                                .withValues(
                                                                  alpha: .94,
                                                                ),
                                                            lensColor
                                                                .withValues(
                                                                  alpha: .78,
                                                                ),
                                                          ],
                                                  ),
                                                  borderRadius:
                                                      HeyLaneRadius.borderFull,
                                                  border: Border.all(
                                                    color: Colors.white
                                                        .withValues(
                                                          alpha: isNight
                                                              ? .30
                                                              : .92,
                                                        ),
                                                    width: 1.3,
                                                  ),
                                                  boxShadow: [
                                                    BoxShadow(
                                                      color: Colors.black
                                                          .withValues(
                                                            alpha: isNight
                                                                ? .28
                                                                : .10,
                                                          ),
                                                      blurRadius: 14,
                                                      offset: const Offset(
                                                        0,
                                                        4,
                                                      ),
                                                    ),
                                                    BoxShadow(
                                                      color: Colors.white
                                                          .withValues(
                                                            alpha: isNight
                                                                ? .12
                                                                : .65,
                                                          ),
                                                      blurRadius: 4,
                                                      offset: const Offset(
                                                        0,
                                                        -1,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            )
                                          else
                                            AnimatedPositioned(
                                              duration: disableAnimations
                                                  ? Duration.zero
                                                  : const Duration(
                                                      milliseconds: 420,
                                                    ),
                                              curve: Curves.easeOutCubic,
                                              left: activeIndex * itemWidth,
                                              top: 0,
                                              bottom: 0,
                                              width: itemWidth,
                                              child: Transform.translate(
                                                offset: Offset(
                                                  activeIndex == 0
                                                      ? 0.0
                                                      : -activeIndex *
                                                            itemWidth *
                                                            (1.0 - t),
                                                  0.0,
                                                ),
                                                child: Opacity(
                                                  opacity: activeIndex == 0
                                                      ? 1.0
                                                      : t,
                                                  child: Align(
                                                    alignment:
                                                        Alignment.centerLeft,
                                                    child: SizedBox(
                                                      width: lerpDouble(
                                                        collapsedInner,
                                                        itemWidth,
                                                        t,
                                                      )!,
                                                      height: double.infinity,
                                                      child: Container(
                                                        key: const ValueKey(
                                                          'floating-tab-pill',
                                                        ),
                                                        decoration: BoxDecoration(
                                                          color: lensColor,
                                                          borderRadius:
                                                              HeyLaneRadius
                                                                  .borderFull,
                                                          border: Border.all(
                                                            color: Colors.white
                                                                .withValues(
                                                                  alpha: isNight
                                                                      ? .15
                                                                      : .7,
                                                                ),
                                                          ),
                                                      gradient: LinearGradient(
                                                        begin:
                                                            Alignment.topLeft,
                                                        end: Alignment
                                                            .bottomRight,
                                                        colors: [
                                                          lensColor.withValues(
                                                            alpha: .25,
                                                          ),
                                                          lensColor,
                                                        ],
                                                      ),
                                                      boxShadow: [
                                                        BoxShadow(
                                                          color: Colors.black
                                                              .withValues(
                                                                alpha: .04,
                                                              ),
                                                          blurRadius: 8,
                                                          offset: const Offset(
                                                            0,
                                                            3,
                                                          ),
                                                        ),
                                                      ],
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                        Row(
                                          children: HeyLaneTab.values
                                              .asMap()
                                              .entries
                                              .map((entry) {
                                                final i = entry.key;
                                                final tab = entry.value;
                                                final isActive =
                                                    tab == widget.activeTab;
                                                final badgeCount =
                                                    tab == HeyLaneTab.chat
                                                    ? widget.unreadChatCount
                                                    : 0;

                                                final Widget item = _TabBarItem(
                                                  tab: tab,
                                                  isActive: isActive,
                                                  isNight: isNight,
                                                  badgeCount: badgeCount,
                                                  onTap: () {
                                                    if (widget.enableHaptics &&
                                                        tab != widget.activeTab) {
                                                      HapticFeedback.lightImpact();
                                                    }
                                                    widget.onTabSelected(tab);
                                                  },
                                                );

                                                if (i == 0) {
                                                  // Home stays anchored & smoothly centers inside the 64x64 circular pill
                                                  final homeShiftX =
                                                      ((collapsedInner -
                                                              itemWidth) /
                                                          2.0) *
                                                      (1.0 - t);
                                                  return Expanded(
                                                    child: Transform.translate(
                                                      offset: Offset(
                                                        homeShiftX,
                                                        0.0,
                                                      ),
                                                      child: item,
                                                    ),
                                                  );
                                                }

                                                // Lane Maps, Chat & Passes slide smoothly left into Home pill
                                                final staggerStart =
                                                    0.06 * (i - 1);
                                                final progress =
                                                    ((t - staggerStart) /
                                                            (1.0 -
                                                                staggerStart))
                                                        .clamp(0.0, 1.0);
                                                final eased = Curves.easeOut
                                                    .transform(progress);
                                                final shiftX =
                                                    -i *
                                                    itemWidth *
                                                    0.62 *
                                                    (1.0 - t);

                                                return Expanded(
                                                  child: IgnorePointer(
                                                    ignoring: t < 0.75,
                                                    child: Transform.translate(
                                                      offset: Offset(
                                                        shiftX,
                                                        0.0,
                                                      ),
                                                      child: Transform.scale(
                                                        scale: lerpDouble(
                                                          0.86,
                                                          1.0,
                                                          eased,
                                                        )!,
                                                        child: Opacity(
                                                          opacity: eased,
                                                          child: item,
                                                        ),
                                                      ),
                                                    ),
                                                  ),
                                                );
                                              })
                                              .toList(),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _TabBarItem extends StatelessWidget {
  final HeyLaneTab tab;
  final bool isActive;
  final bool isNight;
  final int badgeCount;
  final VoidCallback onTap;

  const _TabBarItem({
    required this.tab,
    required this.isActive,
    required this.isNight,
    required this.badgeCount,
    required this.onTap,
  });

  static IconData _originalIconFor(HeyLaneTab tab, {required bool active}) {
    return switch (tab) {
      HeyLaneTab.home => active ? Icons.home_rounded : Icons.home_outlined,
      HeyLaneTab.laneMaps => active ? Icons.map_rounded : Icons.map_outlined,
      HeyLaneTab.chat =>
        active ? Icons.chat_bubble_rounded : Icons.chat_bubble_outline_rounded,
      HeyLaneTab.passes => active
          ? Icons.confirmation_number_rounded
          : Icons.confirmation_number_outlined,
    };
  }

  @override
  Widget build(BuildContext context) {
    // Crisp neutral active state (no green tint)
    final activeColor = isNight
        ? const Color(0xFFFFFFFF)
        : const Color(0xFF111816);
    final inactiveColor = isNight
        ? const Color(0xFFB6C7C0)
        : const Color(0xFF5A6661);

    final textColor = isActive ? activeColor : inactiveColor;
    final fontWeight = isActive ? FontWeight.w700 : FontWeight.w500;

    return Semantics(
      button: true,
      selected: isActive,
      label: context.tr(tab.label),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: double.infinity,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  SizedBox(
                    width: 24,
                    height: 24,
                    child: AnimatedSwitcher(
                      duration: HeyLaneMotion.fast,
                      switchInCurve: HeyLaneMotion.standard,
                      switchOutCurve: HeyLaneMotion.standard,
                      child: tab == HeyLaneTab.laneMaps
                          ? _LaneMapsPinIcon(
                              key: ValueKey('lane-maps-$isActive'),
                              size: 24,
                              color: isActive ? activeColor : inactiveColor,
                              filled: isActive,
                            )
                          : Icon(
                              _originalIconFor(tab, active: isActive),
                              key: ValueKey('${tab.name}-$isActive'),
                              size: 24,
                              color: isActive ? activeColor : inactiveColor,
                            ),
                    ),
                  ),

                  // Red unread badge (16 tall, 10pt bold white, top-right of icon)
                  if (badgeCount > 0)
                    Positioned(
                      top: -4,
                      right: -10,
                      child: Container(
                        constraints: const BoxConstraints(minWidth: 16),
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.badge,
                          borderRadius: HeyLaneRadius.borderFull,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          badgeCount > 99 ? '99+' : badgeCount.toString(),
                          textScaler: TextScaler.noScaling,
                          style: const TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 10,
                            height: 1.0,
                            fontWeight: FontWeight.w700,
                            color: HeyLaneColors.white,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 2.0),
              Text(
                context.tr(tab.label),
                textAlign: TextAlign.center,
                style: HeyLaneType.tab(
                  color: textColor,
                  active: isActive,
                ).copyWith(fontWeight: fontWeight),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Vector folded-map + top-right location-pin icon matching the user's exact
/// uploaded graphic, dynamically tinted to [color] (active emerald / inactive).
class _LaneMapsPinIcon extends StatelessWidget {
  final double size;
  final Color color;
  final bool filled;

  const _LaneMapsPinIcon({
    super.key,
    required this.size,
    required this.color,
    this.filled = false,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _LaneMapsPinPainter(color: color, filled: filled),
    );
  }
}

class _LaneMapsPinPainter extends CustomPainter {
  final Color color;
  final bool filled;

  const _LaneMapsPinPainter({required this.color, required this.filled});

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 24.0;
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = (filled ? 2.1 : 1.9) * s
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    if (filled) {
      // Soft emerald tint fill on the folded map panels when active
      final mapFill = Path()
        ..moveTo(2.2 * s, 9.2 * s)
        ..lineTo(8.5 * s, 6.4 * s)
        ..lineTo(15.2 * s, 9.4 * s)
        ..lineTo(21.6 * s, 11.4 * s)
        ..lineTo(21.6 * s, 18.0 * s)
        ..lineTo(15.2 * s, 21.0 * s)
        ..lineTo(8.5 * s, 17.8 * s)
        ..lineTo(2.2 * s, 20.6 * s)
        ..close();
      canvas.drawPath(
        mapFill,
        Paint()
          ..color = color.withValues(alpha: 0.18)
          ..style = PaintingStyle.fill,
      );
    }

    // 3-panel folded map outline (open under top-right pin)
    final mapPath = Path()
      ..moveTo(2.2 * s, 9.2 * s)
      ..lineTo(8.5 * s, 6.4 * s)
      ..lineTo(12.2 * s, 8.0 * s)
      ..moveTo(2.2 * s, 9.2 * s)
      ..lineTo(2.2 * s, 20.6 * s)
      ..lineTo(8.5 * s, 17.8 * s)
      ..lineTo(15.2 * s, 21.0 * s)
      ..lineTo(21.6 * s, 18.0 * s)
      ..lineTo(21.6 * s, 11.4 * s);
    canvas.drawPath(mapPath, stroke);

    // Inner fold lines
    canvas.drawLine(Offset(8.5 * s, 6.4 * s), Offset(8.5 * s, 17.8 * s), stroke);
    canvas.drawLine(Offset(15.2 * s, 14.0 * s), Offset(15.2 * s, 21.0 * s), stroke);

    // Top-right teardrop location pin
    final pinCenterX = 18.0 * s;
    final pinCenterY = 6.3 * s;
    final pinPath = Path()
      ..moveTo(pinCenterX, 13.0 * s)
      ..cubicTo(
        14.6 * s,
        9.8 * s,
        13.6 * s,
        8.2 * s,
        13.6 * s,
        pinCenterY,
      )
      ..arcToPoint(
        Offset(22.4 * s, pinCenterY),
        radius: Radius.circular(4.4 * s),
        clockwise: true,
      )
      ..cubicTo(
        22.4 * s,
        8.2 * s,
        21.4 * s,
        9.8 * s,
        pinCenterX,
        13.0 * s,
      )
      ..close();

    if (filled) {
      canvas.drawPath(
        pinPath,
        Paint()
          ..color = color
          ..style = PaintingStyle.fill,
      );
      canvas.drawCircle(
        Offset(pinCenterX, pinCenterY),
        1.65 * s,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.fill,
      );
    } else {
      canvas.drawPath(pinPath, stroke);
      canvas.drawCircle(Offset(pinCenterX, pinCenterY), 1.55 * s, stroke);
    }
  }

  @override
  bool shouldRepaint(covariant _LaneMapsPinPainter oldDelegate) =>
      oldDelegate.color != color || oldDelegate.filled != filled;
}
