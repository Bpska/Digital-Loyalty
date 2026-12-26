import 'dart:math' as math;
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/screens/auth/auth_screen.dart';

/// OnboardingScreen: 3 swipeable editorial onboarding slides matching HeyLane's
/// warm ivory + deep forest-green visual system:
/// - Slide 1: 1 OF 3 · LANE MAPS ("Your lane, all in one view.")
/// - Slide 2: 2 OF 3 · LANE VIBES ("Your circle first.") — exact tilted photo cards
///            + floating "3 people you know have been" circle badge.
/// - Slide 3: 3 OF 3 · VIP PASSES ("Fill the wheel, unlock your pass.")
class OnboardingScreen extends StatefulWidget {
  final int initialPage;

  const OnboardingScreen({super.key, this.initialPage = 0});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  static const Color _bgLight = Color(0xFFF5F4EE);
  static const Color _bgDark = Color(0xFF0E1513);
  static const Color _forestDark = Color(0xFF0A2F24);
  static const Color _emeraldAccent = Color(0xFF00875A);
  static const Color _ochreCircle = Color(0xFF9B6515);
  static const Color _amberCircle = Color(0xFFF4B41A);

  late final PageController _pageController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialPage.clamp(0, 2);
    _pageController = PageController(initialPage: _currentIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _onBack() {
    if (_currentIndex > 0) {
      _pageController.previousPage(
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
      );
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    }
  }

  void _onNext() {
    if (_currentIndex < 2) {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
      );
    } else {
      _goToAuth();
    }
  }

  void _goToAuth() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => const AuthScreen(initialIsRegister: true),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final bgColor = isDark ? _bgDark : _bgLight;
    final primaryText = isDark ? Colors.white : const Color(0xFF111815);
    final secondaryText =
        isDark ? const Color(0xFFA9B4AE) : const Color(0xFF535D58);
    final dotInactive =
        isDark ? Colors.white.withValues(alpha: 0.24) : const Color(0xFFD5D4CC);

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        child: Column(
          children: [
            // Top bar: Back chevron on left, Skip on right
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 16, 4),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  IconButton(
                    onPressed: _onBack,
                    icon: Icon(
                      Icons.chevron_left_rounded,
                      size: 30,
                      color: primaryText,
                    ),
                    tooltip: context.tr('Back'),
                  ),
                  TextButton(
                    onPressed: _goToAuth,
                    style: TextButton.styleFrom(
                      foregroundColor: secondaryText,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                    ),
                    child: Text(
                      context.tr('Skip'),
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: secondaryText,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Swipeable 3-slide PageView
            Expanded(
              child: PageView(
                controller: _pageController,
                onPageChanged: (i) => setState(() => _currentIndex = i),
                children: [
                  _OnboardingSlideLayout(
                    eyebrow: '1 OF 3 · LANE MAPS',
                    title: context.tr('Your lane, all in one view.'),
                    subtitle: context.tr(
                      'Discover verified cafés, hotels, salons, and neighbourhood favourites around you.',
                    ),
                    primaryText: primaryText,
                    secondaryText: secondaryText,
                    illustration: const _Slide1LaneMapsIllustration(),
                  ),
                  _OnboardingSlideLayout(
                    eyebrow: '2 OF 3 · LANE VIBES',
                    title: context.tr('Your circle first.'),
                    subtitle: context.tr(
                      'What people you actually know say about a place shows up first. Community reviews are always there too.',
                    ),
                    primaryText: primaryText,
                    secondaryText: secondaryText,
                    illustration: const _Slide2CircleFirstIllustration(
                      forestDark: _forestDark,
                      emeraldAccent: _emeraldAccent,
                      ochreCircle: _ochreCircle,
                      amberCircle: _amberCircle,
                    ),
                  ),
                  _OnboardingSlideLayout(
                    eyebrow: '3 OF 3 · VIP PASSES',
                    title: context.tr('Unlock your VIP Pass.'),
                    subtitle: context.tr(
                      'Every visit counts. Reach a place’s spend milestone to unlock verified per-visit discounts and perks.',
                    ),
                    primaryText: primaryText,
                    secondaryText: secondaryText,
                    illustration: const _Slide3VipPassIllustration(),
                  ),
                ],
              ),
            ),

            // Centered Pagination Dots (dot · elongated emerald pill · dot)
            Padding(
              padding: const EdgeInsets.only(top: 4, bottom: 20),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(3, (index) {
                  final isActive = index == _currentIndex;
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    width: isActive ? 26 : 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: isActive ? _emeraldAccent : dotInactive,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  );
                }),
              ),
            ),

            // Full-width dark forest-green CTA button: "Next  >"
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
              child: SizedBox(
                width: double.infinity,
                height: 58,
                child: ElevatedButton(
                  onPressed: _onNext,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _forestDark,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(18),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        _currentIndex == 2
                            ? context.tr('Get started')
                            : context.tr('Next'),
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.1,
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Icon(
                        Icons.chevron_right_rounded,
                        size: 22,
                        color: Colors.white,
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
}

class _OnboardingSlideLayout extends StatelessWidget {
  final String eyebrow;
  final String title;
  final String subtitle;
  final Color primaryText;
  final Color secondaryText;
  final Widget illustration;

  const _OnboardingSlideLayout({
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.primaryText,
    required this.secondaryText,
    required this.illustration,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        return SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: constraints.maxHeight),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const SizedBox(height: 8),
                Center(child: illustration),
                const SizedBox(height: 28),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      eyebrow,
                      style: const TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF00875A),
                        letterSpacing: 1.35,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      title,
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 34,
                        fontWeight: FontWeight.w800,
                        color: primaryText,
                        height: 1.12,
                        letterSpacing: -0.7,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 16,
                        fontWeight: FontWeight.w400,
                        color: secondaryText,
                        height: 1.5,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        );
      },
    );
  }
}

/// Exact recreation of the uploaded "Your circle first." tilted card stack +
/// overlapping dark forest-green "3 people you know have been" pill.
class _Slide2CircleFirstIllustration extends StatelessWidget {
  final Color forestDark;
  final Color emeraldAccent;
  final Color ochreCircle;
  final Color amberCircle;

  const _Slide2CircleFirstIllustration({
    required this.forestDark,
    required this.emeraldAccent,
    required this.ochreCircle,
    required this.amberCircle,
  });

  @override
  Widget build(BuildContext context) {
    final screenW = MediaQuery.sizeOf(context).width;
    final stageW = math.min(screenW - 32, 360.0);
    final cardW = stageW * 0.72;

    return SizedBox(
      width: stageW,
      height: 360,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          // Back card (tilted counter-clockwise, top-left): Kunal's salon review
          Positioned(
            top: 10,
            left: 6,
            child: Transform.rotate(
              angle: -0.095,
              child: _VibePhotoReviewCard(
                width: cardW,
                imageAsset: 'assets/onboarding/vibe_salon_kunal.jpg',
                initials: 'KS',
                avatarColor: ochreCircle,
                authorName: 'Kunal Sharma',
                quote: 'Ask for the taper fade — he remembers your cut.',
              ),
            ),
          ),

          // Front card (tilted clockwise, lower-right): Ananya's café review
          Positioned(
            top: 98,
            right: 4,
            child: Transform.rotate(
              angle: 0.048,
              child: _VibePhotoReviewCard(
                width: cardW + 8,
                imageAsset: 'assets/onboarding/vibe_cafe_ananya.jpg',
                initials: 'AR',
                avatarColor: emeraldAccent,
                authorName: 'Ananya Rao',
                quote: 'The brass filter coffee is the reason I go.',
              ),
            ),
          ),

          // Floating dark forest-green pill overlapping bottom-left of front card
          Positioned(
            left: 0,
            bottom: 66,
            child: Container(
              padding: const EdgeInsets.fromLTRB(8, 7, 18, 7),
              decoration: BoxDecoration(
                color: forestDark,
                borderRadius: BorderRadius.circular(999),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.22),
                    blurRadius: 18,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 60,
                    height: 26,
                    child: Stack(
                      children: [
                        Positioned(
                          left: 0,
                          top: 1,
                          child: _CircleDot(
                            color: emeraldAccent,
                            borderColor: forestDark,
                          ),
                        ),
                        Positioned(
                          left: 16,
                          top: 1,
                          child: _CircleDot(
                            color: ochreCircle,
                            borderColor: forestDark,
                          ),
                        ),
                        Positioned(
                          left: 32,
                          top: 1,
                          child: _CircleDot(
                            color: amberCircle,
                            borderColor: forestDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 6),
                  const Text(
                    '3 people you know have been',
                    style: TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                      letterSpacing: -0.1,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CircleDot extends StatelessWidget {
  final Color color;
  final Color borderColor;

  const _CircleDot({required this.color, required this.borderColor});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 24,
      height: 24,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: borderColor, width: 2),
      ),
    );
  }
}

class _VibePhotoReviewCard extends StatelessWidget {
  final double width;
  final String imageAsset;
  final String initials;
  final Color avatarColor;
  final String authorName;
  final String quote;

  const _VibePhotoReviewCard({
    required this.width,
    required this.imageAsset,
    required this.initials,
    required this.avatarColor,
    required this.authorName,
    required this.quote,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 24,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: width,
            height: 136,
            child: Image.asset(
              imageAsset,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(
                color: const Color(0xFFE6E4DC),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.photo_outlined,
                  color: Color(0xFF7B8580),
                  size: 32,
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: avatarColor,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        initials,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Text(
                        authorName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF141B18),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  quote,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 13.5,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF2B3430),
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Slide1LaneMapsIllustration extends StatelessWidget {
  const _Slide1LaneMapsIllustration();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 28),
      child: HeyLanePhotoCard(
        name: context.tr('The Filter House Café'),
        category: 'CAFÉ · LANE MAPS',
        meta: context.tr('Bhubaneswar · Open now'),
        pointsStatus: context.tr('VIP Pass Available'),
        pointsProgress: 0.85,
      ),
    );
  }
}

class _Slide3VipPassIllustration extends StatelessWidget {
  const _Slide3VipPassIllustration();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 28),
      child: PassCard(
        placeName: context.tr('HeyLane Partner Hotel'),
        kind: context.tr('ROYAL VIP PASS'),
        memberName: context.tr('Original Holder'),
        benefit: context.tr('10% OFF per stay · Verified'),
        validity: context.tr('HLP-26-849201'),
        isActive: true,
      ),
    );
  }
}
