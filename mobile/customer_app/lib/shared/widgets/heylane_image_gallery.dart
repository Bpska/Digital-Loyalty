import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Reusable swipeable image gallery with dot indicators and fallback state.
class HeyLaneImageGallery extends StatefulWidget {
  final List<String> images;
  final double height;
  final IconData emptyIcon;
  final HeyLaneIconName fallbackIcon;
  final bool showPhotoCount;
  final ValueChanged<int>? onOpenPhoto;
  final int initialIndex;
  final BoxFit fit;

  const HeyLaneImageGallery({
    super.key,
    required this.images,
    this.height = 280,
    this.emptyIcon = Icons.image_outlined,
    this.fallbackIcon = HeyLaneIconName.catCafe,
    this.showPhotoCount = false,
    this.onOpenPhoto,
    this.initialIndex = 0,
    this.fit = BoxFit.cover,
  });

  @override
  State<HeyLaneImageGallery> createState() => _HeyLaneImageGalleryState();
}

class _HeyLaneImageGalleryState extends State<HeyLaneImageGallery> {
  late int _index = widget.images.isEmpty ? 0 : widget.initialIndex.clamp(0, widget.images.length - 1).toInt();
  late final PageController _controller = PageController(initialPage: _index);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.images.isEmpty) {
      return Container(
        height: widget.height * 0.72,
        color: context.heyLane.surfaceMuted,
        alignment: Alignment.center,
        child: Icon(widget.emptyIcon, size: 54, color: context.heyLane.muted),
      );
    }

    return SizedBox(
      height: widget.height,
      child: Stack(
        children: [
          PageView.builder(
            controller: _controller,
            itemCount: widget.images.length,
            onPageChanged: (i) => setState(() => _index = i),
            itemBuilder: (_, i) => GestureDetector(
              onTap: widget.onOpenPhoto == null ? null : () => widget.onOpenPhoto!(i),
              child: HeyLaneNetworkImage(
                url: widget.images[i],
                width: double.infinity,
                height: widget.height,
                fit: widget.fit,
                fallbackIcon: widget.fallbackIcon,
              ),
            ),
          ),
          if (widget.showPhotoCount)
            PositionedDirectional(
              bottom: 10,
              end: 10,
              child: GestureDetector(
                onTap: widget.onOpenPhoto == null ? null : () => widget.onOpenPhoto!(_index),
                child: DecoratedBox(
                  decoration: BoxDecoration(color: const Color(0xB8000000), borderRadius: BorderRadius.circular(10)),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.photo_library_outlined, color: Colors.white, size: 16),
                        const SizedBox(width: 5),
                        Text('${_index + 1} / ${widget.images.length}', style: const TextStyle(color: Colors.white, fontSize: 12)),
                      ],
                    ),
                  ),
                ),
              ),
            )
          else if (widget.images.length > 1)
            Positioned(
              bottom: 14,
              left: 0,
              right: 0,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(
                  widget.images.length,
                  (i) => Container(
                    width: _index == i ? 18 : 7,
                    height: 7,
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    decoration: BoxDecoration(
                      color: _index == i
                          ? Colors.white
                          : Colors.white.withValues(alpha: 0.5),
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
