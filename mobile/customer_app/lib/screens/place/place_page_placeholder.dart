import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';

/// PlacePagePlaceholder forwards to the fully implemented PlacePageScreen.
class PlacePagePlaceholder extends StatelessWidget {
  final String? placeName;
  final String? categoryEyebrow;
  final String? heroImageUrl;

  const PlacePagePlaceholder({
    super.key,
    this.placeName,
    this.categoryEyebrow,
    this.heroImageUrl,
  });

  @override
  Widget build(BuildContext context) {
    // Check if arguments were passed via Navigator.pushNamed(..., arguments: ...)
    final args = ModalRoute.of(context)?.settings.arguments;
    String name = placeName ?? 'Example Café';
    String eyebrow = categoryEyebrow ?? 'CAFÉ · PATIA';
    String? hero = heroImageUrl;

    if (args is Map<String, dynamic>) {
      name = args['placeName'] as String? ?? name;
      eyebrow = args['categoryEyebrow'] as String? ?? eyebrow;
      hero = args['heroImageUrl'] as String? ?? hero;
    }

    return PlacePageScreen(
      placeName: name,
      categoryEyebrow: eyebrow,
      heroImageUrl: hero ?? 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80',
    );
  }
}
