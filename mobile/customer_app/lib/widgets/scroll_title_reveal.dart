import 'dart:ui' as ui;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/rendering.dart';

/// Shared geometry for the white hero title and the cutout in the moving sheet.
class ScrollTitleReveal extends ChangeNotifier {
  ScrollTitleReveal({required this.text, required this.style});
  final String text;
  final TextStyle style;
  final frameKey = GlobalKey();
  final titleKey = GlobalKey();
  double heroHeight = 500;
  double _offset = 0;
  double get sheetTop => heroHeight - 24 - _offset;

  void updateScroll(double offset) {
    if (_offset == offset) return;
    _offset = offset;
    notifyListeners();
  }

  double? get globalSheetTop {
    final frame = frameKey.currentContext?.findRenderObject();
    return frame is RenderBox
        ? frame.localToGlobal(Offset(0, sheetTop)).dy
        : null;
  }
}

/// Clips away only the portion of the white title covered by the sheet.
class RevealingHeroTitle extends SingleChildRenderObjectWidget {
  const RevealingHeroTitle({
    required this.reveal,
    required super.child,
    super.key,
  });
  final ScrollTitleReveal reveal;

  @override
  RenderObject createRenderObject(BuildContext context) => _TitleRender(reveal);
}

class _TitleRender extends RenderProxyBox {
  _TitleRender(this.reveal);
  final ScrollTitleReveal reveal;
  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    reveal.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    reveal.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final top = reveal.globalSheetTop;
    final visibleHeight = top == null
        ? size.height
        : (top - localToGlobal(Offset.zero).dy).clamp(0.0, size.height);
    context.pushClipRect(
      needsCompositing,
      offset,
      Rect.fromLTWH(0, 0, size.width, visibleHeight),
      super.paint,
    );
  }
}

/// Clears the actual glyph shapes from the sheet and its content, exposing
/// the live photo below rather than drawing an imitation photo-colored title.
class TitleCutoutSheet extends SingleChildRenderObjectWidget {
  const TitleCutoutSheet({
    required this.reveal,
    required super.child,
    super.key,
  });
  final ScrollTitleReveal reveal;
  @override
  RenderObject createRenderObject(BuildContext context) => RenderTitleCutout(
    reveal,
    Directionality.of(context),
    MediaQuery.textScalerOf(context),
  );
  @override
  void updateRenderObject(
    BuildContext context,
    covariant RenderTitleCutout renderObject,
  ) {
    renderObject.direction = Directionality.of(context);
    renderObject.scaler = MediaQuery.textScalerOf(context);
    renderObject.markNeedsPaint();
  }
}

class RenderTitleCutout extends RenderProxyBox {
  RenderTitleCutout(this.reveal, this.direction, this.scaler);
  final ScrollTitleReveal reveal;
  TextDirection direction;
  TextScaler scaler;
  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    reveal.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    reveal.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final title = reveal.titleKey.currentContext?.findRenderObject();
    if (title is! RenderBox || !title.hasSize) {
      super.paint(context, offset);
      return;
    }
    final origin = globalToLocal(title.localToGlobal(Offset.zero));
    if (!(Offset.zero & size).overlaps(origin & title.size)) {
      super.paint(context, offset);
      return;
    }
    final text = TextPainter(
      text: TextSpan(
        text: reveal.text,
        style: reveal.style.copyWith(
          color: null,
          foreground: Paint()..blendMode = BlendMode.dstOut,
        ),
      ),
      textDirection: direction,
      textScaler: scaler,
    )..layout(maxWidth: title.size.width);
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    final maskSize = Size(
      size.width.ceilToDouble(),
      title.size.height.ceilToDouble() + 2,
    );
    canvas.drawRect(Offset.zero & maskSize, Paint()..color = Colors.white);
    text.paint(canvas, Offset(origin.dx, 1));
    final picture = recorder.endRecording();
    final image = picture.toImageSync(
      maskSize.width.toInt(),
      maskSize.height.toInt(),
    );
    final shader = ui.ImageShader(
      image,
      TileMode.clamp,
      TileMode.clamp,
      Matrix4.translationValues(0, origin.dy - 1, 0).storage,
    );
    context.pushLayer(
      ShaderMaskLayer(
        shader: shader,
        maskRect: offset & size,
        blendMode: BlendMode.dstIn,
      ),
      super.paint,
      offset,
    );
    image.dispose();
    picture.dispose();
    text.dispose();
  }
}
