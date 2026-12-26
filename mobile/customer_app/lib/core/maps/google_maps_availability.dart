import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';

/// Resolves whether the current build/runtime has a Google Maps API key configured.
/// Checks `--dart-define=GOOGLE_MAPS_KEY=...` on web/desktop, iOS bundle, and
/// AndroidManifest `com.google.android.geo.API_KEY` via MethodChannel on Android.
final googleMapsConfiguredProvider = FutureProvider<bool>((ref) async {
  if (kGoogleMapsKey.isNotEmpty) return true;
  if (kIsWeb) return false;
  if (defaultTargetPlatform == TargetPlatform.iOS) return true;
  if (defaultTargetPlatform != TargetPlatform.android) return false;
  const channel = MethodChannel('com.heylane.customer/maps');
  try {
    return await channel.invokeMethod<bool>('isConfigured') ?? false;
  } on MissingPluginException {
    return false;
  } on PlatformException {
    return false;
  }
});

/// Clean HeyLane daylight Google Maps style (warm paper background, emerald parks, subtle POIs).
const String heylaneGoogleMapDayStyle = '''[
  {"featureType":"poi.business","stylers":[{"visibility":"off"}]},
  {"featureType":"poi.park","elementType":"geometry","stylers":[{"color":"#d4e8d6"}]},
  {"featureType":"landscape.natural","elementType":"geometry","stylers":[{"color":"#f3f0e6"}]},
  {"featureType":"landscape.man_made","elementType":"geometry","stylers":[{"color":"#ece9df"}]},
  {"featureType":"road.highway","elementType":"geometry","stylers":[{"color":"#ffffff"}]},
  {"featureType":"road.highway","elementType":"geometry.stroke","stylers":[{"color":"#dfe4dc"}]},
  {"featureType":"road.arterial","elementType":"geometry","stylers":[{"color":"#ffffff"}]},
  {"featureType":"road.local","elementType":"geometry","stylers":[{"color":"#faf8f3"}]},
  {"featureType":"water","elementType":"geometry","stylers":[{"color":"#c9e2ec"}]}
]''';

/// HeyLane night-mode Google Maps style matching dark surfaces.
const String heylaneGoogleMapNightStyle = '''[
  {"elementType":"geometry","stylers":[{"color":"#19221f"}]},
  {"elementType":"labels.text.fill","stylers":[{"color":"#b1c0b7"}]},
  {"elementType":"labels.text.stroke","stylers":[{"color":"#101715"}]},
  {"featureType":"poi.business","stylers":[{"visibility":"off"}]},
  {"featureType":"road","elementType":"geometry","stylers":[{"color":"#34443c"}]},
  {"featureType":"water","elementType":"geometry","stylers":[{"color":"#101d24"}]}
]''';
