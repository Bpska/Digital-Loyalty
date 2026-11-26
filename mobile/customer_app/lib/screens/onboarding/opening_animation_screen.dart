import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/screens/onboarding/welcome_screen.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';

/// OpeningAnimationScreen:
/// Cold start logo reveal sequence based on design/docs/08-motion-and-opening-animation.md
/// - 0.04–0.59s: Ribbon reveals from centre with heightFactor clip (inOut Cubic(0.65,0,0.35,1))
/// - 0.22–0.92s: H, e, y, L, a, n, e wipe up from bottom and rise 5pt (staggered 45ms, Cubic(0.215,0.61,0.355,1))
/// - 1.25–1.75s: "Your city remembers you." fades up 8pt (new users only)
/// - 2.20–2.90s: Night-green circle grows from ribbon centre to fill screen
/// - 2.90–3.40s: Welcome content fades up (or cross-fade to Home if returning user)
class OpeningAnimationScreen extends StatefulWidget {
  final bool isReturningUser;

  const OpeningAnimationScreen({
    super.key,
    this.isReturningUser = false,
  });

  @override
  State<OpeningAnimationScreen> createState() => _OpeningAnimationScreenState();
}

class _OpeningAnimationScreenState extends State<OpeningAnimationScreen>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;

  // Timings (total duration: 3.4s for new user, 1.1s for returning user)
  static const double _totalDurationMs = 3400.0;

  @override
  void initState() {
    super.initState();
    final duration = widget.isReturningUser
        ? const Duration(milliseconds: 1100)
        : const Duration(milliseconds: 3400);

    _controller = AnimationController(vsync: this, duration: duration);

    _controller.forward().then((_) {
      if (mounted) {
        if (widget.isReturningUser) {
          Navigator.of(context).pushReplacement(
            PageRouteBuilder(
              pageBuilder: (_, __, ___) => const HeyLaneAppShell(),
              transitionsBuilder: (_, a, __, c) =>
                  FadeTransition(opacity: a, child: c),
              transitionDuration: const Duration(milliseconds: 200),
            ),
          );
        } else {
          Navigator.of(context).pushReplacement(
            PageRouteBuilder(
              pageBuilder: (_, __, ___) => const WelcomeScreen(),
              transitionsBuilder: (_, a, __, c) =>
                  FadeTransition(opacity: a, child: c),
              transitionDuration: const Duration(milliseconds: 300),
            ),
          );
        }
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  double _interval(double startS, double endS) {
    final start = (startS * 1000) / _totalDurationMs;
    final end = (endS * 1000) / _totalDurationMs;
    return Interval(
      start.clamp(0.0, 1.0),
      end.clamp(0.0, 1.0),
    ).transform(_controller.value);
  }

  @override
  Widget build(BuildContext context) {
    final bool disableAnimations = MediaQuery.of(context).disableAnimations;

    if (disableAnimations) {
      // Reduce Motion: instantly assembled logo
      return const Scaffold(
        backgroundColor: HeyLaneColors.paper,
        body: Center(
          child: SizedBox(
            width: 280,
            child: _AssembledLogo(),
          ),
        ),
      );
    }

    final screenSize = MediaQuery.of(context).size;
    // Radius from centre to farthest corner = half the diagonal + safety margin
    final maxRadius = math.sqrt(
      screenSize.width * screenSize.width + screenSize.height * screenSize.height,
    ) / 2 + 50;

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        // 1. Ribbon Animation (0.04s - 0.59s, Cubic(0.65, 0, 0.35, 1))
        final ribbonProgress = _interval(0.04, 0.59);
        final ribbonCurve = const Cubic(0.65, 0.0, 0.35, 1.0).transform(ribbonProgress);
        final ribbonOpacity = _interval(0.04, 0.22).clamp(0.0, 1.0);

        // 2. Letters Animation (0.22s - 0.92s, 45ms stagger, 0.43s each, Cubic(0.215, 0.61, 0.355, 1))
        const letterCurve = Cubic(0.215, 0.61, 0.355, 1.0);
        final List<double> letterProgress = List.generate(7, (i) {
          final start = 0.22 + (i * 0.045);
          final end = start + 0.43;
          final p = _interval(start, end);
          return letterCurve.transform(p);
        });

        // 3. Tagline (1.25s - 1.75s, 8pt rise)
        final taglineProgress = _interval(1.25, 1.75);
        final taglineOpacity = taglineProgress.clamp(0.0, 1.0);
        final taglineRise = (1.0 - taglineProgress) * 8.0;

        // 4. Night-Green Circle Expansion (2.20s - 2.90s, Cubic(0.65, 0, 0.35, 1))
        final circleProgress = _interval(2.20, 2.90);
        final circleCurve = const Cubic(0.65, 0.0, 0.35, 1.0).transform(circleProgress);
        final circleRadius = circleCurve * maxRadius;

        return Scaffold(
          backgroundColor: HeyLaneColors.paper,
          body: Stack(
            fit: StackFit.expand,
            children: [
              // Logo & Tagline Container (centred, width 280)
              Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 280,
                      height: 72,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          // Ribbon symbol (reveals with heightFactor)
                          Opacity(
                            opacity: ribbonOpacity,
                            child: ClipRect(
                              child: Align(
                                alignment: Alignment.center,
                                heightFactor: ribbonCurve,
                                child: SvgPicture.asset(
                                  'assets/logo-layers/ribbon.svg',
                                  width: 280,
                                ),
                              ),
                            ),
                          ),

                          // 7 Staggered Letters: l0 to l6
                          ...List.generate(7, (i) {
                            final p = letterProgress[i];
                            return Opacity(
                              opacity: p.clamp(0.0, 1.0),
                              child: Transform.translate(
                                offset: Offset(0, (1.0 - p) * 5.0),
                                child: SvgPicture.asset(
                                  'assets/logo-layers/l$i.svg',
                                  width: 280,
                                ),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),

                    const SizedBox(height: 24),

                    // Tagline "Your city remembers you."
                    if (!widget.isReturningUser)
                      Opacity(
                        opacity: taglineOpacity,
                        child: Transform.translate(
                          offset: Offset(0, taglineRise),
                          child: Text(
                            'Your city remembers you.',
                            style: HeyLaneType.title3(color: HeyLaneColors.ink3),
                          ),
                        ),
                      ),
                  ],
                ),
              ),

              // Night-green circle expansion ("The pin opens")
              if (!widget.isReturningUser && circleRadius > 0.001)
                Positioned.fill(
                  child: RepaintBoundary(
                    child: ClipPath(
                      clipper: _CircleRevealClipper(
                        center: Offset(screenSize.width / 2, screenSize.height / 2),
                        radius: circleRadius,
                      ),
                      child: const ColoredBox(color: HeyLaneColors.night),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _CircleRevealClipper extends CustomClipper<Path> {
  final Offset center;
  final double radius;

  _CircleRevealClipper({required this.center, required this.radius});

  @override
  Path getClip(Size size) {
    return Path()..addOval(Rect.fromCircle(center: center, radius: radius));
  }

  @override
  bool shouldReclip(_CircleRevealClipper oldClipper) =>
      oldClipper.radius != radius;
}

class _AssembledLogo extends StatelessWidget {
  const _AssembledLogo();

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 280,
          height: 72,
          child: Stack(
            children: [
              SvgPicture.asset('assets/logo-layers/ribbon.svg', width: 280),
              ...List.generate(7, (i) => SvgPicture.asset('assets/logo-layers/l$i.svg', width: 280)),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text('Your city remembers you.', style: HeyLaneType.title3(color: HeyLaneColors.ink3)),
      ],
    );
  }
}
