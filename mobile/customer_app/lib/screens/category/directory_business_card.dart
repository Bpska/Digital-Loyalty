import 'dart:async';

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

const _green = Color(0xFF006B57);
const _ink = Color(0xFF062F2B);

BoxDecoration _cardDecoration(BuildContext context, double radius) =>
    BoxDecoration(
      color: context.heyLane.surface,
      borderRadius: BorderRadius.circular(radius),
      boxShadow: const [
        BoxShadow(
          color: Color(0x100F3027),
          blurRadius: 16,
          offset: Offset(0, 6),
        ),
      ],
    );

class DirectoryBusinessCard extends StatelessWidget {
  const DirectoryBusinessCard({
    super.key,
    required this.branch,
    required this.categoryIcon,
    required this.onTap,
  });
  final NearbyBranch branch;
  final HeyLaneIconName categoryIcon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final photos = {
      for (final url in [branch.coverUrl, ...branch.coverPhotos])
        if (url != null && url.trim().isNotEmpty) url.trim(),
    }.toList(growable: false);
    final location = branch.address.trim().isNotEmpty
        ? branch.address
        : branch.branchName;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DecoratedBox(
        decoration: _cardDecoration(context, 24),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: LayoutBuilder(
                builder: (context, bounds) => Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: SizedBox(
                        width: (bounds.maxWidth * .34).clamp(62.0, 124.0),
                        height: 116,
                        child: photos.length > 1
                            ? _BusinessPhotoCarousel(
                                key: ValueKey(photos.join('\n')),
                                photos: photos,
                                categoryIcon: categoryIcon,
                              )
                            : HeyLaneNetworkImage(
                                url: photos.firstOrNull ?? branch.logoUrl,
                                category: ImageCategory.merchantCard,
                                fallbackIcon: categoryIcon,
                              ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            branch.businessName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: context.heyLane.adaptive(
                                _ink,
                                HeyLaneAppearance.darkText,
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Icon(
                                Icons.location_on_outlined,
                                size: 16,
                                color: context.heyLane.adaptive(
                                  _ink,
                                  HeyLaneAppearance.darkText,
                                ),
                              ),
                              const SizedBox(width: 3),
                              Expanded(
                                child: Text(
                                  location.trim().isEmpty
                                      ? context.tr('Address not provided')
                                      : location,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: context.heyLane.adaptive(
                                      const Color(0xFF59605D),
                                      HeyLaneAppearance.darkMuted,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (branch.openingHours?.isNotEmpty ?? false) ...[
                            const SizedBox(height: 6),
                            Text(
                              branch.openingHours!,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                color: context.heyLane.adaptive(
                                  _green,
                                  HeyLaneAppearance.darkAccent,
                                ),
                              ),
                            ),
                          ],
                          if (branch.distanceKm != null) ...[
                            const SizedBox(height: 7),
                            Text(
                              context.tr('{0} km away', {
                                '0': branch.distanceKm!.toStringAsFixed(1),
                              }),
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: context.heyLane.adaptive(
                                  _ink,
                                  HeyLaneAppearance.darkText,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    Icon(
                      Icons.chevron_right,
                      color: context.heyLane.adaptive(
                        _ink,
                        HeyLaneAppearance.darkText,
                      ),
                      size: 22,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BusinessPhotoCarousel extends StatefulWidget {
  const _BusinessPhotoCarousel({
    super.key,
    required this.photos,
    required this.categoryIcon,
  });

  final List<String> photos;
  final HeyLaneIconName categoryIcon;

  @override
  State<_BusinessPhotoCarousel> createState() => _BusinessPhotoCarouselState();
}

class _BusinessPhotoCarouselState extends State<_BusinessPhotoCarousel>
    with WidgetsBindingObserver {
  late int _page = widget.photos.length * 1000;
  late final _controller = PageController(initialPage: _page, keepPage: false);
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _scheduleNextPhoto();
  }

  void _scheduleNextPhoto() {
    _timer?.cancel();
    final lifecycle = WidgetsBinding.instance.lifecycleState;
    if ((lifecycle != null && lifecycle != AppLifecycleState.resumed) ||
        MediaQuery.disableAnimationsOf(context) ||
        !TickerMode.valuesOf(context).enabled ||
        ModalRoute.isCurrentOf(context) == false) {
      return;
    }
    _timer = Timer(const Duration(seconds: 3), () {
      if (!_controller.hasClients ||
          _controller.position.isScrollingNotifier.value) {
        _scheduleNextPhoto();
        return;
      }
      _controller.animateToPage(
        _page + 1,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _scheduleNextPhoto();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final count = widget.photos.length;
    return Stack(
      fit: StackFit.expand,
      children: [
        NotificationListener<ScrollEndNotification>(
          onNotification: (notification) {
            if (notification.depth == 0) _scheduleNextPhoto();
            return false;
          },
          child: PageView.builder(
            controller: _controller,
            onPageChanged: (page) => setState(() => _page = page),
            itemBuilder: (context, index) => HeyLaneNetworkImage(
              url: widget.photos[index % count],
              category: ImageCategory.merchantCard,
              fallbackIcon: widget.categoryIcon,
            ),
          ),
        ),
        Positioned(
          right: 6,
          bottom: 6,
          child: IgnorePointer(
            child: Semantics(
              label: context.tr('Photo {0} of {1}', {
                '0': (_page % count) + 1,
                '1': count,
              }),
              excludeSemantics: true,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: Colors.black54,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 5,
                    vertical: 2,
                  ),
                  child: Text(
                    '${(_page % count) + 1}/$count',
                    style: const TextStyle(color: Colors.white, fontSize: 10),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
