import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/screens/auth/auth_screen.dart';

/// OnboardingScreen: 3 swipeable slides with real component preview illustrations (02-onboarding.png)
/// - Slide 1: Local Places & Lane Maps
/// - Slide 2: "Your circle first" (local friends and trusted neighborhood vibes)
/// - Slide 3: Points and passes ("Fill the wheel")
/// - Pill page indicator + "Next" button.
/// - Tab bar HIDDEN
class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentIndex = 0;

  void _onNext() {
    if (_currentIndex < 2) {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    } else {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const AuthScreen(initialIsRegister: true)),
      );
    }
  }

  void _onSkip() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const AuthScreen(initialIsRegister: true)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        leading: _currentIndex > 0
            ? IconButton(
                icon: const HeyLaneIcon(HeyLaneIconName.uiBack, size: 24, color: HeyLaneColors.ink),
                onPressed: () {
                  _pageController.previousPage(
                    duration: const Duration(milliseconds: 250),
                    curve: Curves.easeOut,
                  );
                },
              )
            : const SizedBox.shrink(),
        actions: [
          HeyLaneButton.text(
            label: 'Skip',
            onPressed: _onSkip,
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            // PageView with 3 slides
            Expanded(
              child: PageView(
                controller: _pageController,
                onPageChanged: (i) => setState(() => _currentIndex = i),
                children: [
                  _buildSlide(
                    title: 'Your favorite lane,\nall in one view',
                    subtitle: 'Discover verified kirana stores, cafes, pharmacies, and clinics in your neighborhood.',
                    illustration: const _Slide1Illustration(),
                  ),
                  _buildSlide(
                    title: 'Your circle first,\nno spam or noise',
                    subtitle: 'Direct quotes, honest advice, and real updates from neighbors and store owners.',
                    illustration: const _Slide2Illustration(),
                  ),
                  _buildSlide(
                    title: 'Fill the wheel,\nunlock your pass',
                    subtitle: 'The Konark wheel counts every visit and rewards you with genuine local merchant perks.',
                    illustration: const _Slide3Illustration(),
                  ),
                ],
              ),
            ),

            // Bottom Controls: Pill indicators & Next button
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: HeyLaneSpacing.screenMargin,
                vertical: HeyLaneSpacing.s4,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Pill indicators
                  Row(
                    children: List.generate(3, (index) {
                      final isActive = index == _currentIndex;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        margin: const EdgeInsets.only(right: 6),
                        width: isActive ? 24 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: isActive ? HeyLaneColors.night : HeyLaneColors.track,
                          borderRadius: HeyLaneRadius.borderFull,
                        ),
                      );
                    }),
                  ),

                  // Next / Get Started button
                  HeyLaneButton.primary(
                    label: _currentIndex == 2 ? 'Get started' : 'Next',
                    fullWidth: false,
                    onPressed: _onNext,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSlide({
    required String title,
    required String subtitle,
    required Widget illustration,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          const SizedBox(height: 16),
          // Illustration container
          Expanded(
            child: Center(
              child: illustration,
            ),
          ),
          const SizedBox(height: 24),
          // Typography
          Text(
            title,
            textAlign: TextAlign.center,
            style: HeyLaneType.title1(),
          ),
          const SizedBox(height: 10),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: HeyLaneType.body(color: HeyLaneColors.ink3),
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

class _Slide1Illustration extends StatelessWidget {
  const _Slide1Illustration();

  @override
  Widget build(BuildContext context) {
    return const HeyLanePhotoCard(
      name: 'Local Merchant',
      category: 'COMMERCE',
      meta: 'Bhubaneswar · Open now',
      pointsStatus: 'Loyalty Pass Ready',
      pointsProgress: 1.0,
    );
  }
}

class _Slide2Illustration extends StatelessWidget {
  const _Slide2Illustration();

  @override
  Widget build(BuildContext context) {
    return const HeyLaneQuoteCard(
      quote: 'Direct connection with neighbourhood stores, fresh updates and authentic recommendations.',
      author: 'Community Member',
      placeName: 'Local Favourite',
      isNight: true,
    );
  }
}

class _Slide3Illustration extends StatelessWidget {
  const _Slide3Illustration();

  @override
  Widget build(BuildContext context) {
    return const PassCard(
      placeName: 'Neighbourhood Store',
      kind: 'MEMBERSHIP PASS',
      memberName: 'Member',
      benefit: 'Special member privileges',
      validity: 'Active',
      isActive: true,
    );
  }
}
