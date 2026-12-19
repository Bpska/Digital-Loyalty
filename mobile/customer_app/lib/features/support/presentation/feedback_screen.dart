import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:uuid/uuid.dart';

class FeedbackScreen extends ConsumerStatefulWidget {
  const FeedbackScreen({super.key});

  @override
  ConsumerState<FeedbackScreen> createState() => _FeedbackScreenState();
}

class _FeedbackScreenState extends ConsumerState<FeedbackScreen> {
  static const _maxPhotos = 3;
  static const _maxPhotoBytes = 2 * 1024 * 1024;

  final _formKey = GlobalKey<FormState>();
  final _message = TextEditingController();
  final _photos = <VibePhoto>[];
  FeedbackCategory _category = FeedbackCategory.feedback;
  String? _submissionId;
  String? _error;
  String? _ticketNumber;
  bool _picking = false;
  bool _sending = false;

  @override
  void dispose() {
    _message.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto() async {
    if (_sending || _picking || _photos.length >= _maxPhotos) return;
    setState(() {
      _picking = true;
      _error = null;
    });
    try {
      final photo = await ref
          .read(vibePhotoPickerProvider)
          .pick(ImageSource.gallery);
      if (!mounted || photo == null) return;
      if (photo.bytes.length > _maxPhotoBytes) throw const FormatException();
      setState(() {
        _photos.add(photo);
        _submissionId = null;
      });
    } on FormatException {
      if (!mounted) return;
      setState(() => _error = 'Choose a JPEG, PNG or WebP photo up to 2 MB.');
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Could not open your photos. Please try again.');
    } finally {
      if (mounted) setState(() => _picking = false);
    }
  }

  Future<void> _send() async {
    if (_picking || _sending || !_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _sending = true;
      _error = null;
      _ticketNumber = null;
    });
    try {
      final ticketNumber = await ref
          .read(supportRepositoryProvider)
          .sendFeedback(
            submissionId: _submissionId ??= const Uuid().v4(),
            category: _category,
            message: _message.text.trim(),
            photos: [for (final photo in _photos) photo.dataUrl],
          );
      if (!mounted) return;
      _message.clear();
      setState(() {
        _photos.clear();
        _submissionId = null;
        _ticketNumber = ticketNumber;
      });
      ref.invalidate(feedbackHistoryProvider);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Could not send your message. Please try again.');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    final history = ref.watch(feedbackHistoryProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.tr('Feedback & Suggestions'))),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          children: [
            Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    context.tr(
                      'Send feedback or an idea directly to the HeyLane team.',
                    ),
                    style: HeyLaneType.body(color: appearance.secondaryText),
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final category in FeedbackCategory.values)
                        ChoiceChip(
                          label: Text(
                            context.tr(
                              category == FeedbackCategory.feedback
                                  ? 'Feedback'
                                  : 'Suggestion',
                            ),
                          ),
                          selected: _category == category,
                          onSelected: _sending
                              ? null
                              : (_) => setState(() {
                                  _category = category;
                                  _submissionId = null;
                                }),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _message,
                    enabled: !_sending,
                    textCapitalization: TextCapitalization.sentences,
                    minLines: 4,
                    maxLines: 7,
                    maxLength: 2000,
                    decoration: InputDecoration(
                      labelText: context.tr('Your message'),
                      alignLabelWithHint: true,
                    ),
                    onChanged: (_) => _submissionId = null,
                    validator: (value) => value == null || value.trim().isEmpty
                        ? context.tr('Enter a message before sending.')
                        : null,
                  ),
                  if (_photos.isNotEmpty) ...[
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (var index = 0; index < _photos.length; index++)
                          Stack(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(12),
                                child: Image.memory(
                                  _photos[index].bytes,
                                  width: 88,
                                  height: 88,
                                  cacheWidth: 180,
                                  fit: BoxFit.cover,
                                ),
                              ),
                              Positioned(
                                top: 0,
                                right: 0,
                                child: IconButton(
                                  tooltip: context.tr('Remove photo'),
                                  style: IconButton.styleFrom(
                                    backgroundColor: appearance.surface,
                                    foregroundColor: appearance.text,
                                  ),
                                  onPressed: _sending
                                      ? null
                                      : () => setState(() {
                                          _photos.removeAt(index);
                                          _submissionId = null;
                                        }),
                                  icon: const Icon(Icons.close, size: 18),
                                ),
                              ),
                            ],
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: OutlinedButton.icon(
                      onPressed:
                          _sending || _picking || _photos.length >= _maxPhotos
                          ? null
                          : _pickPhoto,
                      icon: const Icon(Icons.add_photo_alternate_outlined),
                      label: Text(context.tr('Add photo')),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    context.tr('Optional. Up to 3 photos, 2 MB each.'),
                    style: HeyLaneType.bodyS(color: appearance.muted),
                  ),
                  const SizedBox(height: 16),
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(
                        context.tr(_error!),
                        style: HeyLaneType.body(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  FilledButton.icon(
                    onPressed: _sending || _picking ? null : _send,
                    icon: _sending
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.send_outlined),
                    label: Text(
                      context.tr(_sending ? 'Sending…' : 'Send message'),
                    ),
                  ),
                  if (_ticketNumber != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 12),
                      child: Semantics(
                        liveRegion: true,
                        child: Text(
                          context.tr('Message sent. Reference {0}.', {
                            '0': _ticketNumber!,
                          }),
                          style: HeyLaneType.body(color: appearance.accent),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: Text(
                    context.tr('Sent feedback'),
                    style: HeyLaneType.title3(color: appearance.text),
                  ),
                ),
                IconButton(
                  tooltip: context.tr('Refresh messages'),
                  onPressed: history.isLoading
                      ? null
                      : () => ref.invalidate(feedbackHistoryProvider),
                  icon: const Icon(Icons.refresh),
                ),
              ],
            ),
            history.when(
              loading: () => const LinearProgressIndicator(),
              error: (_, _) =>
                  Text(context.tr('Could not load your messages.')),
              data: (threads) => threads.isEmpty
                  ? Text(
                      context.tr('Your messages and replies will appear here.'),
                    )
                  : const SizedBox.shrink(),
            ),
            for (final thread in history.value ?? const <FeedbackThread>[])
              Card(
                child: ExpansionTile(
                  key: PageStorageKey(thread.id),
                  title: Text(
                    thread.subject,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  subtitle: Text(
                    [
                      thread.ticketNumber,
                      if (thread.photoCount > 0)
                        context.tr(
                          thread.photoCount == 1 ? '1 photo' : '{0} photos',
                          {'0': thread.photoCount.toString()},
                        ),
                      if (thread.status == 'RESOLVED') context.tr('Resolved'),
                    ].join(' · '),
                  ),
                  expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
                  childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                  children: [
                    for (final message in thread.messages)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              context.tr(
                                message.fromSupport ? 'HeyLane Support' : 'You',
                              ),
                              style: HeyLaneType.label(
                                color: appearance.accent,
                              ),
                            ),
                            Text(message.body),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
