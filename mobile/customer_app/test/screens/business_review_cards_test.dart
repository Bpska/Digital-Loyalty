import 'dart:convert';
import 'dart:ui' as ui;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

void main() {
  final photos = <String>[];
  setUpAll(() async {
    for (final dimensions in [(120, 60), (60, 120), (80, 80)]) {
      final recorder = ui.PictureRecorder();
      Canvas(recorder).drawPaint(Paint()..color = Colors.blue);
      final picture = recorder.endRecording();
      final image = await picture.toImage(dimensions.$1, dimensions.$2);
      photos.add(
        'data:image/png;base64,${base64Encode((await image.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List())}',
      );
      image.dispose();
      picture.dispose();
    }
  });
  setUp(() => OwnerPreviewRuntime.current = OwnerPreviewRuntime());
  tearDown(() => OwnerPreviewRuntime.current = null);

  Future<void> showProfile(
    WidgetTester tester,
    double width,
    Map<String, dynamic> review,
  ) async {
    tester.view.physicalSize = Size(width, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_Location.new),
          dashboardResourceProvider.overrideWith((ref) => const Stream.empty()),
        ],
        child: MaterialApp(
          home: PlacePageScreen(
            placeName: 'Dummy Business',
            businessType: 'OTHER',
            openingHours: '9–5',
            previewProfile: {
              'vibe': {
                'overallScore': 4.5,
                'totalReviews': 2,
                'reviews': [
                  review,
                  {
                    'guestName': 'Other guest',
                    'rating': 4,
                    'comment': 'Another review',
                  },
                ],
              },
            },
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  for (final width in [320.0, 390.0]) {
    for (final long in [false, true]) {
      for (final count in [0, 1, 3]) {
        testWidgets(
          '${width.toInt()}px ${long ? 'long' : 'short'} review with $count photos',
          (tester) async {
            final comment = long
                ? List.filled(
                    20,
                    'The food and service were lovely, and every detail made the visit enjoyable.',
                  ).join(' ')
                : 'Lovely visit.';
            await showProfile(tester, width, {
              'guestName': 'Dummy Guest',
              'rating': 5,
              'comment': comment,
              'photos': photos.take(count).toList(),
            });
            final gallery = find.byType(VibeReviewPhoto).first;
            expect(
              find.descendant(
                of: gallery,
                matching: find.byType(HeyLaneNetworkImage),
              ),
              findsNWidgets(count),
            );
            if (count == 0) expect(tester.getSize(gallery).height, 0);
            expect(tester.widget<Text>(find.text(comment)).maxLines, isNull);
            expect(tester.takeException(), isNull);
            await tester.pumpWidget(const SizedBox.shrink());
          },
        );
      }
    }
  }

  testWidgets(
    'all-reviews sheet keeps long review details within a narrow screen',
    (tester) async {
      final longComment = List.filled(
        20,
        'A detailed review remains readable without losing its last sentence.',
      ).join(' ');
      await showProfile(tester, 320, {
        'guestName': 'A guest with a particularly long display name',
        'rating': 5,
        'comment': longComment,
        'date': 'December 12, 2026 at 10:30 in the morning',
        'photos': photos,
        'vibeTags': ['Excellent service', 'Relaxed and comfortable'],
        'reply': 'Thank you for sharing your visit with us.',
      });
      final seeAll = find.textContaining('See all 2 vibes');
      await tester.ensureVisible(seeAll);
      await tester.tap(seeAll);
      await tester.pumpAndSettle();
      expect(find.textContaining('All Lane Vibes'), findsOneWidget);
      final sheet = find.byType(DraggableScrollableSheet);
      for (final detail in [
        'A guest with a particularly long display name',
        'December 12, 2026 at 10:30 in the morning',
        longComment,
      ]) {
        final text = find.descendant(of: sheet, matching: find.text(detail));
        expect(tester.widget<Text>(text).maxLines, isNull);
      }
      expect(
        find.descendant(of: sheet, matching: find.byType(HeyLaneNetworkImage)),
        findsNWidgets(3),
      );
      final reply = find.descendant(
        of: sheet,
        matching: find.text('Reply: Thank you for sharing your visit with us.'),
      );
      await tester.ensureVisible(reply);
      await tester.pumpAndSettle();
      expect(reply.hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  for (final width in [320.0, 390.0]) {
    for (final count in [1, 3]) {
      testWidgets(
        '${width.toInt()}px $count photos retain aspect ratio and loading geometry',
        (tester) async {
          PaintingBinding.instance.imageCache.clear();
          await tester.pumpWidget(
            MaterialApp(
              home: Scaffold(
                body: Center(
                  child: SizedBox(
                    width: width - 64,
                    child: VibeReviewPhoto(photos: photos.take(count).toList()),
                  ),
                ),
              ),
            ),
          );
          final images = find.byType(HeyLaneNetworkImage);
          final before = [
            for (var i = 0; i < count; i++) tester.getRect(images.at(i)),
          ];
          for (var attempt = 0; attempt < 20; attempt++) {
            final ready = find
                .byType(RawImage)
                .evaluate()
                .every(
                  (element) =>
                      (element.renderObject as RenderImage).image != null,
                );
            if (ready) break;
            await tester.runAsync(
              () => Future<void>.delayed(const Duration(milliseconds: 10)),
            );
            await tester.pump();
          }
          await tester.pumpAndSettle();
          final galleryRect = tester.getRect(find.byType(VibeReviewPhoto));
          for (var i = 0; i < count; i++) {
            final image = find.descendant(
              of: images.at(i),
              matching: find.byType(RawImage),
            );
            final decoded = tester.renderObject<RenderImage>(image).image;
            expect(decoded, isNotNull);
            expect(
              decoded!.width / decoded.height,
              closeTo([2.0, 0.5, 1.0][i], 0.03),
            );
            final after = tester.getRect(images.at(i));
            expect(after, before[i]);
            expect(after.left, greaterThanOrEqualTo(galleryRect.left));
            expect(after.right, lessThanOrEqualTo(galleryRect.right + 0.01));
            expect(after.bottom, lessThanOrEqualTo(galleryRect.bottom + 0.01));
          }
          if (count == 3) {
            expect(before[0].top, before[1].top);
            expect(before[2].top, greaterThan(before[0].top));
          } else {
            expect(before.single.height, lessThanOrEqualTo(180));
          }
          expect(tester.takeException(), isNull);
          await tester.pumpWidget(const SizedBox.shrink());
        },
      );
    }
  }
}
