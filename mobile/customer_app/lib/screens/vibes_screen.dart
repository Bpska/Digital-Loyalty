import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// VibesScreen: "Lane Vibes" connected live to /customer/vibe & Business Admin LaneVibePage.
class VibesScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;
  final bool myReviewsOnly;

  const VibesScreen({super.key, this.scrollController, this.myReviewsOnly = false});

  @override
  ConsumerState<VibesScreen> createState() => _VibesScreenState();
}

class _VibesScreenState extends ConsumerState<VibesScreen> {
  static const List<(String, IconData)> _vibeTagOptions = [
    ('Cozy Aesthetics', Icons.weekend_outlined),
    ('Great Coffee', Icons.coffee_outlined),
    ('Fast Service', Icons.bolt_outlined),
    ('Chill Music', Icons.music_note_outlined),
    ('Spotless Clean', Icons.cleaning_services_outlined),
    ('Great Value', Icons.savings_outlined),
  ];

  bool _loading = true;
  bool _loadError = false;
  int _loadRevision = 0;
  String _searchQuery = '';
  List<Map<String, dynamic>> _reviews = [];
  List<Map<String, dynamic>> _places = [];
  Map<String, String> _businessNameMap = {};

  @override
  void initState() {
    super.initState();
    _loadVibesAndPlaces();
  }

  Future<void> _loadVibesAndPlaces() async {
    final revision = ++_loadRevision;
    final userId = ref.read(sessionControllerProvider).value?.user.id;
    if (widget.myReviewsOnly && userId == null) {
      if (mounted) setState(() { _reviews = []; _places = []; _loading = false; _loadError = false; });
      return;
    }
    if (mounted) setState(() { _loading = true; _loadError = false; if (widget.myReviewsOnly) _reviews = []; });
    try {
      final results = await Future.wait<dynamic>([
        LaneChatApiClient.request('GET', widget.myReviewsOnly ? '/customer/vibe/my-reviews' : '/customer/vibe').then((response) => response.data),
        LaneChatApiClient.request('GET', '/customer/nearby-branches').then((response) => response.data)
            .catchError((Object _) => <String, dynamic>{'items': []}),
      ]);

      if (results[0] is! Map || (results[0] as Map)['reviews'] is! List) throw const FormatException();
      final vibeData = Map<String, dynamic>.from(results[0] as Map);
      final rawReviews = (vibeData['reviews'] as List?)
              ?.whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList() ??
          [];

      final nearbyData = results[1] is Map ? Map<String, dynamic>.from(results[1] as Map) : <String, dynamic>{};
      final rawPlaces = (nearbyData['items'] as List?)
              ?.whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList() ??
          [];

      final nameMap = <String, String>{};
      for (final p in rawPlaces) {
        final bid = p['businessId']?.toString() ?? '';
        final bname = p['businessName']?.toString() ?? p['branchName']?.toString() ?? '';
        if (bid.isNotEmpty && bname.isNotEmpty) {
          nameMap[bid] = bname;
        }
      }

      if (!mounted || revision != _loadRevision ||
          (widget.myReviewsOnly && ref.read(sessionControllerProvider).value?.user.id != userId)) {
        return;
      }
      setState(() {
        _reviews = rawReviews;
        _places = rawPlaces;
        _businessNameMap = nameMap;
        _loading = false;
      });
    } catch (_) {
      if (mounted && revision == _loadRevision) setState(() { _loading = false; _loadError = true; });
    }
  }

  void _openShareVibeSheet(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;

    Map<String, dynamic>? selectedPlace = _places.isNotEmpty ? _places.first : null;
    String placeSearch = '';
    int selectedRating = 5;
    final Set<String> selectedTags = {'Cozy Aesthetics'};
    var comment = '';
    bool submitting = false;
    VibePhoto? photo;
    double? photoProgress;
    String? photoError;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(modalCtx).viewInsets.bottom + 24),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: muted.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(99),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Text(context.tr('Share a Lane Vibe'), style: HeyLaneType.title2(color: text)),
                const SizedBox(height: 4),
                Text(
                  context.tr('Your vibe is sent directly to the business owner in real time.'),
                  style: HeyLaneType.caption(color: muted),
                ),
                const SizedBox(height: 16),

                // Search & Select Place
                Text(context.tr('Search Business'), style: HeyLaneType.label(color: text)),
                const SizedBox(height: 6),
                if (_places.isEmpty)
                  Text(context.tr('No nearby places found yet.'), style: HeyLaneType.caption(color: muted))
                else ...[
                  TextField(
                    onChanged: (val) => setModalState(() => placeSearch = val.trim()),
                    style: HeyLaneType.body(color: text),
                    decoration: InputDecoration(
                      hintText: context.tr('Search a café, hotel, or salon...'),
                      prefixIcon: const Icon(Icons.search_rounded, size: 20),
                      filled: true,
                      fillColor: context.heyLane.background,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide(color: context.heyLane.border),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 150),
                    child: Builder(
                      builder: (_) {
                        final matches = placeSearch.isEmpty
                            ? _places.take(6).toList()
                            : _places.where((p) {
                                final n = (p['businessName'] ?? p['branchName'] ?? '').toString().toLowerCase();
                                return n.contains(placeSearch.toLowerCase());
                              }).toList();
                        if (matches.isEmpty) {
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Text(context.tr('No matching businesses'), style: HeyLaneType.caption(color: muted)),
                          );
                        }
                        return ListView.separated(
                          shrinkWrap: true,
                          itemCount: matches.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 6),
                          itemBuilder: (_, idx) {
                            final p = matches[idx];
                            final name = p['businessName']?.toString() ?? p['branchName']?.toString() ?? context.tr('Place');
                            final selected = selectedPlace?['businessId'] == p['businessId'] && selectedPlace?['branchId'] == p['branchId'];
                            return GestureDetector(
                              onTap: () => setModalState(() => selectedPlace = p),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                decoration: BoxDecoration(
                                  color: selected ? context.heyLane.selection : context.heyLane.background,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: selected ? HeyLaneColors.emerald : context.heyLane.border,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Icon(
                                      Icons.storefront_outlined,
                                      size: 18,
                                      color: selected ? HeyLaneColors.emeraldDark : muted,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        name,
                                        style: HeyLaneType.body(color: text).copyWith(
                                          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    if (selected)
                                      const Icon(Icons.check_circle_rounded, size: 18, color: HeyLaneColors.emerald),
                                  ],
                                ),
                              ),
                            );
                          },
                        );
                      },
                    ),
                  ),
                ],

                const SizedBox(height: 16),
                // Rating stars
                Text(context.tr('Your Rating'), style: HeyLaneType.label(color: text)),
                const SizedBox(height: 6),
                Row(
                  children: List.generate(5, (idx) {
                    final star = idx + 1;
                    final filled = star <= selectedRating;
                    return IconButton(
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(minWidth: 40, minHeight: 40),
                      onPressed: () => setModalState(() => selectedRating = star),
                      icon: Icon(
                        filled ? Icons.star_rounded : Icons.star_outline_rounded,
                        size: 34,
                        color: filled ? HeyLaneColors.gold : muted,
                      ),
                    );
                  }),
                ),

                const SizedBox(height: 12),
                // Vibe Tags
                Text(context.tr('Vibe Tags'), style: HeyLaneType.label(color: text)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _vibeTagOptions.map((opt) {
                    final tag = opt.$1;
                    final icon = opt.$2;
                    final active = selectedTags.contains(tag);
                    return GestureDetector(
                      onTap: () {
                        setModalState(() {
                          if (active) {
                            selectedTags.remove(tag);
                          } else {
                            selectedTags.add(tag);
                          }
                        });
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                        decoration: BoxDecoration(
                          color: active ? HeyLaneColors.emerald : (context.heyLane.background),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: active ? HeyLaneColors.emerald : (context.heyLane.border),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(icon, size: 15, color: active ? Colors.white : text),
                            const SizedBox(width: 6),
                            Text(
                              context.tr(tag),
                              style: HeyLaneType.caption(color: active ? Colors.white : text).copyWith(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                ),

                const SizedBox(height: 16),
                TextField(
                  onChanged: (value) => comment = value,
                  maxLines: 3,
                  style: HeyLaneType.body(color: text),
                  decoration:  InputDecoration(
                    hintText: context.tr('Share what you loved about the ambience, food, or service...'),
                  ),
                ),

                const SizedBox(height: 14),
                VibePhotoField(
                  photo: photo,
                  submitting: submitting,
                  progress: photoProgress,
                  error: photoError,
                  onChanged: (value) => setModalState(() {
                    photo = value;
                    photoError = null;
                  }),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HeyLaneColors.emerald,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: submitting || selectedPlace == null
                        ? null
                        : () async {
                            setModalState(() {
                              submitting = true;
                              photoProgress = null;
                              photoError = null;
                            });
                            try {
                              final user = ref.read(sessionControllerProvider).asData?.value?.user;
                              final bizId = selectedPlace?['businessId']?.toString() ?? '';
                              final branchId = selectedPlace?['branchId']?.toString() ?? '';
                              await LaneChatApiClient.request(
                                'POST',
                                user == null ? '/customer/vibe/reviews' : '/customer/vibe/my-reviews',
                                onSendProgress: photo == null ? null : (sent, total) {
                                  if (modalCtx.mounted && total > 0) {
                                    setModalState(() => photoProgress = sent / total);
                                  }
                                },
                                data: {
                                  if (photo != null) 'image': photo!.dataUrl,
                                  if (bizId.isNotEmpty) 'businessId': bizId,
                                  if (branchId.isNotEmpty) 'branchId': branchId,
                                  if (user?.name != null && user!.name.isNotEmpty) 'guestName': user.name,
                                  'rating': selectedRating,
                                  if (selectedTags.isNotEmpty) 'vibeTags': selectedTags.toList(),
                                  if (comment.trim().isNotEmpty) 'comment': comment.trim(),
                                },
                              );
                              if (mounted) ref.invalidate(circlePicksProvider);
                              if (ctx.mounted) Navigator.pop(ctx);
                              await _loadVibesAndPlaces();
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                   SnackBar(
                                    backgroundColor: HeyLaneColors.emerald,
                                    content: Text(context.tr('Your Lane Vibe has been shared!')),
                                  ),
                                );
                              }
                            } catch (_) {
                              if (modalCtx.mounted) {
                                setModalState(() {
                                  submitting = false;
                                  if (photo != null) {
                                    photoError = 'Could not submit this photo. Try again or remove it.';
                                  }
                                });
                              }
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                   SnackBar(content: Text(context.tr('Could not share vibe. Please try again.'))),
                                );
                              }
                            }
                          },
                    child: Text(submitting ? context.tr('Submitting...') : context.tr('Submit your vibe')),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final userId = ref.watch(sessionControllerProvider.select((state) => state.value?.user.id));
    ref.listen(sessionControllerProvider.select((state) => state.value?.user.id), (previous, next) {
      if (widget.myReviewsOnly && previous != next) _loadVibesAndPlaces();
    });
    final signedOut = widget.myReviewsOnly && userId == null;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bgColor = context.heyLane.background;
    final cardColor = context.heyLane.surface;
    final borderColor = context.heyLane.border;
    final textColor = context.heyLane.text;
    final mutedColor = context.heyLane.muted;

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          color: HeyLaneColors.emerald,
          onRefresh: _loadVibesAndPlaces,
          child: ListView(
            controller: widget.scrollController,
            physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              14,
              HeyLaneSpacing.screenMargin,
              HeyLaneSpacing.contentBottomPadding,
            ),
            children: [
              // Header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  if (widget.myReviewsOnly)
                    IconButton(tooltip: context.tr('Back'), onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.arrow_back)),
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(context.tr(widget.myReviewsOnly ? 'My Reviews' : 'Lane Vibes'), style: HeyLaneType.title1(color: textColor)),
                      const SizedBox(height: 2),
                      Text(
                        context.tr(widget.myReviewsOnly ? 'Your submitted Lane Vibes' : 'Live community vibes synced with local businesses'),
                        style: HeyLaneType.caption(color: mutedColor),
                      ),
                    ],
                  )),
                  if (!signedOut)
                  GestureDetector(
                    onTap: () => _openShareVibeSheet(context, isDark),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.emerald,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child:  Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.add_rounded, size: 16, color: Colors.white),
                          SizedBox(width: 4),
                          Text(
                            context.tr('Share'),
                            style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 14),
              TextField(
                onChanged: (v) => setState(() => _searchQuery = v.trim().toLowerCase()),
                style: HeyLaneType.body(color: textColor),
                decoration: InputDecoration(
                  hintText: context.tr('Search business to see Lane Vibe details...'),
                  prefixIcon: const Icon(Icons.search_rounded, size: 20),
                  filled: true,
                  fillColor: cardColor,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: borderColor),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: borderColor),
                  ),
                ),
              ),
              const SizedBox(height: 16),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 64),
                  child: Center(child: CircularProgressIndicator(color: HeyLaneColors.emerald)),
                )
              else if (_loadError)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 48),
                  child: Column(children: [
                    Text(context.tr('Could not load reviews. Please try again.')),
                    TextButton(onPressed: _loadVibesAndPlaces, child: Text(context.tr('Retry'))),
                  ]),
                )
              else if (_reviews.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 48),
                  child: Column(
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(
                          color: cardColor,
                          shape: BoxShape.circle,
                          border: Border.all(color: borderColor),
                        ),
                        child: Center(
                          child: HeyLaneIcon(HeyLaneIconName.uiCircle, size: 28, color: mutedColor),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(context.tr(signedOut ? 'Sign in to see your reviews.' : widget.myReviewsOnly ? 'No reviews yet' : 'No vibes yet'), style: HeyLaneType.title3(color: textColor)),
                      const SizedBox(height: 8),
                      Text(
                        context.tr(widget.myReviewsOnly ? 'Your submitted reviews will appear here.' : 'Be the first to share an ambience note or rating about a place.'),
                        style: HeyLaneType.body(color: mutedColor),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 20),
                      if (!signedOut) HeyLaneButton.primary(
                        label: context.tr('Share a vibe'),
                        onPressed: () => _openShareVibeSheet(context, isDark),
                      ),
                    ],
                  ),
                )
              else ...() {
                final filteredReviews = _searchQuery.isEmpty
                    ? _reviews
                    : _reviews.where((rev) {
                        final bizId = rev['businessId']?.toString() ?? '';
                        final bizName = (rev['businessName']?.toString() ?? _businessNameMap[bizId] ?? '').toLowerCase();
                        final comment = (rev['comment'] ?? '').toString().toLowerCase();
                        final guest = (rev['guestName'] ?? '').toString().toLowerCase();
                        return bizName.contains(_searchQuery) ||
                            comment.contains(_searchQuery) ||
                            guest.contains(_searchQuery);
                      }).toList();
                if (filteredReviews.isEmpty) {
                  return [
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 36),
                      child: Center(
                        child: Text(
                          context.tr('No matching vibes found'),
                          style: HeyLaneType.body(color: mutedColor),
                        ),
                      ),
                    ),
                  ];
                }
                return filteredReviews.map((rev) {
                  final guestName = rev['guestName']?.toString() ?? context.tr('Verified Guest');
                  final rating = (rev['rating'] as num?)?.toInt() ?? 5;
                  final createdAt = DateTime.tryParse(rev['createdAt']?.toString() ?? '');
                  final date = createdAt == null ? rev['date']?.toString() ?? context.tr('Recently')
                      : MaterialLocalizations.of(context).formatMediumDate(createdAt.toLocal());
                  final comment = rev['comment']?.toString() ?? '';
                  final bizId = rev['businessId']?.toString() ?? '';
                  final bizName = rev['businessName']?.toString() ?? _businessNameMap[bizId] ?? '';
                  final tags = (rev['vibeTags'] as List?)?.map((e) => e.toString()).where((s) => s.isNotEmpty).toList() ?? [];
                  final reply = rev['reply']?.toString();
                  final repliedBy = rev['repliedBy']?.toString() ?? context.tr('Business Owner');

                  return Container(
                    margin: const EdgeInsets.only(bottom: 14),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: cardColor,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: borderColor),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    guestName,
                                    style: HeyLaneType.body(color: textColor).copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  if (bizName.isNotEmpty)
                                    Text(
                                      '$bizName · $date',
                                      style: HeyLaneType.caption(color: mutedColor),
                                    )
                                  else
                                    Text(date, style: HeyLaneType.caption(color: mutedColor)),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: HeyLaneColors.emerald.withValues(alpha: 0.14),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.star_rounded, size: 15, color: HeyLaneColors.emerald),
                                  const SizedBox(width: 3),
                                  Text(
                                    '$rating.0',
                                    style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w800),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        if (comment.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          Text(comment, style: HeyLaneType.body(color: textColor)),
                        ],
                        VibeReviewPhoto(photos: rev['photos']),
                        if (tags.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: tags
                                .map(
                                  (t) => Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: context.heyLane.background,
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(color: borderColor),
                                    ),
                                    child: Text(t, style: HeyLaneType.caption(color: mutedColor)),
                                  ),
                                )
                                .toList(),
                          ),
                        ],
                        if (reply != null && reply.trim().isNotEmpty) ...[
                          const SizedBox(height: 12),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emerald.withValues(alpha: 0.08),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: HeyLaneColors.emerald.withValues(alpha: 0.25)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  context.tr("Reply from {0}", {'0': repliedBy}),
                                  style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w700),
                                ),
                                const SizedBox(height: 4),
                                Text(reply, style: HeyLaneType.caption(color: textColor)),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  );
                }).toList();
              }(),
            ],
          ),
        ),
      ),
    );
  }
}
