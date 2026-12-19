import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:math' as math;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/screens/onboarding/welcome_screen.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';

/// Reveals the brand while the session restores, then fades into the first page.
/// SVG decoding and the destination's first layout happen while motion is idle.
class OpeningAnimationScreen extends StatefulWidget {
  final bool isReturningUser;
  final bool isSessionReady;
  final Widget? destination;

  const OpeningAnimationScreen({
    super.key,
    this.isReturningUser = false,
    this.isSessionReady = true,
    this.destination,
  });

  @override
  State<OpeningAnimationScreen> createState() => _OpeningAnimationScreenState();
}

class _OpeningAnimationScreenState extends State<OpeningAnimationScreen>
    with TickerProviderStateMixin {
  static const _introEnd = 1100 / 3400;
  late final _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 3400),
  );
  late final _handoff = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 280),
  );
  late final _fadeCurve = CurvedAnimation(
    parent: _handoff,
    curve: Curves.easeInOut,
  );
  late final _splashOpacity = ReverseAnimation(_fadeCurve);
  bool _started = false;
  bool _introComplete = false;
  bool _finishing = false;
  bool _openingComplete = false;
  bool _reduceMotion = false;
  Widget? _destination;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduceMotion = MediaQuery.disableAnimationsOf(context);
    if (_started) return;
    _started = true;
    WidgetsBinding.instance.addPostFrameCallback((_) => _startOpening());
  }

  Future<void> _startOpening() async {
    if (!mounted) return;
    // Each loader shares flutter_svg's cache with the rendered logo layers.
    try {
      await Future.wait([
        SvgAssetLoader('assets/logo-layers/ribbon.svg').loadBytes(context),
        for (var i = 0; i < 7; i++)
          SvgAssetLoader('assets/logo-layers/l$i.svg').loadBytes(context),
      ]);
    } catch (error) {
      // An unavailable brand asset must not block access to the app.
      debugPrint('Opening logo preload failed: $error');
    }
    if (!mounted) return;
    try {
      if (_reduceMotion) {
        _controller.value = _introEnd;
      } else {
        await _controller
            .animateTo(
              _introEnd,
              duration: Duration(milliseconds: widget.isReturningUser ? 450 : 1100),
            )
            .orCancel;
      }
      if (!mounted) return;
      _introComplete = true;
      _finishOpening();
    } on TickerCanceled {
      // The user left this screen while the opening was running.
    }
  }

  @override
  void didUpdateWidget(covariant OpeningAnimationScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isSessionReady && !oldWidget.isSessionReady) _finishOpening();
  }

  Future<void> _finishOpening() async {
    if (!mounted || !_introComplete || !widget.isSessionReady || _finishing) {
      return;
    }
    _finishing = true;
    try {
      if (!widget.isReturningUser && !_reduceMotion) {
        await _controller.forward().orCancel;
        if (!mounted) return;
      }
      // Lay out only the initial page beneath the stationary, opaque splash.
      // Keep it mounted throughout the fade so there is no second route build.
      setState(() {
        _destination =
            widget.destination ??
            (widget.isReturningUser
                ? const HeyLaneAppShell()
                : const WelcomeScreen());
      });
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted) return;
      if (_reduceMotion) {
        _handoff.value = 1;
      } else {
        await _handoff.forward().orCancel;
      }
      if (mounted) setState(() => _openingComplete = true);
    } on TickerCanceled {
      // Both animation futures are cancelled safely when this screen is removed.
    }
  }

  @override
  void dispose() {
    _fadeCurve.dispose();
    _controller.dispose();
    _handoff.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        if (_destination != null)
          TickerMode(
            enabled: _openingComplete,
            child: RepaintBoundary(child: _destination!),
          ),
        if (!_openingComplete)
          // Block taps on the destination until its first frame is fully visible.
          AbsorbPointer(
            child: FadeTransition(
              opacity: _splashOpacity,
              child: RepaintBoundary(
                child: _OpeningArtwork(
                  animation: _controller,
                  isReturningUser: widget.isReturningUser,
                  reduceMotion: _reduceMotion,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

double _interval(Animation<double> animation, double start, double end) =>
    Interval(start / 3.4, end / 3.4).transform(animation.value);

class _OpeningArtwork extends StatelessWidget {
  const _OpeningArtwork({
    required this.animation,
    required this.isReturningUser,
    required this.reduceMotion,
  });

  final Animation<double> animation;
  final bool isReturningUser;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: Stack(
        fit: StackFit.expand,
        children: [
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
                      AnimatedBuilder(
                        animation: animation,
                        child: const _LogoLayer(asset: 'ribbon'),
                        builder: (context, child) {
                          final progress = reduceMotion
                              ? 1.0
                              : const Cubic(
                                  0.65,
                                  0,
                                  0.35,
                                  1,
                                ).transform(_interval(animation, 0.04, 0.59));
                          return Opacity(
                            opacity: reduceMotion
                                ? 1
                                : _interval(animation, 0.04, 0.22),
                            child: ClipRect(
                              child: Align(
                                heightFactor: progress,
                                child: child,
                              ),
                            ),
                          );
                        },
                      ),
                      for (var i = 0; i < 7; i++)
                        AnimatedBuilder(
                          animation: animation,
                          child: _LogoLayer(asset: 'l$i'),
                          builder: (context, child) {
                            final start = 0.22 + i * 0.045;
                            final progress = reduceMotion
                                ? 1.0
                                : const Cubic(0.215, 0.61, 0.355, 1).transform(
                                    _interval(animation, start, start + 0.43),
                                  );
                            return Opacity(
                              opacity: progress,
                              child: Transform.translate(
                                offset: Offset(0, (1 - progress) * 5),
                                child: child,
                              ),
                            );
                          },
                        ),
                    ],
                  ),
                ),
                // Reserve the same space before and after session restoration.
                const SizedBox(height: 24),
                AnimatedBuilder(
                  animation: animation,
                  child: Text(
                    context.tr('Your city remembers you.'),
                    style: HeyLaneType.title3(color: HeyLaneColors.ink3),
                  ),
                  builder: (context, child) {
                    final progress = isReturningUser
                        ? 0.0
                        : reduceMotion
                        ? 1.0
                        : _interval(animation, 1.25, 1.75);
                    return Opacity(
                      opacity: progress,
                      child: Transform.translate(
                        offset: Offset(0, (1 - progress) * 8),
                        child: child,
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
          if (!isReturningUser && !reduceMotion)
            IgnorePointer(
              child: CustomPaint(painter: _CircleRevealPainter(animation)),
            ),
        ],
      ),
    );
  }
}

class _LogoLayer extends StatelessWidget {
  const _LogoLayer({required this.asset});
  final String asset;

  @override
  Widget build(BuildContext context) => RepaintBoundary(
    child: SvgPicture.asset(
      'assets/logo-layers/$asset.svg',
      width: 280,
      height: 72,
    ),
  );
}

class _CircleRevealPainter extends CustomPainter {
  _CircleRevealPainter(this.animation) : super(repaint: animation);
  final Animation<double> animation;

  @override
  void paint(Canvas canvas, Size size) {
    final progress = const Cubic(
      0.65,
      0,
      0.35,
      1,
    ).transform(_interval(animation, 2.20, 2.90));
    if (progress == 0) return;
    final radius =
        math.sqrt(size.width * size.width + size.height * size.height) / 2 + 50;
    canvas.drawCircle(
      size.center(Offset.zero),
      radius * progress,
      Paint()..color = HeyLaneColors.night,
    );
  }

  @override
  bool shouldRepaint(_CircleRevealPainter oldDelegate) =>
      oldDelegate.animation != animation;
}
