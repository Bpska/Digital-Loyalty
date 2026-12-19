import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';

enum HeyLaneIconVariant {
  duotone,
  outline,
  duotoneOnDark,
}

/// Shared icon roles used throughout the customer app.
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
    final appearance = context.heyLane;
    final isOutline = variant == HeyLaneIconVariant.outline;
    final glyph = switch (name) {
      HeyLaneIconName.catCafe => Icons.local_cafe_outlined,
      HeyLaneIconName.catClinic => Icons.medical_services_outlined,
      HeyLaneIconName.catGrocery => Icons.shopping_basket_outlined,
      HeyLaneIconName.catPharmacy => Icons.local_pharmacy_outlined,
      HeyLaneIconName.catRestaurant => Icons.restaurant,
      HeyLaneIconName.catRide => Icons.directions_car_outlined,
      HeyLaneIconName.catSalon => Icons.content_cut,
      HeyLaneIconName.catStay => Icons.hotel_outlined,
      HeyLaneIconName.tabHome => isOutline ? Icons.home_outlined : Icons.home,
      HeyLaneIconName.tabLaneMaps => isOutline ? Icons.map_outlined : Icons.map,
      HeyLaneIconName.tabChat =>
        isOutline ? Icons.chat_bubble_outline : Icons.chat_bubble,
      HeyLaneIconName.tabPasses => isOutline
          ? Icons.confirmation_number_outlined
          : Icons.confirmation_number,
      HeyLaneIconName.uiBack => Icons.arrow_back,
      HeyLaneIconName.uiBookmark => Icons.bookmark_border,
      HeyLaneIconName.uiCalendar => Icons.calendar_today_outlined,
      HeyLaneIconName.uiCamera => Icons.camera_alt_outlined,
      HeyLaneIconName.uiChevronDown => Icons.keyboard_arrow_down,
      HeyLaneIconName.uiChevronRight => Icons.chevron_right,
      HeyLaneIconName.uiCircle => Icons.people_outline,
      HeyLaneIconName.uiClock => Icons.schedule,
      HeyLaneIconName.uiClose => Icons.close,
      HeyLaneIconName.uiDirections => Icons.directions_outlined,
      HeyLaneIconName.uiDocument => Icons.description_outlined,
      HeyLaneIconName.uiFilter => Icons.tune,
      HeyLaneIconName.uiHelp => Icons.help_outline,
      HeyLaneIconName.uiInfo => Icons.info_outline,
      HeyLaneIconName.uiLanguage => Icons.language,
      HeyLaneIconName.uiLayers => Icons.layers_outlined,
      HeyLaneIconName.uiList => Icons.list,
      HeyLaneIconName.uiLocate => Icons.my_location,
      HeyLaneIconName.uiPhone => Icons.phone_outlined,
      HeyLaneIconName.uiPlace => Icons.location_on_outlined,
      HeyLaneIconName.uiPlus => Icons.add,
      HeyLaneIconName.uiSearch => Icons.search,
      HeyLaneIconName.uiSend => Icons.send_outlined,
      HeyLaneIconName.uiShare => Icons.share_outlined,
      HeyLaneIconName.uiShield => Icons.shield_outlined,
      HeyLaneIconName.uiStar => isOutline ? Icons.star_outline : Icons.star,
      HeyLaneIconName.uiWalk => Icons.directions_walk,
    };

    return Icon(
      glyph,
      size: size,
      color: color ?? accentColor ?? (isOutline ? appearance.text : appearance.accent),
      semanticLabel: semanticLabel,
    );
  }
}
