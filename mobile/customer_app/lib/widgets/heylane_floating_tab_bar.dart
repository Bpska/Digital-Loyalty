import 'dart:async';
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
  home(
    label: 'Home',
    iconName: HeyLaneIconName.tabHome,
  ),
  laneMaps(
    label: 'Lane Maps',
    iconName: HeyLaneIconName.tabLaneMaps,
  ),
  chat(
    label: 'Chat',
    iconName: HeyLaneIconName.tabChat,
  ),
  passes(
    label: 'Passes',
    iconName: HeyLaneIconName.tabPasses,
  );

  final String label;
  final HeyLaneIconName iconName;
  const HeyLaneTab({
    required this.label,
    required this.iconName,
  });
}

enum TabBarGlassVariant {
  day,
  night,
  fallback,
}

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
    _revealTimer = Timer(const Duration(milliseconds: 320), forceShow);
  }

  void _scheduleReveal({Duration delay = const Duration(milliseconds: 110)}) {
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

  const HeyLaneFloatingTabBar({
    super.key,
    required this.activeTab,
    required this.onTabSelected,
    this.unreadChatCount = 0,
    this.variant = TabBarGlassVariant.day,
    this.visible = true,
  });

  @override
  State<HeyLaneFloatingTabBar> createState() => _HeyLaneFloatingTabBarState();
}

class _HeyLaneFloatingTabBarState extends State<HeyLaneFloatingTabBar>
    with SingleTickerProviderStateMixin {
  late final AnimationController _visibilityController;
  late final Animation<Offset> _slideAnimation;
  late final Animation<double> _opacityAnimation;

  @override
  void initState() {
    super.initState();
    _visibilityController = AnimationController(
      vsync: this,
      value: widget.visible ? 1.0 : 0.0,
      duration: const Duration(milliseconds: 340),
      reverseDuration: const Duration(milliseconds: 260),
    );
    final curved = CurvedAnimation(
      parent: _visibilityController,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    );
    _slideAnimation = Tween<Offset>(
      begin: const Offset(-1.35, 0),
      end: Offset.zero,
    ).animate(curved);
    _opacityAnimation = Tween<double>(
      begin: 0.0,
      end: 1.0,
    ).animate(
      CurvedAnimation(
        parent: _visibilityController,
        curve: const Interval(0.0, 0.8, curve: Curves.easeOut),
        reverseCurve: const Interval(0.2, 1.0, curve: Curves.easeIn),
      ),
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
    final bottomInset = MediaQuery.of(context).padding.bottom;
    final effectiveBottomInset = bottomInset > 0 ? bottomInset : 8.0;

    // Check system accessibility reduced transparency setting
    final bool reduceTransparency =
        MediaQuery.maybeOf(context)?.accessibleNavigation == true ||
        widget.variant == TabBarGlassVariant.fallback;

    final isNight = widget.variant == TabBarGlassVariant.night || context.heyLane.isDark;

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
        ? const Color(0x1FF4F3EE)
        : const Color(0x140B3328); // rgba(11, 51, 40, 0.08)

    final Color lensColor = isNight
        ? const Color(0x2E1C8A64) // emerald tint in dark mode (no yellow)
        : const Color(0x21007F5F); // rgba(0, 127, 95, 0.13)

    return Positioned(
      left: HeyLaneSpacing.tabBarInsetSide,
      right: HeyLaneSpacing.tabBarInsetSide,
      bottom: effectiveBottomInset + 8.0,
      height: HeyLaneSpacing.tabBarHeight,
      child: IgnorePointer(
        ignoring: !widget.visible,
        child: SlideTransition(
          position: _slideAnimation,
          child: FadeTransition(
            opacity: _opacityAnimation,
            child: Container(
        decoration: BoxDecoration(
          borderRadius: HeyLaneRadius.borderFull,
          boxShadow: const [
            BoxShadow(
              color: Color(0x330B3328), // 0 14px 34px rgba(11, 51, 40, 0.20)
              offset: Offset(0, 14),
              blurRadius: 34,
              spreadRadius: 0,
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: HeyLaneRadius.borderFull,
          child: GlassContainer(
            forceFallback: reduceTransparency,
            spec: HeyLaneGlassSpec(
              fill: barBackground,
              blur: blurSigma,
              saturate: saturateMultiplier,
              borderColor: innerEdge,
              borderWidth: 1.0,
            ),
            borderRadius: HeyLaneRadius.borderFull,
            child: Container(
              padding: const EdgeInsets.all(6.0),
              decoration: BoxDecoration(
                borderRadius: HeyLaneRadius.borderFull,
                border: Border.all(color: outerHairline, width: 1.0),
              ),
              child: Stack(
                children: [
                  // Sliding lens pill behind active tab (instant switch if reduce motion is on)
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final itemWidth = constraints.maxWidth / HeyLaneTab.values.length;
                      final activeIndex = HeyLaneTab.values.indexOf(widget.activeTab);
                      final bool disableAnimations = MediaQuery.maybeOf(context)?.disableAnimations == true;

                      return Stack(
                        children: [
                          AnimatedPositioned(
                            duration: disableAnimations ? Duration.zero : const Duration(milliseconds: 420),
                            curve: Curves.easeOutCubic,
                            left: activeIndex * itemWidth,
                            top: 0,
                            bottom: 0,
                            width: itemWidth,
                            child: Container(
                              decoration: BoxDecoration(
                                color: lensColor,
                                borderRadius: HeyLaneRadius.borderFull,
                                border: Border.all(color: Colors.white.withValues(alpha: isNight ? .15 : .7)),
                                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [lensColor.withValues(alpha: .25), lensColor]),
                                boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .04), blurRadius: 8, offset: const Offset(0, 3))],
                              ),
                            ),
                          ),
                          Row(
                            children: HeyLaneTab.values.map((tab) {
                              final isActive = tab == widget.activeTab;
                              final badgeCount =
                                  tab == HeyLaneTab.chat ? widget.unreadChatCount : 0;

                              return Expanded(
                                child: _TabBarItem(
                                  tab: tab,
                                  isActive: isActive,
                                  isNight: isNight,
                                  badgeCount: badgeCount,
                                  onTap: () {
                                    HapticFeedback.lightImpact();
                                    widget.onTabSelected(tab);
                                  },
                                ),
                              );
                            }).toList(),
                          ),
                        ],
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      ),
      ),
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

  @override
  Widget build(BuildContext context) {
    // Colors for active and inactive states
    final activeColor = isNight ? const Color(0xFF2CC896) : HeyLaneColors.emerald;
    final inactiveColor =
        isNight ? const Color(0xFFC9DCD3) : HeyLaneColors.ink2; // #3E4A45

    final textColor = isActive ? activeColor : inactiveColor;
    final fontWeight = isActive ? FontWeight.w600 : FontWeight.w500;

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
                  // Animated crossfade between outline and duotone icon
                  SizedBox(
                    width: 24,
                    height: 24,
                    child: AnimatedCrossFade(
                      duration: HeyLaneMotion.fast,
                      firstCurve: HeyLaneMotion.standard,
                      secondCurve: HeyLaneMotion.standard,
                      crossFadeState: isActive
                          ? CrossFadeState.showFirst
                          : CrossFadeState.showSecond,
                      firstChild: (isNight || tab == HeyLaneTab.chat)
                          ? HeyLaneIcon.onDark(
                              tab.iconName,
                              size: 24,
                              color: activeColor,
                            )
                          : HeyLaneIcon(
                              tab.iconName,
                              size: 24,
                            ),
                      secondChild: HeyLaneIcon.outline(
                        tab.iconName,
                        size: 24,
                        color: inactiveColor,
                      ),
                    ),
                  ),

                  // Red unread badge (16 tall, 10pt bold white, top-right of icon)
                  if (badgeCount > 0)
                    Positioned(
                      top: -4,
                      right: -10,
                      child: Container(
                        height: 16,
                        constraints: const BoxConstraints(minWidth: 16),
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.badge,
                          borderRadius: HeyLaneRadius.borderFull,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          badgeCount > 99 ? '99+' : badgeCount.toString(),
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
                style: HeyLaneType.tab(
                  color: textColor,
                  active: isActive,
                ).copyWith(fontWeight: fontWeight),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
