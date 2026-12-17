part of 'lane_maps_screen.dart';

const _settleDelay = Duration(milliseconds: 500);
const _zoomThreshold = 1.0;

class _LaneViewport {
  const _LaneViewport(
    this.camera,
    this.bounds, {
    required this.fullWorld,
    this.footprint,
  });

  final CameraPosition camera;
  final LatLngBounds bounds;
  final bool fullWorld;
  final List<LatLng>? footprint;

  double get span {
    if (fullWorld) return 360;
    final difference = bounds.northeast.longitude - bounds.southwest.longitude;
    return difference < 0 ? difference + 360 : difference;
  }

  List<LatLng> get _corners => [
    bounds.southwest,
    LatLng(bounds.southwest.latitude, bounds.northeast.longitude),
    bounds.northeast,
    LatLng(bounds.northeast.latitude, bounds.southwest.longitude),
  ];

  String get mode {
    if (fullWorld || camera.zoom <= 3) return 'world';
    if (camera.zoom <= 9 || span >= 180) return 'regional';
    final corners = footprint ?? _corners;
    for (var index = 0; index < corners.length; index++) {
      final point = corners[index];
      if (_distance(camera.target, point) > 25000.000001 ||
          corners
              .skip(index + 1)
              .any((other) => _distance(point, other) > 50000.000001)) {
        return 'regional';
      }
    }
    return 'detailed';
  }

  bool differsFrom(_LaneViewport other) {
    final longitude =
        (camera.target.longitude - other.camera.target.longitude + 540) % 360 -
        180;
    final dx = longitude / 360;
    final dy =
        _projectLatitude(camera.target.latitude) -
        _projectLatitude(other.camera.target.latitude);
    return mode != other.mode ||
        (camera.zoom - other.camera.zoom).abs() >= _zoomThreshold ||
        math.sqrt(dx * dx + dy * dy) >= other.span / 360 * 0.2 - 1e-12;
  }

  bool get streetExpansionExtendsSearch {
    if (camera.zoom < 19) return false;
    final center = camera.target;
    return [
      LatLng(bounds.southwest.latitude, center.longitude),
      LatLng(bounds.northeast.latitude, center.longitude),
      LatLng(center.latitude, bounds.southwest.longitude),
      LatLng(center.latitude, bounds.northeast.longitude),
    ].any((edge) => _distance(center, edge) < 250);
  }

  Map<String, Object?> request(
    String kind,
    String? category,
    String keyword, {
    LatLng? center,
  }) => {
    'kind': kind,
    'zoom': camera.zoom,
    'center': {
      'latitude': (center ?? camera.target).latitude,
      'longitude': (center ?? camera.target).longitude,
    },
    if (kind == 'viewport')
      'bounds': {
        'south': bounds.southwest.latitude,
        'west': fullWorld ? -180 : bounds.southwest.longitude,
        'north': bounds.northeast.latitude,
        'east': fullWorld ? 180 : bounds.northeast.longitude,
      },
    if (kind == 'viewport' && footprint != null && !fullWorld && span < 180)
      'footprint': [
        for (final point in footprint!)
          {'latitude': point.latitude, 'longitude': point.longitude},
      ],
    if (category != null) 'categories': [category],
    if (keyword.isNotEmpty) 'keyword': keyword,
  };

  static double _projectLatitude(double latitude) {
    final angle = latitude.clamp(-85.05112878, 85.05112878) * math.pi / 180;
    return math.log(math.tan(math.pi / 4 + angle / 2)) / (2 * math.pi);
  }

  static double _distance(LatLng a, LatLng b) {
    const radians = math.pi / 180;
    final lat = math.sin((a.latitude - b.latitude) * radians / 2);
    final lon = math.sin((a.longitude - b.longitude) * radians / 2);
    final h =
        lat * lat +
        math.cos(a.latitude * radians) *
            math.cos(b.latitude * radians) *
            lon *
            lon;
    return 2 * 6371008.8 * math.asin(math.sqrt(h.clamp(0, 1)));
  }
}

typedef _AreaRequest = ({_LaneViewport view, Map<String, Object?> body});

Future<BitmapDescriptor> _clusterIcon(int count) async {
  const size = 44.0;
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder)..scale(3);
  const center = Offset(size / 2, size / 2);
  canvas.drawCircle(center, 21, Paint()..color = Colors.white);
  canvas.drawCircle(center, 19, Paint()..color = const Color(0xFF006B57));
  final caption = TextPainter(
    text: TextSpan(
      text: count.toString(),
      style: TextStyle(
        color: Colors.white,
        fontSize: count > 999 ? 10 : 13,
        fontWeight: FontWeight.bold,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout(maxWidth: size);
  caption.paint(canvas, center - Offset(caption.width / 2, caption.height / 2));
  caption.dispose();
  final picture = recorder.endRecording();
  final image = await picture.toImage(132, 132);
  try {
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    return BitmapDescriptor.bytes(
      data!.buffer.asUint8List(),
      width: size,
      height: size,
    );
  } finally {
    image.dispose();
    picture.dispose();
  }
}
