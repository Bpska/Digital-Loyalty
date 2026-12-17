import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_svg/flutter_svg.dart';

enum HeyLaneIconVariant {
  duotone,
  outline,
  duotoneOnDark,
}

/// The official 39 HeyLane icons.
/// Strictly uses official design assets. No Material icons or emoji.
enum HeyLaneIconName {
  // Categories
  catCafe('cat-cafe'),
  catClinic('cat-clinic'),
  catGrocery('cat-grocery'),
  catPharmacy('cat-pharmacy'),
  catRestaurant('cat-restaurant'),
  catRide('cat-ride'),
  catSalon('cat-salon'),
  catStay('cat-stay'),

  // Tabs
  tabHome('tab-home'),
  tabLaneMaps('tab-lane-maps'),
  tabChat('tab-chat'),
  tabPasses('tab-passes'),

  // UI Icons
  uiBack('ui-back'),
  uiBookmark('ui-bookmark'),
  uiCalendar('ui-calendar'),
  uiCamera('ui-camera'),
  uiChevronDown('ui-chevron-down'),
  uiChevronRight('ui-chevron-right'),
  uiCircle('ui-circle'),
  uiClock('ui-clock'),
  uiClose('ui-close'),
  uiDirections('ui-directions'),
  uiDocument('ui-document'),
  uiFilter('ui-filter'),
  uiHelp('ui-help'),
  uiInfo('ui-info'),
  uiLanguage('ui-language'),
  uiLayers('ui-layers'),
  uiList('ui-list'),
  uiLocate('ui-locate'),
  uiPhone('ui-phone'),
  uiPlace('ui-place'),
  uiPlus('ui-plus'),
  uiSearch('ui-search'),
  uiSend('ui-send'),
  uiShare('ui-share'),
  uiShield('ui-shield'),
  uiStar('ui-star'),
  uiWalk('ui-walk');

  final String key;
  const HeyLaneIconName(this.key);
}

class HeyLaneIcon extends StatelessWidget {
  final HeyLaneIconName name;
  final double size;
  final HeyLaneIconVariant variant;
  final Color? color;
  final Color? accentColor;
  final String? semanticLabel;

  const HeyLaneIcon(
    this.name, {
    super.key,
    this.size = 24.0,
    this.variant = HeyLaneIconVariant.duotone,
    this.color,
    this.accentColor,
    this.semanticLabel,
  });

  /// Outline variant constructor
  const HeyLaneIcon.outline(
    this.name, {
    super.key,
    this.size = 24.0,
    this.color,
    this.semanticLabel,
  })  : variant = HeyLaneIconVariant.outline,
        accentColor = null;

  /// Duotone on-dark variant constructor
  const HeyLaneIcon.onDark(
    this.name, {
    super.key,
    this.size = 24.0,
    this.color,
    this.accentColor,
    this.semanticLabel,
  })  : variant = HeyLaneIconVariant.duotoneOnDark;

  @override
  Widget build(BuildContext context) {
    String folder;
    final dark = context.heyLane.isDark;
    switch (variant) {
      case HeyLaneIconVariant.duotone:
        folder = dark && color == null ? 'duotone-on-dark' : 'duotone';
        break;
      case HeyLaneIconVariant.outline:
        folder = 'outline';
        break;
      case HeyLaneIconVariant.duotoneOnDark:
        folder = 'duotone-on-dark';
        break;
    }

    final assetPath = 'assets/icons/$folder/${name.key}.svg';

    ColorFilter? colorFilter;
    final tint = color ?? (dark && variant == HeyLaneIconVariant.outline ? context.heyLane.text : null);
    if (tint != null) {
      colorFilter = ColorFilter.mode(tint, BlendMode.srcIn);
    }

    return SvgPicture.asset(
      assetPath,
      width: size,
      height: size,
      colorFilter: colorFilter,
      semanticsLabel: semanticLabel ?? name.key,
    );
  }
}
