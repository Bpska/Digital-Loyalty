import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// Design System Debug Screen to verify Phase 0 tokens, colors, typography,
/// elevations, glass variants, and all 39 icons.
class DebugDesignSystemScreen extends StatefulWidget {
  const DebugDesignSystemScreen({super.key});

  @override
  State<DebugDesignSystemScreen> createState() => _DebugDesignSystemScreenState();
}

class _DebugDesignSystemScreenState extends State<DebugDesignSystemScreen> {
  HeyLaneIconVariant _selectedIconVariant = HeyLaneIconVariant.duotone;

  @override
  Widget build(BuildContext context) {
    final isDark = _selectedIconVariant == HeyLaneIconVariant.duotoneOnDark;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text(
          'HeyLane Design System',
          style: HeyLaneType.title3(color: HeyLaneColors.ink),
        ),
        actions: [
          IconButton(
            icon: const HeyLaneIcon(HeyLaneIconName.uiClose, size: 20),
            onPressed: () => Navigator.of(context).maybePop(),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s4,
        ),
        children: [
          _buildSectionHeader('1. BRAND COLORS'),
          _buildColorRow([
            _ColorSwatch('night', HeyLaneColors.night, HeyLaneColors.white),
            _ColorSwatch('nightDeep', HeyLaneColors.nightDeep, HeyLaneColors.white),
            _ColorSwatch('nightSurface', HeyLaneColors.nightSurface, HeyLaneColors.white),
            _ColorSwatch('nightSoft', HeyLaneColors.nightSoft, HeyLaneColors.white),
          ]),
          const SizedBox(height: HeyLaneSpacing.s2),
          _buildColorRow([
            _ColorSwatch('emerald', HeyLaneColors.emerald, HeyLaneColors.white),
            _ColorSwatch('emeraldDark', HeyLaneColors.emeraldDark, HeyLaneColors.white),
            _ColorSwatch('emeraldTint', HeyLaneColors.emeraldTint, HeyLaneColors.ink),
          ]),
          const SizedBox(height: HeyLaneSpacing.s2),
          _buildColorRow([
            _ColorSwatch('gold', HeyLaneColors.gold, HeyLaneColors.ink),
            _ColorSwatch('goldTint', HeyLaneColors.goldTint, HeyLaneColors.goldInk),
            _ColorSwatch('goldInk', HeyLaneColors.goldInk, HeyLaneColors.white),
            _ColorSwatch('sos', HeyLaneColors.sos, HeyLaneColors.white),
          ]),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _buildSectionHeader('2. NEUTRAL & ON-DARK'),
          _buildColorRow([
            _ColorSwatch('ink', HeyLaneColors.ink, HeyLaneColors.white),
            _ColorSwatch('ink2', HeyLaneColors.ink2, HeyLaneColors.white),
            _ColorSwatch('ink3', HeyLaneColors.ink3, HeyLaneColors.white),
            _ColorSwatch('ink4', HeyLaneColors.ink4, HeyLaneColors.white),
          ]),
          const SizedBox(height: HeyLaneSpacing.s2),
          _buildColorRow([
            _ColorSwatch('paper', HeyLaneColors.paper, HeyLaneColors.ink, hasBorder: true),
            _ColorSwatch('paper2', HeyLaneColors.paper2, HeyLaneColors.ink, hasBorder: true),
            _ColorSwatch('segment', HeyLaneColors.segment, HeyLaneColors.ink, hasBorder: true),
            _ColorSwatch('track', HeyLaneColors.track, HeyLaneColors.ink, hasBorder: true),
            _ColorSwatch('line', HeyLaneColors.line, HeyLaneColors.ink, hasBorder: true),
          ]),
          const SizedBox(height: HeyLaneSpacing.s2),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s3),
            decoration: BoxDecoration(
              color: HeyLaneColors.night,
              borderRadius: HeyLaneRadius.borderM,
            ),
            child: Row(
              children: [
                Expanded(child: _ColorSwatch('text', HeyLaneColors.textOnDark, HeyLaneColors.ink)),
                const SizedBox(width: HeyLaneSpacing.s2),
                Expanded(child: _ColorSwatch('textSoft', HeyLaneColors.textSoftOnDark, HeyLaneColors.ink)),
                const SizedBox(width: HeyLaneSpacing.s2),
                Expanded(child: _ColorSwatch('textMuted', HeyLaneColors.textMutedOnDark, HeyLaneColors.ink)),
                const SizedBox(width: HeyLaneSpacing.s2),
                Expanded(child: _ColorSwatch('openGreen', HeyLaneColors.openGreen, HeyLaneColors.ink)),
              ],
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _buildSectionHeader('3. TYPOGRAPHY'),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Display XL (44pt 700)', style: HeyLaneType.displayXl()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Display L (34pt 600)', style: HeyLaneType.displayL()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Title 1 (28pt 600)', style: HeyLaneType.title1()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Title 2 (22pt 600)', style: HeyLaneType.title2()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Title 3 (20pt 600)', style: HeyLaneType.title3()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Quote (24pt 500) "Lane vibe"', style: HeyLaneType.quote()),
                const Divider(height: HeyLaneSpacing.s6, color: HeyLaneColors.line),
                Text('Body L (16/24 400) — HeyLane community and rewards', style: HeyLaneType.bodyL()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Body (15/22 400) — Every rupee spent stays in the neighborhood', style: HeyLaneType.body()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Body S (14/20 400) — Supporting local kirana and cafes', style: HeyLaneType.bodyS()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Label (13/18 600) — Chip & Badge', style: HeyLaneType.label()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Caption (12/16 400) — Secondary metadata', style: HeyLaneType.caption()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('OVERLINE (12/16 700 +8% TRACKING)', style: HeyLaneType.overline()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text('Input Style (16pt safe): Never below 16 on inputs', style: HeyLaneType.input()),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  'ଓଡ଼ିଆ ଟେକ୍ସଟ୍ (Odia Fallback): ହେ ଲେନ୍ ସ୍ଥାନୀୟ ବଜାର',
                  style: HeyLaneType.odiaFallback(fontSize: 16),
                ),
              ],
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _buildSectionHeader('4. ELEVATIONS'),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: HeyLaneElevation.cardDecoration(context, borderRadius: HeyLaneRadius.borderL),
            child: Text('card (Hairline border only)', style: HeyLaneType.body()),
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: HeyLaneElevation.raisedDecoration(context, borderRadius: HeyLaneRadius.borderL),
            child: Text('raised (Hairline + 14/32 soft shadow)', style: HeyLaneType.body()),
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: HeyLaneElevation.floatingDecoration(context, borderRadius: HeyLaneRadius.borderL),
            child: Text('floating (Hairline + 14/34 floating shadow)', style: HeyLaneType.body()),
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: BoxDecoration(
              color: HeyLaneColors.night,
              borderRadius: HeyLaneRadius.borderXl,
              boxShadow: HeyLaneElevation.passCard,
            ),
            child: Text(
              'passCard (Deep 20/40 shadow on night green)',
              style: HeyLaneType.body(color: HeyLaneColors.textOnDark),
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          _buildSectionHeader('5. GLASS SPECIFICATIONS'),
          Stack(
            children: [
              Container(
                height: 140,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [HeyLaneColors.night, HeyLaneColors.emerald, HeyLaneColors.gold],
                  ),
                  borderRadius: HeyLaneRadius.borderL,
                ),
              ),
              Positioned.fill(
                child: Padding(
                  padding: const EdgeInsets.all(HeyLaneSpacing.s3),
                  child: Row(
                    children: [
                      Expanded(
                        child: GlassContainer(
                          spec: HeyLaneGlass.light,
                          borderRadius: HeyLaneRadius.borderM,
                          padding: const EdgeInsets.all(HeyLaneSpacing.s2),
                          child: Center(
                            child: Text(
                              'light\n(62% blur 24)',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(color: HeyLaneColors.ink),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: HeyLaneSpacing.s2),
                      Expanded(
                        child: GlassContainer(
                          spec: HeyLaneGlass.onPhoto,
                          borderRadius: HeyLaneRadius.borderM,
                          padding: const EdgeInsets.all(HeyLaneSpacing.s2),
                          child: Center(
                            child: Text(
                              'onPhoto\n(22% blur 20)',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(color: HeyLaneColors.white),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: HeyLaneSpacing.s2),
                      Expanded(
                        child: GlassContainer(
                          spec: HeyLaneGlass.dark,
                          borderRadius: HeyLaneRadius.borderM,
                          padding: const EdgeInsets.all(HeyLaneSpacing.s2),
                          child: Center(
                            child: Text(
                              'dark\n(58% night)',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(color: HeyLaneColors.textOnDark),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: HeyLaneSpacing.s2),
                      Expanded(
                        child: GlassContainer(
                          spec: HeyLaneGlass.fallback,
                          borderRadius: HeyLaneRadius.borderM,
                          padding: const EdgeInsets.all(HeyLaneSpacing.s2),
                          child: Center(
                            child: Text(
                              'fallback\n(paper 96%)',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(color: HeyLaneColors.ink),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildSectionHeader('6. ALL 39 ICONS'),
              SegmentedButton<HeyLaneIconVariant>(
                segments: const [
                  ButtonSegment(
                    value: HeyLaneIconVariant.duotone,
                    label: Text('Duo'),
                  ),
                  ButtonSegment(
                    value: HeyLaneIconVariant.outline,
                    label: Text('Out'),
                  ),
                  ButtonSegment(
                    value: HeyLaneIconVariant.duotoneOnDark,
                    label: Text('Dark'),
                  ),
                ],
                selected: {_selectedIconVariant},
                onSelectionChanged: (set) {
                  setState(() {
                    _selectedIconVariant = set.first;
                  });
                },
              ),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            decoration: BoxDecoration(
              color: isDark ? HeyLaneColors.night : HeyLaneColors.white,
              border: Border.all(color: HeyLaneColors.hairline),
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Wrap(
              spacing: HeyLaneSpacing.s3,
              runSpacing: HeyLaneSpacing.s3,
              children: HeyLaneIconName.values.map((iconName) {
                return Container(
                  width: 72,
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(
                    color: isDark ? HeyLaneColors.nightSurface : HeyLaneColors.paper,
                    borderRadius: HeyLaneRadius.borderS,
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      HeyLaneIcon(
                        iconName,
                        variant: _selectedIconVariant,
                        size: 28,
                      ),
                      const SizedBox(height: HeyLaneSpacing.s1),
                      Text(
                        iconName.key.replaceFirst(RegExp(r'^(cat|ui|tab)-'), ''),
                        style: HeyLaneType.caption(
                          color: isDark ? HeyLaneColors.textMutedOnDark : HeyLaneColors.ink4,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: HeyLaneSpacing.s2),
      child: Text(
        title,
        style: HeyLaneType.overline(color: HeyLaneColors.ink3),
      ),
    );
  }

  Widget _buildColorRow(List<Widget> children) {
    return Row(
      children: children
          .map(
            (c) => Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: c,
              ),
            ),
          )
          .toList(),
    );
  }
}

class _ColorSwatch extends StatelessWidget {
  final String label;
  final Color color;
  final Color textColor;
  final bool hasBorder;

  const _ColorSwatch(
    this.label,
    this.color,
    this.textColor, {
    this.hasBorder = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 48,
      decoration: BoxDecoration(
        color: color,
        borderRadius: HeyLaneRadius.borderS,
        border: hasBorder ? Border.all(color: HeyLaneColors.hairline) : null,
      ),
      padding: const EdgeInsets.all(4),
      alignment: Alignment.center,
      child: Text(
        label,
        style: HeyLaneType.caption(color: textColor).copyWith(fontSize: 10),
        textAlign: TextAlign.center,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
    );
  }
}
