import 'package:flutter/material.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/screens/auth/profile_setup_screen.dart';

/// LocationPermissionScreen (05-location-permission.png):
/// - Map preview with 5km radius ring
/// - "within 5 km, only while the app is open"
/// - "Allow location" primary button -> triggers system permission
/// - "Choose my area instead" secondary button -> manual picker fallback
/// - Tab bar HIDDEN
class LocationPermissionScreen extends StatelessWidget {
  final String? phoneNumber;

  const LocationPermissionScreen({super.key, this.phoneNumber});

  Future<void> _onAllowLocation(BuildContext context) async {
    try {
      await Permission.locationWhenInUse.request();
    } catch (_) {}
    if (context.mounted) {
      _onProceed(context);
    }
  }

  void _onProceed(BuildContext context) {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ProfileSetupScreen(phoneNumber: phoneNumber),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: HeyLaneSpacing.s4,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Map preview with 5km radius ring
              Expanded(
                child: Center(
                  child: Container(
                    width: 260,
                    height: 260,
                    decoration: BoxDecoration(
                      color: HeyLaneColors.segment,
                      shape: BoxShape.circle,
                      border: Border.all(color: HeyLaneColors.hairline, width: 2),
                    ),
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        // 5km pulsating circle
                        Container(
                          width: 200,
                          height: 200,
                          decoration: BoxDecoration(
                            color: HeyLaneColors.emerald.withValues(alpha: 0.10),
                            shape: BoxShape.circle,
                            border: Border.all(color: HeyLaneColors.emerald, width: 1.5),
                          ),
                        ),
                        // Center user pin
                        Container(
                          width: 48,
                          height: 48,
                          decoration: const BoxDecoration(
                            color: HeyLaneColors.night,
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: Color(0x330B3328),
                                blurRadius: 10,
                                offset: Offset(0, 4),
                              ),
                            ],
                          ),
                          child: const Center(
                            child: HeyLaneIcon(
                              HeyLaneIconName.uiLocate,
                              size: 24,
                              color: HeyLaneColors.gold,
                            ),
                          ),
                        ),
                        // 5 km badge
                        Positioned(
                          bottom: 24,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.white,
                              borderRadius: HeyLaneRadius.borderFull,
                              border: Border.all(color: HeyLaneColors.hairline),
                            ),
                            child: Text(
                              '5 km radius',
                              style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                  .copyWith(fontWeight: FontWeight.w700),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 20),

              Text(
                'Find spots in your lane',
                textAlign: TextAlign.center,
                style: HeyLaneType.title1(),
              ),
              const SizedBox(height: 8),
              Text(
                'HeyLane looks for local kirana, cafes, and pharmacy perks within 5 km, only while the app is open.',
                textAlign: TextAlign.center,
                style: HeyLaneType.body(color: HeyLaneColors.ink3),
              ),

              const SizedBox(height: 32),

              HeyLaneButton.primary(
                label: 'Allow location access',
                onPressed: () => _onAllowLocation(context),
              ),

              const SizedBox(height: 12),

              HeyLaneButton.secondary(
                label: 'Choose my area instead',
                onPressed: () => _onProceed(context),
              ),

              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
