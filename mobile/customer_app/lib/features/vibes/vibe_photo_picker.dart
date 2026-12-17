import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';

class VibePhoto {
  const VibePhoto(this.bytes, this.mime);
  final Uint8List bytes;
  final String mime;
  String get dataUrl => 'data:image/$mime;base64,${base64Encode(bytes)}';
}

class VibeCameraPermissionDenied implements Exception {
  const VibeCameraPermissionDenied({this.permanent = false});
  final bool permanent;
}

final vibePhotoPickerProvider = Provider((ref) => VibePhotoPicker());

/// Camera and gallery share the existing compression and attachment validation.
/// Picking only reads local bytes; the draft owns them until submission.
class VibePhotoPicker {
  VibePhotoPicker({
    ImagePicker? picker,
    Future<PermissionStatus> Function()? requestCameraPermission,
  }) : _picker = picker ?? ImagePicker(),
       _requestCameraPermission =
           requestCameraPermission ?? Permission.camera.request;

  final ImagePicker _picker;
  final Future<PermissionStatus> Function() _requestCameraPermission;

  Future<VibePhoto?> pick(ImageSource source) async {
    if (source == ImageSource.camera) {
      final permission = await _requestCameraPermission();
      if (!permission.isGranted) {
        throw VibeCameraPermissionDenied(
          permanent: permission.isPermanentlyDenied || permission.isRestricted,
        );
      }
    }
    final image = await _picker.pickImage(
      source: source,
      maxWidth: 1600,
      maxHeight: 1600,
      imageQuality: 80,
    );
    if (image == null) return null;
    final bytes = await image.readAsBytes();
    final mime = switch (bytes) {
      [0xff, 0xd8, ...] => 'jpeg',
      [137, 80, 78, 71, 13, 10, 26, 10, ...] => 'png',
      [82, 73, 70, 70, _, _, _, _, 87, 69, 66, 80, ...] => 'webp',
      _ => null,
    };
    if (mime == null || bytes.length > 5 * 1024 * 1024) {
      throw const FormatException();
    }
    return VibePhoto(bytes, mime);
  }
}
