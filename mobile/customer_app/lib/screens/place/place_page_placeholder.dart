import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';

/// PlacePagePlaceholder forwards to the fully implemented PlacePageScreen.
class PlacePagePlaceholder extends StatelessWidget {
  final String? businessId;
  final String? branchId;
  final String? businessType;
  final String? category;
  final String? phone;
  final String? placeName;
  final String? categoryEyebrow;
  final String? heroImageUrl;
  final String? logoUrl;
  final List<String>? coverPhotos;
  final String? description;
  final String? featuredQuote;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? openingHoursTimeFormat;
  final String? address;
  final double? latitude;
  final double? longitude;
  final String? stayModeFilter;
  final int? selectedPackHours;

  const PlacePagePlaceholder({
    super.key,
    this.businessId,
    this.branchId,
    this.businessType,
    this.category,
    this.phone,
    this.placeName,
    this.categoryEyebrow,
    this.heroImageUrl,
    this.logoUrl,
    this.coverPhotos,
    this.description,
    this.featuredQuote,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.openingHoursTimeFormat,
    this.address,
    this.latitude,
    this.longitude,
    this.stayModeFilter,
    this.selectedPackHours,
  });

  @override
  Widget build(BuildContext context) {
    // Check if arguments were passed via Navigator.pushNamed(..., arguments: ...)
    final args = ModalRoute.of(context)?.settings.arguments;
    String? bId = businessId;
    String? brId = branchId;
    String? bType = businessType;
    String? cat = category;
    String? ph = phone;
    String name = placeName ?? '';
    String eyebrow = categoryEyebrow ?? '';
    String? hero = heroImageUrl;
    String? logo = logoUrl;
    List<String> photos = coverPhotos ?? [];
    String? sub;
    String? desc = description;
    String? quote = featuredQuote;
    String? offPrice = offerPrice;
    String? offText = offerText;
    String? hours = openingHours;
    String? hoursTimeFormat = openingHoursTimeFormat;
    String? addr = address;
    double? lat = latitude;
    double? lng = longitude;
    String? stayMode = stayModeFilter;
    int? packHrs = selectedPackHours;

    if (args is Map<String, dynamic>) {
      bId = args['businessId'] as String? ?? bId;
      brId = args['branchId'] as String? ?? brId;
      bType = args['businessType'] as String? ?? bType;
      cat = args['category'] as String? ?? cat;
      ph = args['phone'] as String? ?? ph;
      name = args['placeName'] as String? ?? name;
      eyebrow = args['categoryEyebrow'] as String? ?? eyebrow;
      sub = args['subtitle'] as String? ?? sub;
      hero = args['heroImageUrl'] as String? ?? hero;
      logo = args['logoUrl'] as String? ?? logo;
      desc = args['description'] as String? ?? desc;
      quote = args['featuredQuote'] as String? ?? quote;
      offPrice = args['offerPrice'] as String? ?? offPrice;
      offText = args['offerText'] as String? ?? offText;
      hours = args['openingHours'] as String? ?? hours;
      hoursTimeFormat = args['openingHoursTimeFormat'] as String? ?? hoursTimeFormat;
      addr = args['address'] as String? ?? addr;
      lat = (args['latitude'] as num?)?.toDouble() ?? lat;
      lng = (args['longitude'] as num?)?.toDouble() ?? lng;
      stayMode = args['stayModeFilter'] as String? ??
          ((args['preferHourly'] == true) ? 'hourly' : stayMode);
      packHrs = (args['selectedPackHours'] as num?)?.toInt() ?? packHrs;

      if (args['coverPhotos'] is List) {
        photos = (args['coverPhotos'] as List)
            .map((e) => e?.toString() ?? '')
            .where((url) => url.isNotEmpty)
            .toList();
      }
    }

    if (photos.isEmpty && hero != null && hero.isNotEmpty) {
      photos = [hero];
    }

    return PlacePageScreen(
      businessId: bId,
      branchId: brId,
      businessType: bType,
      category: cat,
      phone: ph,
      placeName: name,
      categoryEyebrow: eyebrow,
      subtitle: sub ?? '',
      heroImageUrl: (hero != null && hero.isNotEmpty)
          ? hero
          : (photos.isNotEmpty ? photos.first : ''),
      logoUrl: logo,
      coverPhotos: photos,
      description: desc,
      featuredQuote: quote,
      offerPrice: offPrice,
      offerText: offText,
      openingHours: hours,
      openingHoursTimeFormat: hoursTimeFormat,
      address: addr,
      latitude: lat,
      longitude: lng,
      stayModeFilter: stayMode,
      selectedPackHours: packHrs,
    );
  }
}
