import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class VibePhoto {
  const VibePhoto(this.bytes, this.mime);

  final Uint8List bytes;
  final String mime;

  String get dataUrl => 'data:image/$mime;base64,${base64Encode(bytes)}';
}

class VibePhotoField extends StatefulWidget {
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
  State<VibePhotoField> createState() => _VibePhotoFieldState();
}

class _VibePhotoFieldState extends State<VibePhotoField> {
  bool _picking = false;
  String? _error;

  Future<void> _pick() async {
    setState(() {
      _picking = true;
      _error = null;
    });
    try {
      final image = await ImagePicker().pickImage(
        source: ImageSource.gallery,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 80,
      );
      if (image == null || !mounted) return;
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
      if (mounted) widget.onChanged(VibePhoto(bytes, mime));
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
            onPressed: _picking || widget.submitting ? null : _pick,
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
          TextButton.icon(
            onPressed: widget.submitting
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
    final url = values is List
        ? values
              .whereType<String>()
              .where((value) => value.trim().isNotEmpty)
              .firstOrNull
        : null;
    if (url == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: HeyLaneNetworkImage(
        url: url,
        width: double.infinity,
        height: 200,
        fit: BoxFit.contain,
        borderRadius: BorderRadius.circular(14),
      ),
    );
  }
}
