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

  const HeyLaneImageGallery({
    super.key,
    required this.images,
    this.height = 280,
    this.emptyIcon = Icons.image_outlined,
    this.fallbackIcon = HeyLaneIconName.catCafe,
  });

  @override
  State<HeyLaneImageGallery> createState() => _HeyLaneImageGalleryState();
}

class _HeyLaneImageGalleryState extends State<HeyLaneImageGallery> {
  final PageController _controller = PageController();
  int _index = 0;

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
            itemBuilder: (_, i) => HeyLaneNetworkImage(
              url: widget.images[i],
              width: double.infinity,
              height: widget.height,
              fit: BoxFit.cover,
              fallbackIcon: widget.fallbackIcon,
            ),
          ),
          if (widget.images.length > 1)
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
