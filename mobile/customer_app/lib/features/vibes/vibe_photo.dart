import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_sheet.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart';

export 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart'
    show VibePhoto;

class VibePhotoField extends ConsumerStatefulWidget {
  const VibePhotoField({
    super.key,
    required this.photo,
    required this.onChanged,
    required this.submitting,
    this.progress,
    this.error,
  });

  final VibePhoto? photo;
  final ValueChanged<VibePhoto?> onChanged;
  final bool submitting;
  final double? progress;
  final String? error;

  @override
  ConsumerState<VibePhotoField> createState() => _VibePhotoFieldState();
}

class _VibePhotoFieldState extends ConsumerState<VibePhotoField> {
  bool _picking = false;
  bool _cameraDenied = false;
  String? _error;

  Future<void> _chooseSource() async {
    if (_picking || widget.submitting) return;
    final source = await HeyLaneSheet.show<ImageSource>(
      context: context,
      useRootNavigator: true,
      builder: (sheetContext) => SafeArea(
        top: false,
        child: Material(
          color: Colors.transparent,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(Icons.camera_alt_outlined),
                title: Text(context.tr('Take Photo')),
                onTap: () => Navigator.of(sheetContext).pop(ImageSource.camera),
              ),
              ListTile(
                leading: const Icon(Icons.photo_library_outlined),
                title: Text(context.tr('Choose from gallery')),
                onTap: () =>
                    Navigator.of(sheetContext).pop(ImageSource.gallery),
              ),
            ],
          ),
        ),
      ),
    );
    if (!mounted || source == null || widget.submitting) return;
    await _pick(source);
  }

  void _showCameraDenied({bool permanent = false}) {
    setState(() {
      _cameraDenied = true;
      _error = permanent
          ? 'Camera access is disabled. Enable it in Settings, or choose a photo from the gallery.'
          : 'Camera permission was denied. You can choose a photo from the gallery instead.';
    });
  }

  Future<void> _pick(ImageSource source) async {
    if (_picking || widget.submitting) return;
    setState(() {
      _picking = true;
      _error = null;
      _cameraDenied = false;
    });
    try {
      final photo = await ref.read(vibePhotoPickerProvider).pick(source);
      if (photo != null && mounted && !widget.submitting) {
        widget.onChanged(photo);
      }
    } on VibeCameraPermissionDenied catch (error) {
      if (mounted) _showCameraDenied(permanent: error.permanent);
    } on PlatformException catch (error) {
      if (!mounted) return;
      final code = error.code.toLowerCase();
      if (source == ImageSource.camera &&
          code.contains('camera') &&
          (code.contains('denied') || code.contains('restricted'))) {
        _showCameraDenied(
          permanent:
              code.contains('withoutprompt') ||
              code.contains('without_prompt') ||
              code.contains('restricted'),
        );
      } else {
        setState(
          () => _error =
              'Could not open photos. Try again or choose a photo from the gallery.',
        );
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _error =
              'Could not select this photo. Choose a JPEG, PNG or WebP under 5 MB.';
        });
      }
    } finally {
      if (mounted) setState(() => _picking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final photo = widget.photo;
    final error = _error ?? widget.error;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (photo == null)
          OutlinedButton.icon(
            onPressed: _picking || widget.submitting ? null : _chooseSource,
            icon: const Icon(Icons.add_photo_alternate_outlined),
            label: Text(context.tr('Add Photo')),
          )
        else ...[
          ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: Image.memory(
              photo.bytes,
              width: double.infinity,
              height: 180,
              fit: BoxFit.contain,
              semanticLabel: context.tr('Selected photo'),
            ),
          ),
          OutlinedButton.icon(
            onPressed: _picking || widget.submitting ? null : _chooseSource,
            icon: const Icon(Icons.add_photo_alternate_outlined),
            label: Text(context.tr('Change photo')),
          ),
          TextButton.icon(
            onPressed: _picking || widget.submitting
                ? null
                : () {
                    setState(() => _error = null);
                    widget.onChanged(null);
                  },
            icon: const Icon(Icons.close_rounded),
            label: Text(context.tr('Remove photo')),
          ),
          if (widget.submitting) ...[
            Text(context.tr('Uploading photo…')),
            const SizedBox(height: 6),
            LinearProgressIndicator(
              value: widget.progress == 1 ? null : widget.progress,
            ),
          ],
        ],
        if (_cameraDenied)
          TextButton.icon(
            onPressed: _picking || widget.submitting
                ? null
                : () => _pick(ImageSource.gallery),
            icon: const Icon(Icons.photo_library_outlined),
            label: Text(context.tr('Choose from gallery')),
          ),
        if (error != null)
          Text(
            context.tr(error),
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
      ],
    );
  }
}

class VibeReviewPhoto extends StatelessWidget {
  const VibeReviewPhoto({super.key, required this.photos});

  final Object? photos;

  @override
  Widget build(BuildContext context) {
    final values = photos;
    final urls = values is List
        ? values
              .whereType<String>()
              .map((value) => value.trim())
              .where((value) => value.trim().isNotEmpty)
              .toList(growable: false)
        : const <String>[];
    if (urls.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.hasBoundedWidth
              ? constraints.maxWidth
              : MediaQuery.sizeOf(context).width;
          if (urls.length == 1) {
            return HeyLaneNetworkImage(
              url: urls.single,
              width: width,
              height: (width * 9 / 16).clamp(0.0, 180.0).toDouble(),
              fit: BoxFit.contain,
              borderRadius: BorderRadius.circular(12),
            );
          }
          final columns = width < 200
              ? 1
              : width >= 420
              ? 3
              : 2;
          final tileWidth = (width - (columns - 1) * 8) / columns;
          return Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (var index = 0; index < urls.length; index++)
                HeyLaneNetworkImage(
                  key: ValueKey('$index:${urls[index]}'),
                  url: urls[index],
                  width: tileWidth,
                  height: tileWidth,
                  fit: BoxFit.contain,
                  borderRadius: BorderRadius.circular(12),
                ),
            ],
          );
        },
      ),
    );
  }
}
