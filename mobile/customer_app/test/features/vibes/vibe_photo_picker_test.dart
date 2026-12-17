import 'dart:typed_data';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart';

class _Picker extends ImagePicker {
  XFile? result;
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
    expect(maxWidth, 1600);
    expect(maxHeight, 1600);
    expect(imageQuality, 80);
    return result;
  }
}

void main() {
  for (final source in ImageSource.values) {
    test(
      '$source reuses image compression, validation and local draft bytes',
      () async {
        final native = _Picker()
          ..result = XFile.fromData(Uint8List.fromList([0xff, 0xd8, 1, 2]));
        var permissionRequests = 0;
        final service = VibePhotoPicker(
          picker: native,
          requestCameraPermission: () async {
            permissionRequests++;
            return PermissionStatus.granted;
          },
        );
        final photo = await service.pick(source);
        expect(photo?.mime, 'jpeg');
        expect(photo?.dataUrl.startsWith('data:image/jpeg;base64,'), isTrue);
        expect(native.sources, [source]);
        expect(permissionRequests, source == ImageSource.camera ? 1 : 0);
      },
    );

    test('$source cancellation returns no replacement', () async {
      final service = VibePhotoPicker(
        picker: _Picker(),
        requestCameraPermission: () async => PermissionStatus.granted,
      );
      expect(await service.pick(source), isNull);
    });

    test('$source rejects invalid formats and oversize files', () async {
      final native = _Picker();
      final service = VibePhotoPicker(
        picker: native,
        requestCameraPermission: () async => PermissionStatus.granted,
      );
      native.result = XFile.fromData(Uint8List.fromList([1, 2, 3]));
      await expectLater(service.pick(source), throwsFormatException);
      final large = Uint8List(5 * 1024 * 1024 + 1)
        ..[0] = 0xff
        ..[1] = 0xd8;
      native.result = XFile.fromData(large);
      await expectLater(service.pick(source), throwsFormatException);
    });
  }

  for (final status in [
    PermissionStatus.denied,
    PermissionStatus.permanentlyDenied,
    PermissionStatus.restricted,
  ]) {
    test(
      'camera $status does not launch camera and gallery remains available',
      () async {
        final native = _Picker();
        final service = VibePhotoPicker(
          picker: native,
          requestCameraPermission: () async => status,
        );
        await expectLater(
          service.pick(ImageSource.camera),
          throwsA(isA<VibeCameraPermissionDenied>()),
        );
        expect(native.sources, isEmpty);
        await service.pick(ImageSource.gallery);
        expect(native.sources, [ImageSource.gallery]);
      },
    );
  }
}
