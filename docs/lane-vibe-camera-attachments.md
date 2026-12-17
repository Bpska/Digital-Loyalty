# Lane Vibe camera attachments

## Implementation

The shared `VibePhotoField` now opens an attachment source menu with **Take Photo**
and **Choose from gallery**. Existing gallery selection remains available.
The field is used in `VibesScreen` and the place-page Give Lane Vibe sheet.

`VibePhotoPicker` requests `Permission.camera` only for camera capture and then
calls the existing `image_picker` plugin with `ImageSource.camera`. Gallery does
not request camera permission. Denied, permanently denied and restricted access
produce an inline explanation and a gallery button. Native camera-access errors
are handled as well, including iOS's denied-without-prompt error.

Both sources use the original limits: maximum dimensions 1600×1600, image
quality 80, JPEG/PNG/WebP signatures, and a maximum size of 5 MiB. The selected
image stays as local bytes in the existing draft. Source selection, permission
requests and capture perform no upload. The existing submit handler still sends
the image data URL with the draft's comment, rating, tags and business IDs.

The preview supports removal and replacement. Cancelling the camera or closing
the source menu does not invoke the draft's photo-change callback, preserving
its text and current attachment. Invalid replacement images also leave the old
attachment intact. Picking/removing is disabled during submission; a picker
result arriving after submission or disposal cannot alter the draft.

## Checks completed

29 automated tests pass:

- Nine picker tests exercise permission checks, camera/gallery source selection,
  the original compression options, size/type rejection and cancellation.
- Twenty widget tests run the real Lane Vibe draft on Android and iOS platform
  variants with simulated native permission/camera results and an isolated API
  transport. They cover confirmation before attaching, memory preview, gallery,
  removal, camera cancellation, closing the source menu, three denial statuses,
  native access errors, submit-time upload, successful submission, and failed
  submission followed by retry. Text and existing attachments are checked.
- Successful submission checks the existing authenticated review endpoint and
  verifies that the captured image is included only after Submit is pressed.
  Removing the photo checks that the submission omits the image field.

These are simulated native callbacks and API responses, not physical-camera or
live-backend acceptance tests. No device camera was used to take a real photo.

## Native platform status

Android has a configured runner, the image-picker and permission-handler plugins,
and the CAMERA manifest permission already declared. No additional Android
permission declaration or dependency was required. `flutter build apk --debug
--no-pub` passed and produced `build/app/outputs/flutter-apk/app-debug.apk`.

The iOS directory currently lacks `Runner/Info.plist`, a Runner Xcode project and
a Podfile. Its widget-extension Info.plist is not an app permission manifest.
Native iOS build/capture verification is blocked by that pre-existing missing
runner. When restoring the iOS runner, configure `NSCameraUsageDescription` and
the permission-handler `PERMISSION_CAMERA=1` build setting; preserve the gallery
usage descriptions required by the existing image-picker integration. A macOS
build and a physical iOS camera check remain required.

## Re-run

From `mobile/customer_app`:

```powershell
flutter test --no-pub test/features/vibes/vibe_photo_picker_test.dart test/screens/vibe_camera_test.dart
flutter build apk --debug --no-pub
```

Physical-device acceptance: enter a dummy draft, capture and confirm a dummy
target, inspect/remove/replace the photo, cancel a replacement, deny/revoke
camera permission and use the gallery, then submit to a test business. Confirm
the received review and image before considering native end-to-end verification
complete.
