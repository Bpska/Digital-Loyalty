import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';

/// Rides Screen (Coming Soon)
/// Pushed from Home category tile, tab bar remains VISIBLE.
/// Specs: design/docs/05-screens.md §11, design/09-source-reference/V4Rides.dc.html, design/02-screens-png/11-rides-coming-soon.png
/// Rules: DO NOT show any booking UI, fare calculator, or ride interface.
class RidesScreen extends StatefulWidget {
  final ScrollController? scrollController;

  const RidesScreen({
    super.key,
    this.scrollController,
  });

  @override
  State<RidesScreen> createState() => _RidesScreenState();
}

class _RidesScreenState extends State<RidesScreen> {
  bool _joinedList = false;

  @override
  Widget build(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;

    return Scaffold(
      backgroundColor: HeyLaneColors.night,
      body: Stack(
        children: [
          // Background subtle ambient map/radial gradient
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: 440,
            child: Container(
              decoration: const BoxDecoration(
                gradient: RadialGradient(
                  center: Alignment(0, -0.6),
                  radius: 1.2,
                  colors: [
                    HeyLaneColors.nightSurface,
                    HeyLaneColors.night,
                  ],
                ),
              ),
            ),
          ),

          // Main Content
          SingleChildScrollView(
            controller: widget.scrollController,
            physics: const BouncingScrollPhysics(),
            padding: EdgeInsets.fromLTRB(
              24,
              topPadding > 0 ? topPadding + 8 : 59,
              24,
              HeyLaneSpacing.contentBottomPadding, // 128px clears floating tab bar
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Top Bar: Glass Back Button
                Align(
                  alignment: Alignment.centerLeft,
                  child: Semantics(
                    label: context.tr('Back'),
                    button: true,
                    child: GestureDetector(
                      onTap: () {
                        HapticFeedback.lightImpact();
                        Navigator.of(context).maybePop();
                      },
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: HeyLaneColors.nightSurface.withValues(alpha: 0.6),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: HeyLaneColors.hairlineOnDark,
                          ),
                        ),
                        alignment: Alignment.center,
                        child:  HeyLaneIcon(
                          HeyLaneIconName.uiBack,
                          size: 20,
                          color: HeyLaneColors.paper,
                          semanticLabel: context.tr('Back'),
                        ),
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: 52),

                // Hero Icon: 112x112 gold squircle with large auto-rickshaw icon
                Container(
                  width: 112,
                  height: 112,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.gold,
                    borderRadius: BorderRadius.circular(32),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.35),
                        blurRadius: 40,
                        offset: const Offset(0, 20),
                      ),
                    ],
                  ),
                  alignment: Alignment.center,
                  child: const HeyLaneIcon(
                    HeyLaneIconName.catRide,
                    size: 64,
                    color: HeyLaneColors.night,
                  ),
                ),

                const SizedBox(height: 32),

                // COMING SOON Overline pill
                Container(
                  height: 26,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: HeyLaneColors.gold.withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  alignment: Alignment.center,
                  child:  Text(
                    context.tr('COMING SOON'),
                    style: TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.08 * 12,
                      color: HeyLaneColors.gold,
                    ),
                  ),
                ),

                const SizedBox(height: 16),

                // Headline
                Text(
                  context.tr('Rides are coming to Bhubaneswar'),
                  textAlign: TextAlign.center,
                  style: HeyLaneType.title1(color: HeyLaneColors.white).copyWith(
                    fontFamily: 'Bricolage Grotesque',
                    fontWeight: FontWeight.w600,
                    fontSize: 28,
                    height: 34 / 28,
                    letterSpacing: -0.02 * 28,
                  ),
                ),

                const SizedBox(height: 12),

                // Value proposition
                Text(
                  context.tr('Autos and cabs from drivers who pay one monthly fee, not a cut of every trip.'),
                  textAlign: TextAlign.center,
                  style: HeyLaneType.bodyL(color: HeyLaneColors.textSoftOnDark).copyWith(
                    fontSize: 15,
                    height: 22 / 15,
                  ),
                ),

                const SizedBox(height: 32),

                // Bullet points
                _buildRidesFeatureList(),

                const SizedBox(height: 48),

                // Primary on Dark CTA: "Join the early list" (gold fill, night text)
                HeyLaneButton.primaryDark(
                  label: _joinedList ? context.tr("You're on the early list") : context.tr('Join the early list'),
                  onPressed: () {
                    HapticFeedback.mediumImpact();
                    setState(() {
                      _joinedList = true;
                    });
                    ScaffoldMessenger.of(context).showSnackBar(
                       SnackBar(
                        content: Text(context.tr("You're on the early list. We'll announce when rides open in Patia.")),
                        duration: Duration(seconds: 3),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRidesFeatureList() {
    return Column(
      children: [
        _buildFeatureItem(
          step: '1',
          text: context.tr('Book from any place page or the map'),
        ),
        const SizedBox(height: 14),
        _buildFeatureItem(
          step: '2',
          text: context.tr('Planned: share your trip with trusted contacts'),
        ),
      ],
    );
  }

  Widget _buildFeatureItem({
    required String step,
    required String text,
  }) {
    return Row(
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            color: HeyLaneColors.paper.withValues(alpha: 0.1),
            shape: BoxShape.circle,
          ),
          alignment: Alignment.center,
          child: Text(
            step,
            style: const TextStyle(
              fontFamily: 'Geist',
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: HeyLaneColors.gold,
            ),
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(
              fontFamily: 'Geist',
              fontSize: 14,
              color: HeyLaneColors.textSoftOnDark,
            ),
          ),
        ),
      ],
    );
  }
}
