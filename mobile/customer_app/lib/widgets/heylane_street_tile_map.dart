import 'dart:math' as math;
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

class StreetTilePin {
  const StreetTilePin({
    required this.id,
    required this.position,
    this.color = const Color(0xFF168A4A),
    this.selected = false,
    this.label,
    this.onTap,
  });

  final String id;
  final LatLng position;
  final Color color;
  final bool selected;
  final String? label;
  final VoidCallback? onTap;
}

/// Interactive street-tile map (Carto Voyager / Dark Matter) used cleanly whenever
/// native Google Maps tiles aren't configured in local builds or test environments.
class HeyLaneStreetTileMap extends StatefulWidget {
  const HeyLaneStreetTileMap({
    super.key,
    required this.center,
    this.zoom = 15.0,
    this.pins = const [],
    this.userLocation,
    this.isDark = false,
    this.interactive = false,
    this.showZoomControls = false,
    this.onMapTap,
    this.pinOffsetBottom = 16.0,
  });

  final LatLng? center;
  final double zoom;
  final List<StreetTilePin> pins;
  final LatLng? userLocation;
  final bool isDark;
  final bool interactive;
  final bool showZoomControls;
  final VoidCallback? onMapTap;
  final double pinOffsetBottom;

  @override
  State<HeyLaneStreetTileMap> createState() => _HeyLaneStreetTileMapState();
}

class _HeyLaneStreetTileMapState extends State<HeyLaneStreetTileMap> {
  static const double _tileSize = 256.0;
  late LatLng? _center;
  late double _zoom;

  @override
  void initState() {
    super.initState();
    _center = widget.center;
    _zoom = widget.zoom;
  }

  @override
  void didUpdateWidget(covariant HeyLaneStreetTileMap oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.center != widget.center && widget.center != null) {
      _center = widget.center;
    }
    if (oldWidget.zoom != widget.zoom && !widget.interactive) {
      _zoom = widget.zoom;
    }
  }

  static double _lngToX(double lng, double n) => (lng + 180.0) / 360.0 * n;

  static double _latToY(double lat, double n) {
    final clamped = lat.clamp(-85.0511, 85.0511);
    final latRad = clamped * math.pi / 180.0;
    return (1.0 - math.log(math.tan(latRad) + 1.0 / math.cos(latRad)) / math.pi) / 2.0 * n;
  }

  static double _xToLng(double x, double n) => x / n * 360.0 - 180.0;

  static double _yToLat(double y, double n) {
    final mercN = math.pi - 2.0 * math.pi * y / n;
    return (180.0 / math.pi * math.atan(0.5 * (math.exp(mercN) - math.exp(-mercN))))
        .clamp(-85.0511, 85.0511);
  }

  void _panBy(Offset delta) {
    final c = _center;
    if (c == null) return;
    final tileZoom = _zoom.round().clamp(3, 18);
    final n = math.pow(2, tileZoom).toDouble();
    final x = _lngToX(c.longitude, n) - delta.dx / _tileSize;
    final y = (_latToY(c.latitude, n) - delta.dy / _tileSize).clamp(0.0, n - 0.001);
    setState(() {
      _center = LatLng(_yToLat(y, n), _xToLng(x, n));
    });
  }

  void _stepZoom(double delta) {
    setState(() {
      _zoom = (_zoom + delta).clamp(11.0, 18.0);
    });
  }

  @override
  Widget build(BuildContext context) {
    final center = _center;
    if (center == null) {
      return GestureDetector(
        onTap: widget.onMapTap,
        child: CustomPaint(
          painter: _SoftStreetGridPainter(isDark: widget.isDark),
          child: Center(
            child: Icon(
              Icons.location_on_rounded,
              size: 32,
              color: widget.isDark ? const Color(0xFF2CC896) : const Color(0xFF0A4D38),
            ),
          ),
        ),
      );
    }

    final tileZoom = _zoom.round().clamp(3, 18);
    final n = math.pow(2, tileZoom).toDouble();
    final maxTile = n.toInt();
    final cxFloat = _lngToX(center.longitude, n);
    final cyFloat = _latToY(center.latitude, n);
    final cx = cxFloat.floor();
    final cy = cyFloat.floor();
    final fx = cxFloat - cx;
    final fy = cyFloat - cy;

    final tileStyle = widget.isDark ? 'dark_all' : 'rastertiles/voyager';

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: widget.onMapTap,
      onPanUpdate: widget.interactive ? (details) => _panBy(details.delta) : null,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final w = constraints.maxWidth;
          final h = constraints.maxHeight;
          final rx = ((w / 2) / _tileSize).ceil() + 1;
          final ry = ((h / 2) / _tileSize).ceil() + 1;
          final tiles = <Widget>[];
          for (var dy = -ry; dy <= ry; dy++) {
            for (var dx = -rx; dx <= rx; dx++) {
              final tx = ((cx + dx) % maxTile + maxTile) % maxTile;
              final ty = (cy + dy).clamp(0, maxTile - 1);
              final left = w / 2 + (dx - fx) * _tileSize;
              final top = h / 2 + (dy - fy) * _tileSize;
              tiles.add(
                Positioned(
                  left: left,
                  top: top,
                  width: _tileSize,
                  height: _tileSize,
                  child: Image.network(
                    'https://a.basemaps.cartocdn.com/$tileStyle/$tileZoom/$tx/$ty.png',
                    width: _tileSize,
                    height: _tileSize,
                    fit: BoxFit.cover,
                    headers: const {'User-Agent': 'HeyLaneCustomer/1.0'},
                    errorBuilder: (_, _, _) => const SizedBox.shrink(),
                  ),
                ),
              );
            }
          }

          Offset project(LatLng pos) {
            final px = w / 2 + (_lngToX(pos.longitude, n) - cxFloat) * _tileSize;
            final py = h / 2 + (_latToY(pos.latitude, n) - cyFloat) * _tileSize;
            return Offset(px, py);
          }

          final userOffset = widget.userLocation != null ? project(widget.userLocation!) : null;

          return Stack(
            fit: StackFit.expand,
            children: [
              CustomPaint(painter: _SoftStreetGridPainter(isDark: widget.isDark)),
              ...tiles,
              if (userOffset != null)
                Positioned(
                  left: userOffset.dx - 10,
                  top: userOffset.dy - 10,
                  child: Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: const Color(0xFF1D7AFC).withValues(alpha: 0.25),
                    ),
                    alignment: Alignment.center,
                    child: Container(
                      width: 11,
                      height: 11,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: const Color(0xFF1D7AFC),
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                    ),
                  ),
                ),
              if (widget.pins.isEmpty)
                Center(
                  child: Padding(
                    padding: EdgeInsets.only(bottom: widget.pinOffsetBottom),
                    child: const _MapPinGlyph(
                      color: Color(0xFF168A4A),
                      selected: true,
                    ),
                  ),
                )
              else
                ...widget.pins.map((pin) {
                  final pos = project(pin.position);
                  final size = pin.selected ? 38.0 : 30.0;
                  return Positioned(
                    left: pos.dx - size / 2,
                    top: pos.dy - size + 4,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: pin.onTap ?? widget.onMapTap,
                      child: _MapPinGlyph(
                        color: pin.color,
                        selected: pin.selected,
                        size: size,
                      ),
                    ),
                  );
                }),
              if (widget.showZoomControls && widget.interactive)
                Positioned(
                  right: 12,
                  bottom: 18,
                  child: Column(
                    children: [
                      _ZoomButton(icon: Icons.add_rounded, onTap: () => _stepZoom(1.0)),
                      const SizedBox(height: 6),
                      _ZoomButton(icon: Icons.remove_rounded, onTap: () => _stepZoom(-1.0)),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _MapPinGlyph extends StatelessWidget {
  const _MapPinGlyph({
    required this.color,
    this.selected = false,
    this.size = 32.0,
  });

  final Color color;
  final bool selected;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: selected ? 0.3 : 0.2),
            blurRadius: selected ? 10 : 6,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Icon(
        Icons.location_on_rounded,
        size: size,
        color: color,
      ),
    );
  }
}

class _ZoomButton extends StatelessWidget {
  const _ZoomButton({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: 0.94),
      shape: const CircleBorder(),
      elevation: 3,
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Icon(icon, size: 20, color: const Color(0xFF0E241C)),
        ),
      ),
    );
  }
}

class _SoftStreetGridPainter extends CustomPainter {
  const _SoftStreetGridPainter({this.isDark = false});
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()..color = isDark ? const Color(0xFF19221F) : const Color(0xFFEDEFE8);
    canvas.drawRect(Offset.zero & size, bg);

    final blockPaint = Paint()
      ..color = isDark ? const Color(0xFF212D29) : const Color(0xFFE3E8DE);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.08, size.height * 0.14, size.width * 0.34, size.height * 0.32),
        const Radius.circular(6),
      ),
      blockPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.54, size.height * 0.42, size.width * 0.36, size.height * 0.36),
        const Radius.circular(6),
      ),
      blockPaint,
    );

    final road = Paint()
      ..color = isDark ? const Color(0xFF34443C) : Colors.white
      ..strokeWidth = 6
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    canvas.drawLine(
      Offset(0, size.height * 0.36),
      Offset(size.width, size.height * 0.62),
      road,
    );
    canvas.drawLine(
      Offset(size.width * 0.48, 0),
      Offset(size.width * 0.38, size.height),
      road,
    );

    final subRoad = Paint()
      ..color = (isDark ? const Color(0xFF2C3A33) : Colors.white).withValues(alpha: 0.75)
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;
    canvas.drawLine(
      Offset(0, size.height * 0.78),
      Offset(size.width * 0.7, size.height * 0.1),
      subRoad,
    );
  }

  @override
  bool shouldRepaint(covariant _SoftStreetGridPainter oldDelegate) =>
      oldDelegate.isDark != isDark;
}
