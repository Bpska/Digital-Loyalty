import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/screens/auth/contacts_permission_screen.dart';

class LocationPermissionScreen extends ConsumerStatefulWidget {
  final bool isOnboarding;
  final String? phoneNumber;

  const LocationPermissionScreen({
    super.key,
    this.isOnboarding = true,
    this.phoneNumber,
  });

  @override
  ConsumerState<LocationPermissionScreen> createState() => _LocationPermissionScreenState();
}

class _LocationPermissionScreenState extends ConsumerState<LocationPermissionScreen> {
  bool _isLoading = false;

  Future<void> _onAllow() async {
    setState(() => _isLoading = true);

    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled && mounted) {
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Location Services Disabled'),
          content: const Text('Please enable location services to continue.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            TextButton(onPressed: () { Navigator.pop(ctx); Geolocator.openLocationSettings(); }, child: const Text('Open Settings')),
          ],
        ),
      );
      if (mounted) setState(() => _isLoading = false);
      return;
    }

    final status = await Permission.locationWhenInUse.request();

    if (status.isPermanentlyDenied && mounted) {
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Permission Required'),
          content: const Text('Location permission was permanently denied. Please enable it in app settings.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            TextButton(onPressed: () { Navigator.pop(ctx); openAppSettings(); }, child: const Text('Open Settings')),
          ],
        ),
      );
      if (mounted) setState(() => _isLoading = false);
      return;
    }

    if (status.isGranted) {
      await _saveLocation();
    }

    if (mounted) {
      setState(() => _isLoading = false);
      _proceed();
    }
  }

  Future<void> _saveLocation() async {
    final prefs = await SharedPreferences.getInstance();
    try {
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 10)),
      );
      await prefs.setDouble('user_lat', pos.latitude);
      await prefs.setDouble('user_lng', pos.longitude);

      String city = 'Bhubaneswar';
      try {
        final placemarks = await placemarkFromCoordinates(pos.latitude, pos.longitude);
        if (placemarks.isNotEmpty) {
          city = placemarks.first.locality ?? placemarks.first.subAdministrativeArea ?? city;
        }
      } catch (_) {}
      await prefs.setString('user_city', city);
      await prefs.setBool('location_granted', true);

      final uid = ref.read(currentUserIdProvider);
      if (uid != null) {
        await FirebaseFirestore.instance.collection('users').doc(uid).set({
          'location': GeoPoint(pos.latitude, pos.longitude),
          'city': city,
          'locationUpdatedAt': FieldValue.serverTimestamp(),
        }, SetOptions(merge: true));
      }
    } catch (_) {
      await prefs.setBool('location_granted', true);
    }
  }

  Future<void> _onSkip() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('location_skipped', true);
    if (mounted) _proceed();
  }

  void _proceed() {
    if (widget.isOnboarding) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const ContactsPermissionScreen()),
      );
    } else {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin, vertical: 24),
          child: Column(
            children: [
              const Spacer(),
              Container(
                width: 120, height: 120,
                decoration: BoxDecoration(
                  color: HeyLaneColors.emerald.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(HeyLaneIconName.uiLocate, size: 48, color: HeyLaneColors.emerald),
                ),
              ),
              const SizedBox(height: 32),
              Text(
                'Find places near you',
                textAlign: TextAlign.center,
                style: const TextStyle(fontFamily: 'Bricolage Grotesque', fontSize: 24, fontWeight: FontWeight.w700, color: HeyLaneColors.ink),
              ),
              const SizedBox(height: 12),
              Text(
                'Allow location access so Lane Maps can show cafés, salons, restaurants and more around you in Bhubaneswar.',
                textAlign: TextAlign.center,
                style: TextStyle(fontFamily: 'Geist', fontSize: 15, height: 1.5, color: HeyLaneColors.ink.withValues(alpha: 0.6)),
              ),
              const Spacer(),
              SizedBox(
                width: double.infinity, height: 52,
                child: ElevatedButton(
                  onPressed: _isLoading ? null : _onAllow,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HeyLaneColors.emerald,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    elevation: 0,
                  ),
                  child: _isLoading
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : const Text('Allow Location', style: TextStyle(fontFamily: 'Geist', fontSize: 16, fontWeight: FontWeight.w600)),
                ),
              ),
              const SizedBox(height: 12),
              TextButton(
                onPressed: _isLoading ? null : _onSkip,
                child: Text(
                  'Skip for now',
                  style: TextStyle(fontFamily: 'Geist', fontSize: 15, color: HeyLaneColors.ink.withValues(alpha: 0.5)),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
