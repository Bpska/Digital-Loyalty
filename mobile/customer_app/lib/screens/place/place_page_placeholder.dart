import 'package:flutter/material.dart';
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
  final List<String>? coverPhotos;
  final String? description;
  final String? featuredQuote;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? address;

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
    this.coverPhotos,
    this.description,
    this.featuredQuote,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.address,
  });

  @override
  Widget build(BuildContext context) {
    // Check if arguments were passed via Navigator.pushNamed(..., arguments: ...)
    final args = ModalRoute.of(context)?.settings.arguments;
<<<<<<< HEAD
    String name = placeName ?? 'Place';
    String eyebrow = categoryEyebrow ?? 'PLACE · PATIA';
=======
    String? bId = businessId;
    String? brId = branchId;
    String? bType = businessType;
    String? cat = category;
    String? ph = phone;
    String name = placeName ?? 'Example Café';
    String eyebrow = categoryEyebrow ?? 'CAFÉ · PATIA';
>>>>>>> c3d98689449a53334430965a639990774d827d7a
    String? hero = heroImageUrl;
    List<String> photos = coverPhotos ?? [];
    String? desc = description;
    String? quote = featuredQuote;
    String? offPrice = offerPrice;
    String? offText = offerText;
    String? hours = openingHours;
    String? addr = address;

    if (args is Map<String, dynamic>) {
      bId = args['businessId'] as String? ?? bId;
      brId = args['branchId'] as String? ?? brId;
      bType = args['businessType'] as String? ?? bType;
      cat = args['category'] as String? ?? cat;
      ph = args['phone'] as String? ?? ph;
      name = args['placeName'] as String? ?? name;
      eyebrow = args['categoryEyebrow'] as String? ?? eyebrow;
      hero = args['heroImageUrl'] as String? ?? hero;
      desc = args['description'] as String? ?? desc;
      quote = args['featuredQuote'] as String? ?? quote;
      offPrice = args['offerPrice'] as String? ?? offPrice;
      offText = args['offerText'] as String? ?? offText;
      hours = args['openingHours'] as String? ?? hours;
      addr = args['address'] as String? ?? addr;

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
      heroImageUrl: (hero != null && hero.isNotEmpty)
          ? hero
          : (photos.isNotEmpty
              ? photos.first
              : 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80'),
      coverPhotos: photos,
      description: desc,
      featuredQuote: quote,
      offerPrice: offPrice,
      offerText: offText,
      openingHours: hours,
      address: addr,
    );
  }
}
