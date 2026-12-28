import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/screens/auth/auth_screen.dart';
import 'package:scanloyal_customer/screens/onboarding/onboarding_screen.dart';

/// WelcomeScreen: Shown directly after opening animation circle reveal (design/02-screens-png/01-opening-4-welcome.png)
/// - Background: Night map at 55% opacity under a vertical dark gradient
/// - Language switch: "English · ଓଡ଼ିଆ"
/// - White HeyLane symbol
/// - "Your city remembers you." in display-l
/// - Gold "Get started" button (Primary on dark)
/// - Outline "I already have an account" button (on-dark secondary)
/// - Tab bar HIDDEN
class WelcomeScreen extends ConsumerStatefulWidget {
  const WelcomeScreen({super.key});

  @override
  ConsumerState<WelcomeScreen> createState() => _WelcomeScreenState();
}

const _languageOptions = [
  (code: 'en', label: 'English', native: 'English'),
  (code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ'),
  (code: 'hi', label: 'Hindi', native: 'हिन्दी'),
];

class _WelcomeScreenState extends ConsumerState<WelcomeScreen> {
  String _labelForCode(String code) {
    for (final opt in _languageOptions) {
      if (opt.code == code) return opt.native;
    }
    return context.tr('English');
  }

  void _showLanguageDialog() {
    final currentCode = ref.read(localeProvider).languageCode;
    showModalBottomSheet(
      context: context,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: BoxDecoration(
          color: context.heyLane.surface,
          borderRadius: HeyLaneRadius.sheetTop,
        ),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 5,
                decoration: BoxDecoration(
                  color: context.heyLane.track,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
              ),
            ),
            const SizedBox(height: 18),
            Text(
              context.tr('Choose Language / ଭାଷା ବାଛନ୍ତୁ'),
              style: HeyLaneType.title3(color: context.heyLane.text),
            ),
            const SizedBox(height: 14),
            ..._languageOptions.map(
              (opt) => Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (opt != _languageOptions.first)
                    Divider(color: context.heyLane.border, height: 1),
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const HeyLaneIcon(
                      HeyLaneIconName.uiLanguage,
                      size: 22,
                      color: HeyLaneColors.emerald,
                    ),
                    title: Text(
                      '${opt.native} (${opt.label})',
                      style: HeyLaneType.body(
                        color: context.heyLane.text,
                      ).copyWith(fontWeight: FontWeight.w600),
                    ),
                    trailing: currentCode == opt.code
                        ? const Icon(
                            Icons.check_circle,
                            color: HeyLaneColors.emerald,
                            size: 22,
                          )
                        : null,
                    onTap: () {
                      ref
                          .read(localeProvider.notifier)
                          .setLocale(Locale(opt.code));
                      Navigator.of(ctx).pop();
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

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
            child: ResponsiveFormScroll(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 48),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Top Row: Interactive Language toggle "English · ଓଡ଼ିଆ"
                  Align(
                    alignment: Alignment.topRight,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: _showLanguageDialog,
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 48),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0x1AF4F3EE),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: const Color(0x33F4F3EE)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const HeyLaneIcon(
                              HeyLaneIconName.uiLanguage,
                              size: 14,
                              color: HeyLaneColors.textOnDark,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              _labelForCode(
                                ref.watch(localeProvider).languageCode,
                              ),
                              style: HeyLaneType.caption(
                                color: HeyLaneColors.textOnDark,
                              ).copyWith(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  // Center Hero + CTA Stack grouped together so buttons sit comfortably above the bottom
                  Padding(
                    padding: const EdgeInsets.only(top: 24, bottom: 24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Center(
                          child: SvgPicture.asset(
                            'assets/logo-layers/ribbon-symbol-white.svg',
                            width: 84,
                            height: 64,
                            fit: BoxFit.contain,
                          ),
                        ),
                        const SizedBox(height: 28),
                        Text(
                          context.tr('Your city\nremembers you.'),
                          textAlign: TextAlign.center,
                          style: HeyLaneType.displayL(
                            color: HeyLaneColors.textOnDark,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Center(
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 320),
                            child: Text(
                              context.tr(
                                'Perks, passes, and conversations at every neighborhood shop you love.',
                              ),
                              textAlign: TextAlign.center,
                              style: HeyLaneType.body(
                                color: HeyLaneColors.textSoftOnDark,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 36),

                        // Primary CTA (Gold on dark)
                        HeyLaneButton.primaryDark(
                          label: context.tr('Get started'),
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => const OnboardingScreen(),
                              ),
                            );
                          },
                        ),

                        const SizedBox(height: 12),

                        // Secondary CTA (On-dark secondary)
                        HeyLaneButton.onDarkSecondary(
                          label: context.tr('I already have an account'),
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) =>
                                    const AuthScreen(initialIsRegister: false),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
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
