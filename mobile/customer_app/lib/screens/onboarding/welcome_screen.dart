import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/screens/onboarding/onboarding_screen.dart';
import 'package:scanloyal_customer/screens/auth/phone_login_screen.dart';

/// WelcomeScreen: Shown directly after opening animation circle reveal (design/02-screens-png/01-opening-4-welcome.png)
/// - Background: Night map at 55% opacity under a vertical dark gradient
/// - Language switch: "English · ଓଡ଼ିଆ"
/// - White HeyLane symbol
/// - "Your city remembers you." in display-l
/// - Gold "Get started" button (Primary on dark)
/// - Outline "I already have an account" button (on-dark secondary)
/// - Tab bar HIDDEN
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.night,
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Background night gradient overlay
          Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  HeyLaneColors.nightSurface,
                  HeyLaneColors.night,
                  HeyLaneColors.nightDeep,
                ],
              ),
            ),
          ),

          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: HeyLaneSpacing.screenMargin,
                vertical: HeyLaneSpacing.s4,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  // Top Row: Language toggle "English · ଓଡ଼ିଆ"
                  Align(
                    alignment: Alignment.topRight,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: const Color(0x1AF4F3EE),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: const Color(0x33F4F3EE)),
                      ),
                      child: Text(
                        'English · ଓଡ଼ିଆ',
                        style: HeyLaneType.caption(color: HeyLaneColors.textOnDark)
                            .copyWith(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),

                  const Spacer(flex: 2),

                  // White HeyLane Ribbon Symbol
                  SvgPicture.asset(
                    'assets/logo-layers/ribbon-white.svg',
                    width: 72,
                    height: 72,
                  ),

                  const SizedBox(height: 28),

                  // Display Headline
                  Text(
                    'Your city\nremembers you.',
                    textAlign: TextAlign.center,
                    style: HeyLaneType.displayL(color: HeyLaneColors.textOnDark),
                  ),

                  const SizedBox(height: 14),

                  // Value proposition
                  Text(
                    'Perks, passes, and conversations at every neighborhood shop you love.',
                    textAlign: TextAlign.center,
                    style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark),
                  ),

                  const Spacer(flex: 3),

                  // Primary CTA (Gold on dark)
                  HeyLaneButton.primaryDark(
                    label: 'Get started',
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const OnboardingScreen()),
                      );
                    },
                  ),

                  const SizedBox(height: 12),

                  // Secondary CTA (On-dark secondary)
                  HeyLaneButton.onDarkSecondary(
                    label: 'I already have an account',
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const PhoneLoginScreen()),
                      );
                    },
                  ),

                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
