import 'dart:async';
import 'dart:ui' as ui;
import 'package:flutter/foundation.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart';
import 'package:scanloyal_customer/screens/vibes_screen.dart';

class _Session extends SessionController {
  @override
  AuthSession build() => AuthSession(
    user: const AuthUser(
      id: 'dummy-user',
      name: 'Dummy Customer',
      platformRole: 'NONE',
    ),
    tokens: TokenPair(
      accessToken: 'dummy-access',
      refreshToken: 'dummy-refresh',
      accessTokenExpiresIn: 900,
      refreshTokenExpiresAt: DateTime(2030),
    ),
  );
}

class _Picker extends ImagePicker {
  XFile? result;
  Object? failure;
  Completer<XFile?>? pending;
  final sources = <ImageSource>[];
  @override
  Future<XFile?> pickImage({
    required ImageSource source,
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    CameraDevice preferredCameraDevice = CameraDevice.rear,
    bool requestFullMetadata = true,
  }) async {
    sources.add(source);
    if (failure != null) throw failure!;
    return pending == null ? result : await pending!.future;
  }
}

void main() {
  late Uint8List png;
  late _Picker native;
  late PermissionStatus permission;
  late List<Map<String, dynamic>> submissions;
  late bool failSubmission;

  setUpAll(() async {
    final recorder = ui.PictureRecorder();
    Canvas(recorder).drawPaint(Paint()..color = Colors.green);
    final picture = recorder.endRecording();
    final image = await picture.toImage(4, 4);
    png = (await image.toByteData(
      format: ui.ImageByteFormat.png,
    ))!.buffer.asUint8List();
    image.dispose();
    picture.dispose();
  });

  setUp(() {
    native = _Picker()..result = XFile.fromData(png, name: 'dummy.png');
    permission = PermissionStatus.granted;
    submissions = [];
    failSubmission = false;
    final runtime = OwnerPreviewRuntime();
    runtime.transport = (method, path, query, data) async {
      if (method == 'POST') {
        if (failSubmission) throw StateError('Simulated upload failure');
        expect(path, '/customer/vibe/my-reviews');
        submissions.add(Map<String, dynamic>.from(data as Map));
        return {'success': true};
      }
      if (path == '/customer/nearby-branches') {
        return {
          'items': [
            {
              'businessId': 'dummy-business',
              'branchId': 'dummy-branch',
              'businessName': 'Dummy Cafe',
            },
          ],
        };
      }
      return {'reviews': []};
    };
    OwnerPreviewRuntime.current = runtime;
  });

  tearDown(() {
    OwnerPreviewRuntime.current = null;
    debugDefaultTargetPlatformOverride = null;
  });

  Future<void> openDraft(WidgetTester tester, TargetPlatform platform) async {
    final previousPlatform = debugDefaultTargetPlatformOverride;
    addTearDown(() => debugDefaultTargetPlatformOverride = previousPlatform);
    debugDefaultTargetPlatformOverride = platform;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith(_Session.new),
          vibePhotoPickerProvider.overrideWithValue(
            VibePhotoPicker(
              picker: native,
              requestCameraPermission: () async => permission,
            ),
          ),
        ],
        child: const MaterialApp(home: VibesScreen()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Create a vibe'));
    await tester.pumpAndSettle();
    final comment = find.byWidgetPredicate(
      (widget) => widget is TextField && widget.maxLines == 3,
    );
    await tester.ensureVisible(comment);
    await tester.enterText(comment, 'Dummy vibe draft');
  }

  Future<void> choose(WidgetTester tester, String source) async {
    final add = find.text('Add Photo').evaluate().isNotEmpty
        ? find.text('Add Photo')
        : find.text('Change photo');
    await tester.ensureVisible(add);
    await tester.tap(add);
    await tester.pumpAndSettle();
    expect(find.text('Take Photo'), findsOneWidget);
    expect(find.text('Choose from gallery'), findsOneWidget);
    await tester.tap(find.text(source));
    await tester.pumpAndSettle();
  }

  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    testWidgets('$platform does not attach an unconfirmed capture', (
      tester,
    ) async {
      native.pending = Completer<XFile?>();
      await openDraft(tester, platform);
      await choose(tester, 'Take Photo');
      expect(
        tester.widget<VibePhotoField>(find.byType(VibePhotoField)).photo,
        isNull,
      );
      expect(submissions, isEmpty);
      native.pending!.complete(native.result);
      await tester.pumpAndSettle();
      final preview = find.descendant(
        of: find.byType(VibePhotoField),
        matching: find.byType(Image),
      );
      expect(preview, findsOneWidget);
      expect(tester.widget<Image>(preview).image, isA<MemoryImage>());
      expect(submissions, isEmpty);
      await tester.pumpWidget(const SizedBox.shrink());
    });

    testWidgets(
      '$platform closing source menu keeps the current draft and attachment',
      (tester) async {
        await openDraft(tester, platform);
        await choose(tester, 'Take Photo');
        final previous = tester
            .widget<VibePhotoField>(find.byType(VibePhotoField))
            .photo;
        final change = find.text('Change photo');
        await tester.ensureVisible(change);
        await tester.tap(change);
        await tester.pumpAndSettle();
        await tester.binding.handlePopRoute();
        await tester.pumpAndSettle();
        expect(
          identical(
            tester.widget<VibePhotoField>(find.byType(VibePhotoField)).photo,
            previous,
          ),
          isTrue,
        );
        expect(find.text('Dummy vibe draft'), findsOneWidget);
        expect(native.sources, [ImageSource.camera]);
        expect(submissions, isEmpty);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    testWidgets(
      '$platform capture is previewed locally and uploads only on submission',
      (tester) async {
        await openDraft(tester, platform);
        await choose(tester, 'Take Photo');
        expect(native.sources, [ImageSource.camera]);
        expect(find.byType(VibePhotoField), findsOneWidget);
        expect(
          tester
              .widget<VibePhotoField>(find.byType(VibePhotoField))
              .photo
              ?.mime,
          'png',
        );
        expect(find.text('Remove photo'), findsOneWidget);
        expect(find.text('Dummy vibe draft'), findsOneWidget);
        expect(submissions, isEmpty);
        final submit = find.text('Submit your vibe');
        await tester.ensureVisible(submit);
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect(submissions.length, 1);
        final data = submissions.single;
        expect(data['comment'], 'Dummy vibe draft');
        expect(data['businessId'], 'dummy-business');
        expect(data['branchId'], 'dummy-branch');
        expect(data['image'] == VibePhoto(png, 'png').dataUrl, isTrue);
        expect(find.text('Your Lane Vibe has been shared!'), findsOneWidget);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    testWidgets(
      '$platform gallery remains available and removal excludes photo from submission',
      (tester) async {
        await openDraft(tester, platform);
        await choose(tester, 'Choose from gallery');
        expect(native.sources, [ImageSource.gallery]);
        final remove = find.text('Remove photo');
        await tester.ensureVisible(remove);
        await tester.tap(remove);
        await tester.pumpAndSettle();
        expect(
          tester.widget<VibePhotoField>(find.byType(VibePhotoField)).photo,
          isNull,
        );
        expect(find.text('Dummy vibe draft'), findsOneWidget);
        final submit = find.text('Submit your vibe');
        await tester.ensureVisible(submit);
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect(submissions.single.containsKey('image'), isFalse);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    testWidgets(
      '$platform camera cancellation keeps existing photo and draft text',
      (tester) async {
        await openDraft(tester, platform);
        await choose(tester, 'Choose from gallery');
        final previous = tester
            .widget<VibePhotoField>(find.byType(VibePhotoField))
            .photo;
        native.result = null;
        await choose(tester, 'Take Photo');
        expect(
          identical(
            tester.widget<VibePhotoField>(find.byType(VibePhotoField)).photo,
            previous,
          ),
          isTrue,
        );
        expect(find.text('Dummy vibe draft'), findsOneWidget);
        expect(find.text('Share a Lane Vibe'), findsOneWidget);
        expect(submissions, isEmpty);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    for (final status in [
      PermissionStatus.denied,
      PermissionStatus.permanentlyDenied,
      PermissionStatus.restricted,
    ]) {
      testWidgets(
        '$platform $status explains camera access and allows gallery fallback',
        (tester) async {
          permission = status;
          await openDraft(tester, platform);
          await choose(tester, 'Take Photo');
          expect(native.sources, isEmpty);
          expect(find.textContaining('Camera '), findsOneWidget);
          final gallery = find.text('Choose from gallery');
          await tester.ensureVisible(gallery);
          await tester.tap(gallery);
          await tester.pumpAndSettle();
          expect(native.sources, [ImageSource.gallery]);
          expect(find.text('Remove photo'), findsOneWidget);
          expect(find.text('Dummy vibe draft'), findsOneWidget);
          expect(submissions, isEmpty);
          await tester.pumpWidget(const SizedBox.shrink());
        },
      );
    }

    testWidgets(
      '$platform native camera access errors offer gallery fallback',
      (tester) async {
        native.failure = PlatformException(
          code: 'CameraAccessDeniedWithoutPrompt',
        );
        await openDraft(tester, platform);
        await choose(tester, 'Take Photo');
        expect(
          find.textContaining('Camera access is disabled.'),
          findsOneWidget,
        );
        expect(find.text('Choose from gallery'), findsOneWidget);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    testWidgets(
      '$platform failed submission keeps captured photo and text for retry',
      (tester) async {
        await openDraft(tester, platform);
        await choose(tester, 'Take Photo');
        failSubmission = true;
        final submit = find.text('Submit your vibe');
        await tester.ensureVisible(submit);
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect(submissions, isEmpty);
        expect(find.text('Dummy vibe draft'), findsOneWidget);
        expect(
          tester.widget<VibePhotoField>(find.byType(VibePhotoField)).photo,
          isNotNull,
        );
        failSubmission = false;
        await tester.ensureVisible(submit);
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect(submissions.length, 1);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );
  }
}
