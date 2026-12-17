import 'dart:async';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:cached_network_image/cached_network_image.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart' show GoogleFonts;
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _Nearby extends NearbyController {
  _Nearby(this.category);
  final String category;

  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
    updatedAt: DateTime(2026),
    branches: List.generate(
      80,
      (index) => NearbyBranch(
        id: 'branch-$index',
        businessId: 'business-$index',
        businessName: 'Business ${index.toString().padLeft(3, '0')}',
        branchName: '',
        category: category,
        address: 'Main Street',
        latitude: 12,
        longitude: 77,
        distanceKm: index.toDouble(),
        logoUrl: 'https://listing.test/$category/$index.png',
        coverUrl: 'https://listing.test/$category/$index.png',
      ),
    ),
  );
}

class _SlowFiles extends FileService {
  _SlowFiles(this.bytes);
  final Uint8List bytes;
  final gate = Completer<void>();
  final requests = <String>[];

  @override
  Future<FileServiceResponse> get(
    String url, {
    Map<String, String>? headers,
  }) async {
    requests.add(url);
    await gate.future;
    return _Response(bytes, url.contains('missing') ? 404 : 200);
  }
}

class _Response implements FileServiceResponse {
  _Response(this.bytes, this.statusCode);
  final Uint8List bytes;
  @override
  final int statusCode;
  @override
  Stream<List<int>> get content => Stream.value(bytes);
  @override
  int get contentLength => bytes.length;
  @override
  String get fileExtension => '.png';
  @override
  String? get eTag => 'fixture-v1';
  @override
  DateTime get validTill => DateTime.now().add(const Duration(days: 1));
}

Future<void> _ioUntil(WidgetTester tester, bool Function() ready) async {
  for (var i = 0; i < 100 && !ready(); i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 10)),
    );
    await tester.pump();
  }
  expect(ready(), isTrue, reason: 'Image/cache IO did not complete');
}

bool _hasDecodedImage() => PaintingBinding.instance.imageCache.currentSize > 0;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;
  late Directory directory;
  late CacheManager manager;
  late _SlowFiles files;
  late BaseCacheManager previous;

  setUp(() async {
    directory = await Directory.systemTemp.createTemp('lane-listing-images-');
    // Use a bundled font as a stand-in for the remote display font. These tests
    // exercise image IO and deliberately do not contact the Google Fonts CDN.
    final font = await rootBundle.load('assets/fonts/Geist-SemiBold.ttf');
    await File(
      '${directory.path}/BricolageGrotesque_600_'
      '6c6cd547cb081dee4b2a4462c3e5d72091ca69386392b3ac3a73463f244f019e.ttf',
    ).writeAsBytes(font.buffer.asUint8List());
    final recorder = ui.PictureRecorder();
    Canvas(recorder).drawRect(
      const Rect.fromLTWH(0, 0, 1200, 800),
      Paint()..color = Colors.green,
    );
    final picture = recorder.endRecording();
    final image = await picture.toImage(1200, 800);
    final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
    image.dispose();
    picture.dispose();
    files = _SlowFiles(bytes!.buffer.asUint8List());
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('plugins.flutter.io/path_provider'),
          (_) async => directory.path,
        );
    manager = CacheManager(
      Config(
        'listing-test',
        repo: NonStoringObjectProvider(),
        fileService: files,
      ),
    );
    previous = CachedNetworkImageProvider.defaultCacheManager;
    CachedNetworkImageProvider.defaultCacheManager = manager;
    PaintingBinding.instance.imageCache.clear();
    PaintingBinding.instance.imageCache.clearLiveImages();
  });

  tearDown(
    () => TestWidgetsFlutterBinding.ensureInitialized().runAsync(() async {
      if (!files.gate.isCompleted) files.gate.complete();
      CachedNetworkImageProvider.defaultCacheManager = previous;
      PaintingBinding.instance.imageCache.clear();
      PaintingBinding.instance.imageCache.clearLiveImages();
      await manager.dispose();
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(
            const MethodChannel('plugins.flutter.io/path_provider'),
            null,
          );
      await directory.delete(recursive: true);
    }),
  );

  for (final category in ['restaurant', 'stay', 'salon', 'cafe']) {
    testWidgets(
      '$category loads near viewport, preserves layout, and reuses disk cache',
      (tester) async {
        final categoryId = {
          'restaurant': 'RESTAURANT',
          'stay': 'HOTEL',
          'salon': 'SALON',
          'cafe': 'CAFE',
        }[category]!;
        Widget page() => ProviderScope(
          overrides: [
            userLocationProvider.overrideWith(_Location.new),
            nearbyControllerProvider.overrideWith(() => _Nearby(categoryId)),
            categoryBannersProvider(category).overrideWith((ref) async => []),
          ],
          child: MaterialApp(
            home: CategoryDirectoryScreen(
              categoryTitle: category,
              categoryKey: category,
              categoryIcon: HeyLaneIconName.catRestaurant,
            ),
          ),
        );

        await tester.pumpWidget(page());
        await tester.pumpAndSettle();
        await _ioUntil(tester, () => files.requests.isNotEmpty);
        expect(
          files.requests.length,
          lessThan(20),
          reason: 'Do not fetch all 80 cards',
        );
        expect(
          files.requests,
          contains('https://listing.test/$categoryId/0.png'),
        );
        final first = find.byType(HeyLaneNetworkImage).first;
        final before = tester.getRect(first);
        // Simulate a network that supplies no image bytes for at least 600 ms.
        await tester.pump(const Duration(milliseconds: 600));
        expect(_hasDecodedImage(), isFalse);
        expect(tester.getRect(first), before);
        files.gate.complete();
        await _ioUntil(tester, _hasDecodedImage);
        expect(tester.getRect(first), before);

        final initialDownloads = files.requests.length;
        await tester.drag(
          find.byType(CustomScrollView),
          const Offset(0, -1400),
        );
        await tester.pumpAndSettle();
        await _ioUntil(tester, () => files.requests.length > initialDownloads);
        expect(files.requests.length, lessThan(40));
        for (final element in find.byType(HeyLaneNetworkImage).evaluate()) {
          final widget = element.widget as HeyLaneNetworkImage;
          final image = find.descendant(
            of: find.byWidget(widget),
            matching: find.byType(Image),
          );
          if (image.evaluate().isEmpty) continue;
          final provider = tester.widget<Image>(image).image as ResizeImage;
          expect(
            (provider.imageProvider as CachedNetworkImageProvider).url,
            widget.url,
          );
        }

        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump(const Duration(seconds: 30));
        final coldDownloads = files.requests.length;
        // Force a disk-cache read rather than relying on Flutter's decoded cache.
        PaintingBinding.instance.imageCache.clear();
        PaintingBinding.instance.imageCache.clearLiveImages();
        await tester.pumpWidget(page());
        await tester.pumpAndSettle();
        await _ioUntil(tester, _hasDecodedImage);
        expect(files.requests.length, coldDownloads);
        debugPrint(
          '$category: first-screen downloads=$initialDownloads/80; repeat downloads=0; layout shift=0',
        );
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump(const Duration(seconds: 30));
      },
    );
  }

  testWidgets('bounded decode and missing/failed image fallback', (
    tester,
  ) async {
    const url = 'https://listing.test/decode.png';
    files.gate.complete();
    await tester.pumpWidget(
      const MaterialApp(
        home: Center(
          child: Image(
            image: CachedNetworkImageProvider(url),
            width: 54,
            height: 54,
          ),
        ),
      ),
    );
    await _ioUntil(tester, _hasDecodedImage);
    final original = tester
        .renderObject<RenderImage>(find.byType(RawImage))
        .image!;
    final originalBytes = original.width * original.height * 4;
    await tester.pumpWidget(
      const MaterialApp(
        home: Center(
          child: HeyLaneNetworkImage(url: url, width: 54, height: 54),
        ),
      ),
    );
    await _ioUntil(tester, () {
      final raw = find.byType(RawImage);
      return raw.evaluate().isNotEmpty &&
          tester.renderObject<RenderImage>(raw).image?.width != 1200;
    });
    final resized = tester
        .renderObject<RenderImage>(find.byType(RawImage))
        .image!;
    expect(resized.width, lessThanOrEqualTo(135));
    expect(resized.height, lessThanOrEqualTo(135));
    debugPrint(
      '54px thumbnail decode: $originalBytes -> ${resized.width * resized.height * 4} bytes',
    );
    await tester.pumpWidget(
      const MaterialApp(
        home: Center(
          child: HeyLaneNetworkImage(
            url: 'https://listing.test/missing.png',
            width: 54,
            height: 54,
            fallback: Text('Image unavailable'),
          ),
        ),
      ),
    );
    await _ioUntil(
      tester,
      () => files.requests.any((url) => url.contains('missing')),
    );
    await tester.pumpAndSettle();
    await _ioUntil(
      tester,
      () => find.text('Image unavailable').evaluate().isNotEmpty,
    );
    expect(
      tester.getSize(find.byType(HeyLaneNetworkImage)),
      const Size(54, 54),
    );
    await tester.pumpWidget(
      const MaterialApp(
        home: Center(
          child: HeyLaneNetworkImage(
            url: null,
            width: 54,
            height: 54,
            fallback: Text('Missing image'),
          ),
        ),
      ),
    );
    expect(find.text('Missing image'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(seconds: 30));
  });
}
