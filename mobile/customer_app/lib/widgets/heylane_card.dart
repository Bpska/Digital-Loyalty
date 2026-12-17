import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// 1. ContentCard: white, radius 20-24, hairline border, padding 16-20
class HeyLaneContentCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final VoidCallback? onTap;

  const HeyLaneContentCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(18.0),
    this.radius = 22.0,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final card = Container(
      padding: padding,
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: context.heyLane.border, width: 1.0),
      ),
      child: child,
    );

    if (onTap != null) {
      return GestureDetector(
        onTap: onTap,
        child: card,
      );
    }
    return card;
  }
}

/// 2. BrandPanel: night (#0B3328), radius 24-26, padding 20-22, text in onDark colours
class HeyLaneBrandPanel extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  const HeyLaneBrandPanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(22.0),
    this.radius = 24.0,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: HeyLaneColors.night,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: HeyLaneColors.hairlineOnDark, width: 1.0),
      ),
      child: child,
    );
  }
}

/// 3. QuoteCard: alternating night/white, Bricolage 20/27 quote, gold closing quote mark "❞", place strip at bottom
class HeyLaneQuoteCard extends StatelessWidget {
  final String quote;
  final String author;
  final String placeName;
  final bool isNight;

  const HeyLaneQuoteCard({
    super.key,
    required this.quote,
    required this.author,
    required this.placeName,
    this.isNight = false,
  });

  @override
  Widget build(BuildContext context) {
    final bg = isNight ? HeyLaneColors.night : context.heyLane.surface;
    final fg = isNight ? HeyLaneColors.textOnDark : context.heyLane.text;
    final subColor = isNight ? HeyLaneColors.textSoftOnDark : context.heyLane.muted;

    return Container(
      padding: const EdgeInsets.all(20.0),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: HeyLaneRadius.borderXl,
        border: Border.all(
          color: isNight ? HeyLaneColors.hairlineOnDark : context.heyLane.border,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          RichText(
            text: TextSpan(
              style: HeyLaneType.title3(color: fg).copyWith(height: 27 / 20),
              children: [
                TextSpan(text: '“$quote '),
                const TextSpan(
                  text: '❞',
                  style: TextStyle(
                    color: HeyLaneColors.gold,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '— $author',
                style: HeyLaneType.caption(color: subColor),
              ),
              Row(
                children: [
                  HeyLaneIcon(
                    HeyLaneIconName.uiPlace,
                    size: 14,
                    color: isNight ? HeyLaneColors.gold : context.heyLane.accent,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    placeName,
                    style: HeyLaneType.caption(color: fg).copyWith(fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 4. PhotoCard (map carousel): 304×118, padding 12, photo 94 square radius 16, category badge, name, meta, social row, points bar
class HeyLanePhotoCard extends StatelessWidget {
  final String name;
  final String category;
  final String meta;
  final String pointsStatus;
  final double pointsProgress; // 0.0 to 1.0
  final Widget? photoWidget;
  final VoidCallback? onTap;

  const HeyLanePhotoCard({
    super.key,
    required this.name,
    required this.category,
    required this.meta,
    required this.pointsStatus,
    this.pointsProgress = 0.6,
    this.photoWidget,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 304,
        height: 118,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: context.heyLane.surface,
          borderRadius: HeyLaneRadius.borderL,
          border: Border.all(color: context.heyLane.border),
          boxShadow: HeyLaneElevation.raised,
        ),
        child: Row(
          children: [
            // 94 square photo radius 16
            Container(
              width: 94,
              height: 94,
              decoration: BoxDecoration(
                color: context.heyLane.segment,
                borderRadius: HeyLaneRadius.borderM,
              ),
              child: ClipRRect(
                borderRadius: HeyLaneRadius.borderM,
                child: photoWidget ??
                    Center(
                      child: HeyLaneIcon(HeyLaneIconName.catCafe, size: 32, color: context.heyLane.muted),
                    ),
              ),
            ),
            const SizedBox(width: 12),
            // Information column
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: context.heyLane.selection,
                          borderRadius: HeyLaneRadius.borderXs,
                        ),
                        child: Text(
                          category,
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: context.heyLane.accent,
                          ),
                        ),
                      ),
                      const Spacer(),
                      HeyLaneIcon(HeyLaneIconName.uiBookmark, size: 16, color: context.heyLane.subtle),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    name,
                    style: HeyLaneType.label(color: context.heyLane.text),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    meta,
                    style: HeyLaneType.caption(color: context.heyLane.subtle),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const Spacer(),
                  // Points bar
                  ClipRRect(
                    borderRadius: HeyLaneRadius.borderFull,
                    child: LinearProgressIndicator(
                      value: pointsProgress,
                      backgroundColor: context.heyLane.track,
                      valueColor: const AlwaysStoppedAnimation<Color>(HeyLaneColors.emerald),
                      minHeight: 4,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    pointsStatus,
                    style: TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 10,
                      fontWeight: FontWeight.w500,
                      color: context.heyLane.muted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 5. FeaturedVibe: 430 tall, full photo, gradient to night, glass place bar at bottom
class HeyLaneFeaturedVibeCard extends StatelessWidget {
  final String title;
  final String author;
  final String placeName;
  final Widget? backgroundWidget;
  final VoidCallback? onTap;

  const HeyLaneFeaturedVibeCard({
    super.key,
    required this.title,
    required this.author,
    required this.placeName,
    this.backgroundWidget,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 430,
        decoration: BoxDecoration(
          borderRadius: HeyLaneRadius.borderXxl,
          boxShadow: HeyLaneElevation.raised,
        ),
        child: ClipRRect(
          borderRadius: HeyLaneRadius.borderXxl,
          child: Stack(
            fit: StackFit.expand,
            children: [
              backgroundWidget ??
                  Container(
                    color: HeyLaneColors.nightSurface,
                    alignment: Alignment.center,
                    child: HeyLaneIcon(HeyLaneIconName.catCafe, size: 64, color: context.heyLane.selection),
                  ),
              // Gradient to night
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.transparent,
                      Color(0xCC071E18),
                      HeyLaneColors.nightDeep,
                    ],
                    stops: [0.3, 0.7, 1.0],
                  ),
                ),
              ),
              Positioned(
                left: 20,
                right: 20,
                bottom: 84,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.gold,
                        borderRadius: HeyLaneRadius.borderXs,
                      ),
                      child: Text(
                        context.tr('FEATURED VIBE'),
                        style: HeyLaneType.overline(color: HeyLaneColors.night),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      title,
                      style: HeyLaneType.displayL(color: HeyLaneColors.textOnDark),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      context.tr("By {0}", {'0': author}),
                      style: HeyLaneType.caption(color: HeyLaneColors.textSoftOnDark),
                    ),
                  ],
                ),
              ),
              // Glass place bar at bottom
              Positioned(
                left: 16,
                right: 16,
                bottom: 16,
                height: 52,
                child: GlassContainer(
                  spec: HeyLaneGlass.dark,
                  borderRadius: HeyLaneRadius.borderFull,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 18, color: HeyLaneColors.gold),
                      const SizedBox(width: 8),
                      Text(
                        placeName,
                        style: HeyLaneType.label(color: HeyLaneColors.textOnDark),
                      ),
                      const Spacer(),
                      const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.textSoftOnDark),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 6. OfferTicket: gold fill, 104 tall, perforation (24pt paper-coloured circles at top/bottom of dashed divider)
class HeyLaneOfferTicket extends StatelessWidget {
  final String title;
  final String subtitle;
  final String code;
  final VoidCallback? onTap;

  const HeyLaneOfferTicket({
    super.key,
    required this.title,
    required this.subtitle,
    required this.code,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 104,
        decoration: BoxDecoration(
          color: HeyLaneColors.goldTint,
          borderRadius: HeyLaneRadius.borderL,
          border: Border.all(color: HeyLaneColors.gold, width: 1.0),
        ),
        child: ClipRRect(
          borderRadius: HeyLaneRadius.borderL,
          child: Stack(
            children: [
              Row(
                children: [
                  Expanded(
                    flex: 7,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            title,
                            style: HeyLaneType.title3(color: HeyLaneColors.goldInk),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            subtitle,
                            style: HeyLaneType.bodyS(color: HeyLaneColors.goldInk.withValues(alpha: 0.8)),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ),
                  // Dashed divider & perforation column
                  Expanded(
                    flex: 3,
                    child: Container(
                      decoration: const BoxDecoration(
                        border: Border(
                          left: BorderSide(
                            color: HeyLaneColors.gold,
                            width: 1.5,
                            style: BorderStyle.solid,
                          ),
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            code,
                            style: const TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1.2,
                              color: HeyLaneColors.goldInk,
                            ),
                          ),
                          const SizedBox(height: 4),
                           Text(
                            context.tr('CLAIM'),
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: HeyLaneColors.goldInk,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              // Perforation top circle (24pt paper-coloured)
              Positioned(
                top: -12,
                right: 78,
                child: Container(
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    color: context.heyLane.background,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
              // Perforation bottom circle (24pt paper-coloured)
              Positioned(
                bottom: -12,
                right: 78,
                child: Container(
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    color: context.heyLane.background,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 7. QuickFactsStrip: white raised card, 76 tall, 3 columns split by hairlines, overlaps hero photo by 36px
class HeyLaneQuickFactsStrip extends StatelessWidget {
  final String col1Title;
  final String col1Subtitle;
  final String col2Title;
  final String col2Subtitle;
  final String col3Title;
  final String col3Subtitle;

  const HeyLaneQuickFactsStrip({
    super.key,
    required this.col1Title,
    required this.col1Subtitle,
    required this.col2Title,
    required this.col2Subtitle,
    required this.col3Title,
    required this.col3Subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 76,
      decoration: HeyLaneElevation.raisedDecoration(context, borderRadius: HeyLaneRadius.borderL),
      child: Row(
        children: [
          Expanded(child: _FactColumn(title: col1Title, subtitle: col1Subtitle)),
          Container(width: 1, height: 44, color: context.heyLane.border),
          Expanded(child: _FactColumn(title: col2Title, subtitle: col2Subtitle)),
          Container(width: 1, height: 44, color: context.heyLane.border),
          Expanded(child: _FactColumn(title: col3Title, subtitle: col3Subtitle)),
        ],
      ),
    );
  }
}

class _FactColumn extends StatelessWidget {
  final String title;
  final String subtitle;

  const _FactColumn({
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(
          title,
          style: HeyLaneType.title3(color: context.heyLane.text),
        ),
        const SizedBox(height: 2),
        Text(
          subtitle,
          style: HeyLaneType.caption(color: context.heyLane.subtle),
        ),
      ],
    );
  }
}
