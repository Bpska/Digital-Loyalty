import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'dart:async';
import 'dart:ui' show ImageFilter;

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';
import 'package:scanloyal_customer/screens/category/forward_banner_slide.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

const _green = Color(0xFF006B57);
const _ink = Color(0xFF062F2B);
const categoryHeaderPaper = Color(0xFFFBF6F1);

class CategoryBannerImage {
  const CategoryBannerImage(
    this.url,
    this.alt, {
    this.headline,
    this.subtitle,
    this.ctaLabel,
    this.ctaDestination,
  });

  final String url;
  final String alt;
  final String? headline;
  final String? subtitle;
  final String? ctaLabel;
  final String? ctaDestination;
}

final categoryBannersProvider = FutureProvider.autoDispose
    .family<List<CategoryBannerImage>, String>((ref, String category) async {
      final api = ref.watch(diningApiProvider);
      final response = await api.dio.get<Map<String, dynamic>>(
        '/app/category-banners/$category',
      );
      final slides = response.data?['slides'];
      if (slides is! List) return const [];

      final images = <CategoryBannerImage>[];
      for (final slide in slides.whereType<Map<String, dynamic>>()) {
        final rawUrl = slide['imageUrl'];
        if (rawUrl is! String || rawUrl.trim().isEmpty) continue;
        final path = Uri.tryParse(rawUrl.trim());
        if (path == null) continue;
        final url = response.realUri.resolveUri(path);
        if ((url.scheme != 'https' && url.scheme != 'http') ||
            url.host.isEmpty) {
          continue;
        }
        images.add(
          CategoryBannerImage(
            url.toString(),
            slide['alt']?.toString() ?? '',
            headline: slide['headline']?.toString(),
            subtitle: slide['subtitle']?.toString(),
            ctaLabel: slide['ctaLabel']?.toString(),
            ctaDestination: slide['ctaDestination']?.toString(),
          ),
        );
      }
      return images;
    });

class CategoryDirectoryHeader extends ConsumerWidget {
  const CategoryDirectoryHeader({
    super.key,
    required this.category,
    this.title,
    this.subtitle,
    this.count,
    this.searchHint,
    this.onSearchChanged,
    this.nearestFirst = true,
    this.onSortPressed,
    this.onMapPressed,
    this.filterBar,
    this.filterAction,
  });

  final String category;
  final String? title;
  final String? subtitle;
  final int? count;
  final String? searchHint;
  final ValueChanged<String>? onSearchChanged;
  final bool nearestFirst;
  final VoidCallback? onSortPressed;
  final VoidCallback? onMapPressed;
  final Widget? filterBar;
  final Widget? filterAction;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final location = ref.watch(
      userLocationProvider.select((state) => state.location),
    );
    final images = ref.watch(categoryBannersProvider(category)).value ?? [];

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              _GlassPill(
                child: IconButton(
                  onPressed: () => Navigator.of(context).maybePop(),
                  tooltip: context.tr('Back'),
                  icon: Icon(Icons.arrow_back, color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText)),
                  constraints: const BoxConstraints.tightFor(
                    width: 44,
                    height: 44,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              if (title != null && title!.isNotEmpty) ...[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        title!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                          height: 1.1,
                          color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty)
                        Text(
                          subtitle!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            color: context.heyLane.adaptive(const Color(0xFF4F5A56), HeyLaneAppearance.darkMuted),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 162),
                    child: _GlassPill(
                      child: InkWell(
                        onTap: () => showCafeLocationSheet(context),
                        borderRadius: BorderRadius.circular(28),
                        child: SizedBox(
                          height: 44,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.location_on_outlined,
                                  size: 16,
                                  color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                                ),
                                const SizedBox(width: 4),
                                Flexible(
                                  child: Text(
                                    location?.label ?? context.tr('Location'),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                                    ),
                                  ),
                                ),
                                Icon(
                                  Icons.keyboard_arrow_down_rounded,
                                  size: 18,
                                  color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ] else ...[
                Expanded(
                  child: _GlassPill(
                    child: InkWell(
                      onTap: () => showCafeLocationSheet(context),
                      borderRadius: BorderRadius.circular(28),
                      child: SizedBox(
                        height: 48,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Row(
                            children: [
                              Icon(
                                Icons.location_on_outlined,
                                size: 19,
                                color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                              ),
                              const SizedBox(width: 7),
                              Expanded(
                                child: Text(
                                  location?.label ??
                                      context.tr('Choose your location'),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 4),
                              Icon(
                                Icons.keyboard_arrow_down_rounded,
                                size: 20,
                                color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
              const SizedBox(width: 8),
              if (onMapPressed != null)
                _GlassPill(
                  child: IconButton(
                    onPressed: onMapPressed,
                    tooltip: context.tr('Map View'),
                    icon: Icon(
                      Icons.map_outlined,
                      size: 21,
                      color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText),
                    ),
                    constraints: const BoxConstraints.tightFor(
                      width: 44,
                      height: 44,
                    ),
                  ),
                )
              else
                _GlassPill(
                  child: IconButton(
                    onPressed: () =>
                        AppShellController.pushNamed(context, '/profile'),
                    tooltip: context.tr('Profile'),
                    icon: CurrentUserAvatar(size: 30, fallbackName: context.tr('User')),
                    constraints: const BoxConstraints.tightFor(
                      width: 48,
                      height: 48,
                    ),
                  ),
                ),
            ],
          ),
          if (onSearchChanged != null) ...[
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: Container(
                    height: 50,
                    decoration: BoxDecoration(
                      color: context.heyLane.surface,
                      border: Border.all(color: context.heyLane.adaptive(const Color(0xFFE2E7E4), HeyLaneAppearance.darkOutline)),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x100F3027),
                          blurRadius: 16,
                          offset: Offset(0, 6),
                        ),
                      ],
                    ),
                    alignment: Alignment.center,
                    child: TextField(
                      onChanged: onSearchChanged,
                      decoration: InputDecoration(
                        hintText: searchHint,
                        prefixIcon: Icon(Icons.search, color: context.heyLane.adaptive(_ink, HeyLaneAppearance.darkText)),
                        border: InputBorder.none,
                        contentPadding: const EdgeInsets.symmetric(
                          vertical: 14,
                          horizontal: 14,
                        ),
                      ),
                    ),
                  ),
                ),
                if (filterAction != null) ...[
                  const SizedBox(width: 8),
                  filterAction!,
                ] else if (onSortPressed != null) ...[
                  const SizedBox(width: 8),
                  IconButton.filledTonal(
                    style: IconButton.styleFrom(
                      backgroundColor: context.heyLane.adaptive(const Color(0xFFE0EFE1), const Color(0xFF243B31)),
                      foregroundColor: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                      padding: const EdgeInsets.all(14),
                    ),
                    tooltip: nearestFirst
                        ? context.tr('Sort by name')
                        : context.tr('Sort nearest first'),
                    onPressed: onSortPressed,
                    icon: Icon(nearestFirst ? Icons.tune : Icons.sort_by_alpha),
                  ),
                ],
              ],
            ),
          ],
          if (filterBar != null) ...[
            const SizedBox(height: 12),
            filterBar!,
          ],
          if (images.isNotEmpty) ...[
            const SizedBox(height: 20),
            CategoryBannerCarousel(images: images),
          ],
        ],
      ),
    );
  }
}

class CategoryBannerCarousel extends StatefulWidget {
  const CategoryBannerCarousel({
    super.key,
    required this.images,
    this.aspectRatio = 2.05,
    this.slideBuilder,
    this.pauseOutsideViewport = false,
  });

  final List<CategoryBannerImage> images;
  final double aspectRatio;
  final Widget Function(BuildContext, CategoryBannerImage)? slideBuilder;
  final bool pauseOutsideViewport;

  @override
  State<CategoryBannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends State<CategoryBannerCarousel>
    with WidgetsBindingObserver {
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _startTimer();
  }

  @override
  void didUpdateWidget(covariant CategoryBannerCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.images.length == widget.images.length) return;
    _page = 0;
    _startTimer();
  }

  void _startTimer() {
    _timer?.cancel();
    if (widget.images.length < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 3), (_) {
      if (TickerMode.valuesOf(context).enabled &&
          ModalRoute.of(context)?.isCurrent != false &&
          (!widget.pauseOutsideViewport || _canAnimateHomeSlide())) {
        _select(_page + 1);
      }
    });
  }

  bool _canAnimateHomeSlide() {
    if (MediaQuery.disableAnimationsOf(context) ||
        Scrollable.maybeOf(context, axis: Axis.vertical)
                ?.position
                .isScrollingNotifier
                .value ==
            true) {
      return false;
    }
    final box = context.findRenderObject();
    if (box is! RenderBox || !box.attached || !box.hasSize) return false;
    final top = box.localToGlobal(Offset.zero).dy;
    return top < MediaQuery.sizeOf(context).height && top + box.size.height > 0;
  }

  void _select(int index) {
    setState(() => _page = index % widget.images.length);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _startTimer();
    } else {
      _timer?.cancel();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.images.isEmpty) return const SizedBox.shrink();
    final image = widget.images[_page];
    final customSlide = widget.slideBuilder?.call(context, image);
    final placeholder = ColoredBox(color: context.heyLane.adaptive(const Color(0xFFF0E9DF), HeyLaneAppearance.darkRaised));
    return Column(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(20),
          child: AspectRatio(
            aspectRatio: widget.aspectRatio,
            child: GestureDetector(
              onHorizontalDragEnd: widget.images.length < 2
                  ? null
                  : (details) {
                      final velocity = details.primaryVelocity ?? 0;
                      if (velocity != 0) {
                        _select(_page + (velocity < 0 ? 1 : -1));
                      }
                      _startTimer();
                    },
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (customSlide != null)
                    ForwardBannerSlide(
                      child: SizedBox.expand(
                        key: ValueKey(_page),
                        child: customSlide,
                      ),
                    )
                  else ...[
                    ForwardBannerSlide(
                      child: SizedBox.expand(
                        key: ValueKey(image.url),
                        child: HeyLaneNetworkImage(
                          url: image.url,
                          fit: BoxFit.cover,
                          fallback: placeholder,
                        ),
                      ),
                    ),
                    if ((image.headline != null && image.headline!.isNotEmpty) ||
                        (image.ctaLabel != null && image.ctaLabel!.isNotEmpty))
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: 0,
                        child: Container(
                          padding: EdgeInsets.fromLTRB(
                            14,
                            24,
                            14,
                            widget.images.length > 1 ? 28 : 12,
                          ),
                          decoration: const BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                              colors: [Colors.transparent, Colors.black87],
                            ),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              if (image.headline != null && image.headline!.isNotEmpty)
                                Expanded(
                                  child: Text(
                                    image.headline!,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 14,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              if (image.ctaLabel != null && image.ctaLabel!.isNotEmpty) ...[
                                const SizedBox(width: 10),
                                FilledButton(
                                  style: FilledButton.styleFrom(
                                    backgroundColor: Colors.white,
                                    foregroundColor: _ink,
                                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                    minimumSize: Size.zero,
                                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  ),
                                  onPressed: () {
                                    final dest = image.ctaDestination?.trim();
                                    if (dest == null || dest.isEmpty) return;
                                    if (dest.startsWith('https://')) {
                                      launchUrl(Uri.parse(dest), mode: LaunchMode.externalApplication);
                                    } else if (dest.startsWith('/')) {
                                      Navigator.of(context).pushNamed(dest);
                                    }
                                  },
                                  child: Text(
                                    image.ctaLabel!,
                                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                  ],
                  if (widget.images.length > 1)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 9,
                      child: Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.34),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: List.generate(widget.images.length, (index) {
                              final selected = _page == index;
                              return Semantics(
                                button: true,
                                selected: selected,
                                label: widget.images[index].alt,
                                child: GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  onTap: () {
                                    _select(index);
                                    _startTimer();
                                  },
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 260),
                                    curve: Curves.easeOutCubic,
                                    margin: const EdgeInsets.symmetric(horizontal: 3),
                                    width: selected ? 16 : 6,
                                    height: 6,
                                    decoration: BoxDecoration(
                                      color: selected
                                          ? Colors.white
                                          : Colors.white.withValues(alpha: 0.45),
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                  ),
                                ),
                              );
                            }),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _GlassPill extends StatelessWidget {
  const _GlassPill({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(28);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: const [
          BoxShadow(
            color: Color(0x12062F2B),
            blurRadius: 16,
            offset: Offset(0, 5),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: radius,
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: context.heyLane.glassPillColors,
              ),
              border: Border.all(color: context.heyLane.glassPillBorder, width: 1.2),
            ),
            child: Material(color: Colors.transparent, child: child),
          ),
        ),
      ),
    );
  }
}
