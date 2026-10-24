import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/widgets/city_skyline_illustration.dart';
import 'package:scanloyal_customer/features/superapp/widgets/login_bottom_sheet.dart';

/// Smooth Curved ClipPath for the bottom 35% white sheet
class TopWaveClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) {
    final path = Path();
    path.moveTo(0, 36);
    // Smooth s-curve / convex arch
    path.quadraticBezierTo(size.width * 0.5, 0, size.width, 36);
    path.lineTo(size.width, size.height);
    path.lineTo(0, size.height);
    path.close();
    return path;
  }

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}

class SuperWelcomeScreen extends ConsumerWidget {
  final VoidCallback onAuthenticated;

  const SuperWelcomeScreen({
    super.key,
    required this.onAuthenticated,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedLang = ref.watch(selectedLanguageProvider);
    final size = MediaQuery.of(context).size;

    return Scaffold(
      backgroundColor: SuperAppTheme.primaryEmerald,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // TOP 65% CONTAINER
            Expanded(
              flex: 65,
              child: Stack(
                children: [
                  // Subtle top radial glow
                  Positioned(
                    top: -60,
                    right: -40,
                    child: Container(
                      width: 240,
                      height: 240,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white.withOpacity(0.08),
                      ),
                    ),
                  ),

                  // Brand Logo & Tagline Header
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        const SizedBox(height: 12),
                        // Grab-inspired Clean Brand Logo
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.12),
                                    blurRadius: 12,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.bolt_rounded,
                                    color: SuperAppTheme.primaryEmerald,
                                    size: 26,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'SuperApp',
                                    style: SuperAppTheme.headlineLarge.copyWith(
                                      color: SuperAppTheme.primaryEmerald,
                                      fontWeight: FontWeight.w900,
                                      fontSize: 24,
                                      letterSpacing: -0.5,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),

                        // Tagline
                        Text(
                          'Your everyday everything app',
                          textAlign: TextAlign.center,
                          style: SuperAppTheme.titleLarge.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.2,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Rides • Food • QR Dine-In • Stays • Clinics • POS',
                          textAlign: TextAlign.center,
                          style: SuperAppTheme.bodySmall.copyWith(
                            color: Colors.white.withOpacity(0.85),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Vector / Custom Illustration Area (Cab, Bike & City Skyline)
                  const Positioned(
                    bottom: 0,
                    left: 0,
                    right: 0,
                    child: CitySkylineIllustration(),
                  ),
                ],
              ),
            ),

            // BOTTOM 35% CONTAINER WITH SMOOTH CLIPPATH
            Expanded(
              flex: 35,
              child: ClipPath(
                clipper: TopWaveClipper(),
                child: Container(
                  width: double.infinity,
                  color: SuperAppTheme.surfaceWhite,
                  padding: const EdgeInsets.fromLTRB(24, 28, 24, 20),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      // 1. Language selector pills (English | ଓଡ଼ିଆ | हिंदी)
                      Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              _buildLanguagePill(
                                ref,
                                label: 'English',
                                isSelected: selectedLang == 'English',
                              ),
                              const SizedBox(width: 10),
                              _buildLanguagePill(
                                ref,
                                label: 'ଓଡ଼ିଆ',
                                isSelected: selectedLang == 'ଓଡ଼ିଆ',
                              ),
                              const SizedBox(width: 10),
                              _buildLanguagePill(
                                ref,
                                label: 'हिंदी',
                                isSelected: selectedLang == 'हिंदी',
                              ),
                            ],
                          ),
                        ],
                      ),

                      // 2 & 3. Full-width Pill Action Buttons
                      Column(
                        children: [
                          // Solid Green Pill Button: "Log In"
                          SizedBox(
                            width: double.infinity,
                            height: 54,
                            child: ElevatedButton(
                              onPressed: () {
                                LoginBottomSheet.show(
                                  context,
                                  onLoginSuccess: onAuthenticated,
                                );
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: SuperAppTheme.primaryEmerald,
                                foregroundColor: Colors.white,
                                elevation: 4,
                                shadowColor: SuperAppTheme.primaryEmerald.withOpacity(0.4),
                                shape: const StadiumBorder(),
                              ),
                              child: Text(
                                'Log In',
                                style: SuperAppTheme.titleLarge.copyWith(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 16,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),

                          // Full-width Soft-Mint (#E8F8F2) Pill Button: "New to SuperApp? Sign up!"
                          SizedBox(
                            width: double.infinity,
                            height: 54,
                            child: ElevatedButton(
                              onPressed: () {
                                LoginBottomSheet.show(
                                  context,
                                  onLoginSuccess: onAuthenticated,
                                );
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: SuperAppTheme.squircleMintTint,
                                foregroundColor: SuperAppTheme.primaryEmerald,
                                elevation: 0,
                                shape: const StadiumBorder(),
                                side: const BorderSide(
                                  color: Color(0xFFC8E6C9),
                                  width: 1.2,
                                ),
                              ),
                              child: Text(
                                'New to SuperApp? Sign up!',
                                style: SuperAppTheme.titleLarge.copyWith(
                                  color: SuperAppTheme.primaryEmerald,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 15,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),

                      // Quick guest exploration link
                      GestureDetector(
                        onTap: onAuthenticated,
                        child: Text(
                          'Explore Bhubaneswar as Guest →',
                          style: SuperAppTheme.bodySmall.copyWith(
                            color: SuperAppTheme.textMuted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLanguagePill(
    WidgetRef ref, {
    required String label,
    required bool isSelected,
  }) {
    return GestureDetector(
      onTap: () {
        ref.read(selectedLanguageProvider.notifier).state = label;
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
        decoration: BoxDecoration(
          color: isSelected ? SuperAppTheme.squircleMintTint : Colors.grey.shade100,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade300,
            width: isSelected ? 1.5 : 1,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
            color: isSelected ? SuperAppTheme.primaryEmerald : SuperAppTheme.textDark,
          ),
        ),
      ),
    );
  }
}
