import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:share_plus/share_plus.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

/// VibesScreen: "Lane Vibes" connected live to /customer/vibe & Business Admin LaneVibePage.
class VibesScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;
  final bool myReviewsOnly;

  const VibesScreen({
    super.key,
    this.scrollController,
    this.myReviewsOnly = false,
  });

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
  bool _showSearch = false;
  String _category = 'For You';
  String? _city;
  final _reactions = <String, Map<String, dynamic>>{};
  final _changingReactions = <String>{};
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
      if (mounted) {
        setState(() {
          _reviews = [];
          _places = [];
          _loading = false;
          _loadError = false;
        });
      }
      return;
    }
    if (mounted) {
      setState(() {
        _loading = true;
        _loadError = false;
        if (widget.myReviewsOnly) _reviews = [];
      });
    }
    try {
      final reactions = userId == null || widget.myReviewsOnly
          ? Future<dynamic>.value(const [])
          : LaneChatApiClient.request('GET', '/customer/vibe/reactions')
                .then((response) => response.data)
                .catchError((Object _) => const <dynamic>[]);
      final results = await Future.wait<dynamic>([
        LaneChatApiClient.request(
          'GET',
          widget.myReviewsOnly ? '/customer/vibe/my-reviews' : '/customer/vibe',
        ).then((response) => response.data),
        LaneChatApiClient.request('GET', '/customer/nearby-branches')
            .then((response) => response.data)
            .catchError((Object _) => <String, dynamic>{'items': []}),
        reactions,
      ]);

      if (results[0] is! Map || (results[0] as Map)['reviews'] is! List) {
        throw const FormatException();
      }
      final vibeData = Map<String, dynamic>.from(results[0] as Map);
      final rawReviews =
          (vibeData['reviews'] as List?)
              ?.whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList() ??
          [];

      final nearbyData = results[1] is Map
          ? Map<String, dynamic>.from(results[1] as Map)
          : <String, dynamic>{};
      final rawPlaces =
          (nearbyData['items'] as List?)
              ?.whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList() ??
          [];

      final nameMap = <String, String>{};
      for (final p in rawPlaces) {
        final bid = p['businessId']?.toString() ?? '';
        final bname =
            p['businessName']?.toString() ?? p['branchName']?.toString() ?? '';
        if (bid.isNotEmpty && bname.isNotEmpty) {
          nameMap[bid] = bname;
        }
      }

      if (!mounted ||
          revision != _loadRevision ||
          ref.read(sessionControllerProvider).value?.user.id != userId) {
        return;
      }
      setState(() {
        _reviews = rawReviews;
        _places = rawPlaces;
        _businessNameMap = nameMap;
        final rows = results[2];
        _reactions.clear();
        if (rows is List) {
          for (final row in rows.whereType<Map>()) {
            final id = row['reviewId']?.toString();
            if (id != null) _reactions[id] = Map<String, dynamic>.from(row);
          }
        }
        _loading = false;
      });
    } catch (_) {
      if (mounted && revision == _loadRevision) {
        setState(() {
          _loading = false;
          _loadError = true;
        });
      }
    }
  }

  void _openShareVibeSheet(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;

    Map<String, dynamic>? selectedPlace = _places.isNotEmpty
        ? _places.first
        : null;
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
      useSafeArea: true,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            16,
            20,
            MediaQuery.of(modalCtx).viewInsets.bottom + 24,
          ),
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
                Text(
                  context.tr('Share a Lane Vibe'),
                  style: HeyLaneType.title2(color: text),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr(
                    'Your vibe is sent directly to the business owner in real time.',
                  ),
                  style: HeyLaneType.caption(color: muted),
                ),
                const SizedBox(height: 16),

                // Search & Select Place
                Text(
                  context.tr('Search Business'),
                  style: HeyLaneType.label(color: text),
                ),
                const SizedBox(height: 6),
                if (_places.isEmpty)
                  Text(
                    context.tr('No nearby places found yet.'),
                    style: HeyLaneType.caption(color: muted),
                  )
                else ...[
                  TextField(
                    onChanged: (val) =>
                        setModalState(() => placeSearch = val.trim()),
                    style: HeyLaneType.body(color: text),
                    decoration: InputDecoration(
                      hintText: context.tr('Search a café, hotel, or salon...'),
                      prefixIcon: const Icon(Icons.search_rounded, size: 20),
                      filled: true,
                      fillColor: context.heyLane.background,
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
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
                                final n =
                                    (p['businessName'] ?? p['branchName'] ?? '')
                                        .toString()
                                        .toLowerCase();
                                return n.contains(placeSearch.toLowerCase());
                              }).toList();
                        if (matches.isEmpty) {
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Text(
                              context.tr('No matching businesses'),
                              style: HeyLaneType.caption(color: muted),
                            ),
                          );
                        }
                        return ListView.separated(
                          shrinkWrap: true,
                          itemCount: matches.length,
                          separatorBuilder: (_, __) =>
                              const SizedBox(height: 6),
                          itemBuilder: (_, idx) {
                            final p = matches[idx];
                            final name =
                                p['businessName']?.toString() ??
                                p['branchName']?.toString() ??
                                context.tr('Place');
                            final selected =
                                selectedPlace?['businessId'] ==
                                    p['businessId'] &&
                                selectedPlace?['branchId'] == p['branchId'];
                            return GestureDetector(
                              onTap: () =>
                                  setModalState(() => selectedPlace = p),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                  vertical: 10,
                                ),
                                decoration: BoxDecoration(
                                  color: selected
                                      ? context.heyLane.selection
                                      : context.heyLane.background,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: selected
                                        ? HeyLaneColors.emerald
                                        : context.heyLane.border,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Icon(
                                      Icons.storefront_outlined,
                                      size: 18,
                                      color: selected
                                          ? HeyLaneColors.emeraldDark
                                          : muted,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        name,
                                        style: HeyLaneType.body(color: text)
                                            .copyWith(
                                              fontWeight: selected
                                                  ? FontWeight.w700
                                                  : FontWeight.w500,
                                            ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    if (selected)
                                      const Icon(
                                        Icons.check_circle_rounded,
                                        size: 18,
                                        color: HeyLaneColors.emerald,
                                      ),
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
                Text(
                  context.tr('Your Rating'),
                  style: HeyLaneType.label(color: text),
                ),
                const SizedBox(height: 6),
                Row(
                  children: List.generate(5, (idx) {
                    final star = idx + 1;
                    final filled = star <= selectedRating;
                    return IconButton(
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(
                        minWidth: 40,
                        minHeight: 40,
                      ),
                      onPressed: () =>
                          setModalState(() => selectedRating = star),
                      icon: Icon(
                        filled
                            ? Icons.star_rounded
                            : Icons.star_outline_rounded,
                        size: 34,
                        color: filled ? HeyLaneColors.gold : muted,
                      ),
                    );
                  }),
                ),

                const SizedBox(height: 12),
                // Vibe Tags
                Text(
                  context.tr('Vibe Tags'),
                  style: HeyLaneType.label(color: text),
                ),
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
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 7,
                        ),
                        decoration: BoxDecoration(
                          color: active
                              ? HeyLaneColors.emerald
                              : (context.heyLane.background),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: active
                                ? HeyLaneColors.emerald
                                : (context.heyLane.border),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              icon,
                              size: 15,
                              color: active ? Colors.white : text,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              context.tr(tag),
                              style: HeyLaneType.caption(
                                color: active ? Colors.white : text,
                              ).copyWith(fontWeight: FontWeight.w600),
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
                  decoration: InputDecoration(
                    hintText: context.tr(
                      'Share what you loved about the ambience, food, or service...',
                    ),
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
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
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
                              final user = ref
                                  .read(sessionControllerProvider)
                                  .asData
                                  ?.value
                                  ?.user;
                              final bizId =
                                  selectedPlace?['businessId']?.toString() ??
                                  '';
                              final branchId =
                                  selectedPlace?['branchId']?.toString() ?? '';
                              await LaneChatApiClient.request(
                                'POST',
                                user == null
                                    ? '/customer/vibe/reviews'
                                    : '/customer/vibe/my-reviews',
                                onSendProgress: photo == null
                                    ? null
                                    : (sent, total) {
                                        if (modalCtx.mounted && total > 0) {
                                          setModalState(
                                            () => photoProgress = sent / total,
                                          );
                                        }
                                      },
                                data: {
                                  if (photo != null) 'image': photo!.dataUrl,
                                  if (bizId.isNotEmpty) 'businessId': bizId,
                                  if (branchId.isNotEmpty) 'branchId': branchId,
                                  if (user?.name != null &&
                                      user!.name.isNotEmpty)
                                    'guestName': user.name,
                                  'rating': selectedRating,
                                  if (selectedTags.isNotEmpty)
                                    'vibeTags': selectedTags.toList(),
                                  if (comment.trim().isNotEmpty)
                                    'comment': comment.trim(),
                                },
                              );
                              if (mounted) ref.invalidate(circlePicksProvider);
                              if (ctx.mounted) Navigator.pop(ctx);
                              await _loadVibesAndPlaces();
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: HeyLaneColors.emerald,
                                    content: Text(
                                      context.tr(
                                        'Your Lane Vibe has been shared!',
                                      ),
                                    ),
                                  ),
                                );
                              }
                            } catch (_) {
                              if (modalCtx.mounted) {
                                setModalState(() {
                                  submitting = false;
                                  if (photo != null) {
                                    photoError =
                                        'Could not submit this photo. Try again or remove it.';
                                  }
                                });
                              }
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      context.tr(
                                        'Could not share vibe. Please try again.',
                                      ),
                                    ),
                                  ),
                                );
                              }
                            }
                          },
                    child: Text(
                      submitting
                          ? context.tr('Submitting...')
                          : context.tr('Submit your vibe'),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static const _filters = [
    ('For You', Icons.home_outlined),
    ('Stays', Icons.bed_outlined),
    ('Food', Icons.restaurant_outlined),
    ('Events', Icons.event_outlined),
    ('Experiences', Icons.auto_awesome_outlined),
  ];

  String _business(Map<String, dynamic> review) =>
      (review['businessName'] ??
              _businessNameMap[review['businessId']?.toString()] ??
              '')
          .toString();

  Map<String, dynamic>? _place(Map<String, dynamic> review) {
    final branchId = review['branchId']?.toString();
    return _places
            .where((place) => branchId != null && place['id'] == branchId)
            .firstOrNull ??
        _places
            .where((place) => place['businessId'] == review['businessId'])
            .firstOrNull;
  }

  String _categoryFor(Map<String, dynamic> review) {
    final raw =
        (review['businessCategory'] ?? _place(review)?['category'] ?? '')
            .toString()
            .toUpperCase();
    if (raw.contains('HOTEL') || raw.contains('STAY') || raw.contains('RESORT')) {
      return 'Stays';
    }
    if (raw.contains('CAFE') ||
        raw.contains('RESTAURANT') ||
        raw.contains('FOOD') ||
        raw.contains('DINING')) {
      return 'Food';
    }
    if (raw.contains('EVENT')) return 'Events';
    return 'Experiences';
  }

  String _cityFor(Map<String, dynamic> review) =>
      (review['city'] ?? _place(review)?['city'] ?? '').toString().trim();

  List<String> _photos(Map<String, dynamic> review) {
    final raw = review['photos'];
    return raw is List
        ? raw.whereType<String>().where((url) => url.trim().isNotEmpty).toList()
        : const [];
  }

  String _dateLabel(Map<String, dynamic> review) {
    final created = DateTime.tryParse(
      review['createdAt']?.toString() ?? '',
    )?.toLocal();
    if (created == null) {
      return review['date']?.toString() ?? context.tr('Recently');
    }
    final elapsed = DateTime.now().difference(created);
    if (elapsed.inMinutes < 1) return context.tr('Just now');
    if (elapsed.inHours < 1) return '${elapsed.inMinutes}m ago';
    if (elapsed.inDays < 1) return '${elapsed.inHours}h ago';
    return MaterialLocalizations.of(context).formatMediumDate(created);
  }

  void _notice(String message) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(context.tr(message))));
  }

  Future<void> _toggleReaction(
    Map<String, dynamic> review,
    String action,
  ) async {
    final userId = ref.read(sessionControllerProvider).value?.user.id;
    if (userId == null) {
      _notice('Sign in to react to a vibe.');
      return;
    }
    final id = review['id']?.toString() ?? '';
    if (id.isEmpty || !_changingReactions.add(id)) return;
    setState(() {});
    final selected = _reactions[id]?[action] == true;
    try {
      final response = await LaneChatApiClient.request(
        'PATCH',
        '/customer/vibe/reviews/${Uri.encodeComponent(id)}/reaction',
        data: {action: !selected},
      );
      if (response.data is! Map) throw const FormatException();
      if (!mounted ||
          ref.read(sessionControllerProvider).value?.user.id != userId) {
        return;
      }
      final result = response.data as Map;
      setState(() {
        _reactions[id] = {...?_reactions[id], action: result[action] == true};
        final row = _reviews.where((item) => item['id'] == id).firstOrNull;
        if (row != null && result['likeCount'] is num) {
          row['likeCount'] = result['likeCount'];
        }
      });
    } catch (_) {
      if (mounted) _notice('Could not update this vibe. Please try again.');
    } finally {
      if (mounted) setState(() => _changingReactions.remove(id));
    }
  }

  void _showComments(Map<String, dynamic> review, bool signedIn) {
    final id = review['id']?.toString() ?? '';
    if (id.isEmpty) return;
    showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => _VibeComments(
        id: id,
        signedIn: signedIn,
        onCountChanged: (count) {
          if (!mounted) return;
          final row = _reviews.where((item) => item['id'] == id).firstOrNull;
          if (row != null) setState(() => row['commentCount'] = count);
        },
      ),
    );
  }

  void _openPlace(Map<String, dynamic> review) {
    final businessId = review['businessId']?.toString() ?? '';
    if (businessId.isEmpty) return;
    final place = _place(review);
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => PlacePageScreen(
          businessId: businessId,
          branchId: (review['branchId'] ?? place?['id'])?.toString(),
          placeName: _business(review),
          businessType: (review['businessCategory'] ?? place?['category'])
              ?.toString(),
          address: place?['address']?.toString(),
        ),
      ),
    );
  }

  void _openPhotos(List<String> urls, String name, int index) {
    Navigator.of(context, rootNavigator: true).push<void>(
      MaterialPageRoute(
        builder: (_) => PlaceMediaGalleryScreen(
          placeName: name,
          initialIndex: index,
          media: [
            for (final url in urls) {'url': url, 'type': 'IMAGE'},
          ],
        ),
      ),
    );
  }

  Widget _photoCollage(List<String> urls, String name) {
    if (urls.isEmpty) return const SizedBox.shrink();
    Widget tile(int index, {bool showMore = false}) => GestureDetector(
      onTap: () => _openPhotos(urls, name, index),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Stack(
          fit: StackFit.expand,
          children: [
            HeyLaneNetworkImage(url: urls[index], fit: BoxFit.cover),
            if (showMore)
              Positioned(
                bottom: 7,
                right: 7,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.7),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '+${urls.length - 3}',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: AspectRatio(
        aspectRatio: urls.length == 1 ? 1.7 : 2.15,
        child: urls.length == 1
            ? tile(0)
            : Row(
                children: [
                  Expanded(flex: 7, child: tile(0)),
                  const SizedBox(width: 4),
                  Expanded(
                    flex: 3,
                    child: urls.length == 2
                        ? tile(1)
                        : Column(
                            children: [
                              Expanded(child: tile(1)),
                              const SizedBox(height: 4),
                              Expanded(
                                child: tile(2, showMore: urls.length > 3),
                              ),
                            ],
                          ),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _reviewCard(Map<String, dynamic> review, bool signedIn) {
    final appearance = context.heyLane;
    final name = review['guestName']?.toString() ?? context.tr('Guest');
    final business = _business(review);
    final city = _cityFor(review);
    final comment = review['comment']?.toString().trim() ?? '';
    final reply = review['reply']?.toString().trim() ?? '';
    final id = review['id']?.toString() ?? '';
    final liked = _reactions[id]?['liked'] == true;
    final saved = _reactions[id]?['saved'] == true;
    final busy = _changingReactions.contains(id);
    final photos = _photos(review);
    final rating = review['rating'];
    return Card(
      color: appearance.surface,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(17),
        side: BorderSide(color: appearance.border.withValues(alpha: .5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(13),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                HeyLaneAvatar(
                  name: name,
                  imageUrl: review['guestAvatar']?.toString(),
                  size: 43,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        style: HeyLaneType.bodyL(
                          color: appearance.text,
                        ).copyWith(fontWeight: FontWeight.w800),
                      ),
                      Text(
                        [
                          if (city.isNotEmpty) city,
                          _dateLabel(review),
                        ].join(' · '),
                        style: HeyLaneType.bodyS(color: appearance.muted),
                      ),
                    ],
                  ),
                ),
                if (rating is num)
                  Text(
                    rating.toStringAsFixed(1),
                    style: HeyLaneType.label(color: appearance.accent),
                  ),
              ],
            ),
            if (comment.isNotEmpty) ...[
              const SizedBox(height: 9),
              Text(comment, style: HeyLaneType.body(color: appearance.text)),
            ],
            if (widget.myReviewsOnly)
              VibeReviewPhoto(photos: review['photos'])
            else
              _photoCollage(photos, business.isEmpty ? name : business),
            if (business.isNotEmpty) ...[
              const SizedBox(height: 6),
              ActionChip(
                avatar: Icon(
                  _categoryFor(review) == 'Stays'
                      ? Icons.bed_outlined
                      : Icons.place_outlined,
                  size: 17,
                ),
                backgroundColor: appearance.selection,
                label: Text(
                  business,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                onPressed: review['businessId'] == null
                    ? null
                    : () => _openPlace(review),
              ),
            ],
            if (reply.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                context.tr('Reply from {0}', {
                  '0':
                      review['repliedBy']?.toString() ??
                      context.tr('Business Owner'),
                }),
                style: HeyLaneType.label(color: appearance.accent),
              ),
              Text(
                reply,
                style: HeyLaneType.bodyS(color: appearance.secondaryText),
              ),
            ],
            if (!widget.myReviewsOnly && id.isNotEmpty)
              Row(
                children: [
                  IconButton(
                    tooltip: context.tr(liked ? 'Unlike' : 'Like'),
                    onPressed: busy
                        ? null
                        : () => _toggleReaction(review, 'liked'),
                    icon: Icon(
                      liked ? Icons.favorite : Icons.favorite_border,
                      color: liked ? appearance.accent : null,
                    ),
                  ),
                  if (review['likeCount'] != null)
                    Text('${review['likeCount']}'),
                  IconButton(
                    tooltip: context.tr('Comments'),
                    onPressed: () => _showComments(review, signedIn),
                    icon: const Icon(Icons.chat_bubble_outline, size: 21),
                  ),
                  if (review['commentCount'] != null)
                    Text('${review['commentCount']}'),
                  IconButton(
                    tooltip: context.tr('Share vibe'),
                    onPressed: () => SharePlus.instance.share(
                      ShareParams(
                        text: [
                          name,
                          comment,
                          business,
                        ].where((value) => value.isNotEmpty).join('\n'),
                      ),
                    ),
                    icon: const Icon(Icons.send_outlined, size: 21),
                  ),
                  const Spacer(),
                  IconButton(
                    tooltip: context.tr(
                      saved ? 'Remove saved vibe' : 'Save vibe',
                    ),
                    onPressed: busy
                        ? null
                        : () => _toggleReaction(review, 'saved'),
                    icon: Icon(
                      saved ? Icons.bookmark : Icons.bookmark_border,
                      color: saved ? appearance.accent : null,
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }

  Widget _topicRail(bool isDark) {
    final cities = <String, String?>{};
    final categories = <String, String?>{};
    for (final review in _reviews) {
      final photo = _photos(review).firstOrNull;
      final city = _cityFor(review);
      if (city.isNotEmpty && (cities[city] == null)) cities[city] = photo;
      final category = _categoryFor(review);
      if (categories[category] == null) categories[category] = photo;
    }
    Widget circle(
      String label,
      String? photo,
      IconData icon,
      VoidCallback onTap, {
      bool create = false,
    }) {
      return SizedBox(
        width: 77,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: Column(
            children: [
              Container(
                width: 57,
                height: 57,
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: context.heyLane.selection,
                  border: create
                      ? null
                      : Border.all(color: context.heyLane.accent, width: 1.5),
                ),
                child: ClipOval(
                  child: photo == null
                      ? Icon(icon, size: 24, color: context.heyLane.accent)
                      : HeyLaneNetworkImage(url: photo, fit: BoxFit.cover),
                ),
              ),
              const SizedBox(height: 5),
              Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: HeyLaneType.label(color: context.heyLane.text),
              ),
            ],
          ),
        ),
      );
    }

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          circle(
            context.tr('Create'),
            null,
            Icons.add,
            () => _openShareVibeSheet(context, isDark),
            create: true,
          ),
          for (final entry in cities.entries.take(3))
            circle(
              entry.key,
              entry.value,
              Icons.location_city,
              () => setState(() {
                _city = _city == entry.key ? null : entry.key;
                _category = 'For You';
              }),
            ),
          for (final (label, icon) in _filters)
            if (categories.containsKey(label))
              circle(
                context.tr(label),
                categories[label],
                icon,
                () => setState(() {
                  _city = null;
                  _category = label;
                }),
              ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final userId = ref.watch(
      sessionControllerProvider.select((state) => state.value?.user.id),
    );
    ref.listen(
      sessionControllerProvider.select((state) => state.value?.user.id),
      (previous, next) {
        if (previous != next) {
          _reactions.clear();
          _loadVibesAndPlaces();
        }
      },
    );
    final signedOut = widget.myReviewsOnly && userId == null;
    final appearance = context.heyLane;
    final filtered = _reviews.where((review) {
      if (!widget.myReviewsOnly &&
          _category != 'For You' &&
          _categoryFor(review) != _category) {
        return false;
      }
      if (_city != null && _cityFor(review) != _city) return false;
      return _searchQuery.isEmpty ||
          '${_business(review)} ${review['comment'] ?? ''} ${review['guestName'] ?? ''} ${_cityFor(review)}'
              .toLowerCase()
              .contains(_searchQuery);
    }).toList();
    return Scaffold(
      backgroundColor: appearance.background,
      body: SafeArea(
        child: ResponsiveContent(
          child: RefreshIndicator(
            color: appearance.accent,
            onRefresh: _loadVibesAndPlaces,
            child: CustomScrollView(
              controller: widget.scrollController,
              physics: const AlwaysScrollableScrollPhysics(
                parent: BouncingScrollPhysics(),
              ),
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 5),
                  sliver: SliverToBoxAdapter(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            if (widget.myReviewsOnly)
                              IconButton(
                                tooltip: context.tr('Back'),
                                onPressed: () =>
                                    Navigator.of(context).maybePop(),
                                icon: const Icon(Icons.arrow_back),
                              ),
                            Expanded(
                              child: Text(
                                'HeyLane',
                                style: HeyLaneType.title2(
                                  color: appearance.accent,
                                ).copyWith(fontWeight: FontWeight.w800),
                              ),
                            ),
                            IconButton.filledTonal(
                              tooltip: context.tr('Search vibes'),
                              onPressed: () => setState(() {
                                _showSearch = !_showSearch;
                                if (!_showSearch) _searchQuery = '';
                              }),
                              icon: Icon(
                                _showSearch ? Icons.close : Icons.search,
                              ),
                            ),
                            if (!signedOut) ...[
                              const SizedBox(width: 7),
                              if (widget.myReviewsOnly)
                                TextButton(
                                  onPressed: () => _openShareVibeSheet(
                                    context,
                                    appearance.isDark,
                                  ),
                                  child: Text(context.tr('Share')),
                                )
                              else
                                IconButton.filledTonal(
                                  tooltip: context.tr('Create a vibe'),
                                  onPressed: () => _openShareVibeSheet(
                                    context,
                                    appearance.isDark,
                                  ),
                                  icon: const Icon(Icons.add),
                                ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          context.tr(
                            widget.myReviewsOnly ? 'My Reviews' : 'Lane Vibes',
                          ),
                          style: HeyLaneType.title1(color: appearance.text),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          context.tr(
                            widget.myReviewsOnly
                                ? 'Your submitted Lane Vibes'
                                : 'Discover places, food, stays, events and real experiences on HeyLane',
                          ),
                          style: HeyLaneType.body(
                            color: appearance.secondaryText,
                          ),
                        ),
                        if (_showSearch) ...[
                          const SizedBox(height: 8),
                          TextField(
                            autofocus: true,
                            onChanged: (value) => setState(
                              () => _searchQuery = value.trim().toLowerCase(),
                            ),
                            decoration: InputDecoration(
                              prefixIcon: const Icon(Icons.search),
                              hintText: context.tr('Search places or vibes'),
                            ),
                          ),
                        ],
                        if (!widget.myReviewsOnly) ...[
                          const SizedBox(height: 8),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                for (final (label, icon) in _filters)
                                  Padding(
                                    padding: const EdgeInsetsDirectional.only(
                                      end: 6,
                                    ),
                                    child: ChoiceChip(
                                      showCheckmark: false,
                                      avatar: Icon(
                                        icon,
                                        size: 17,
                                        color: _category == label
                                            ? Colors.white
                                            : appearance.accent,
                                      ),
                                      selected: _category == label,
                                      selectedColor: const Color(0xFF07512F),
                                      labelStyle: TextStyle(
                                        color: _category == label
                                            ? Colors.white
                                            : appearance.text,
                                      ),
                                      label: Text(context.tr(label)),
                                      onSelected: (_) => setState(() {
                                        _category = label;
                                        _city = null;
                                      }),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          _topicRail(appearance.isDark),
                          if (_city != null)
                            InputChip(
                              label: Text(_city!),
                              onDeleted: () => setState(() => _city = null),
                            ),
                        ],
                      ],
                    ),
                  ),
                ),
                if (_loading)
                  const SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.all(36),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  )
                else if (_loadError || filtered.isEmpty)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        children: [
                          Text(
                            context.tr(
                              _loadError
                                  ? 'Could not load reviews. Please try again.'
                                  : signedOut
                                  ? 'Sign in to see your reviews.'
                                  : _reviews.isEmpty
                                  ? widget.myReviewsOnly
                                        ? 'No reviews yet'
                                        : 'No vibes yet'
                                  : 'No matching vibes found',
                            ),
                            textAlign: TextAlign.center,
                          ),
                          if (_loadError)
                            TextButton(
                              onPressed: _loadVibesAndPlaces,
                              child: Text(context.tr('Retry')),
                            ),
                        ],
                      ),
                    ),
                  )
                else
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    sliver: SliverList.builder(
                      itemCount: filtered.length,
                      itemBuilder: (context, index) =>
                          _reviewCard(filtered[index], userId != null),
                    ),
                  ),
                SliverToBoxAdapter(
                  child: SizedBox(
                    height: TabContentViewport.bottomGap(context, 24),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _VibeComments extends StatefulWidget {
  const _VibeComments({
    required this.id,
    required this.signedIn,
    required this.onCountChanged,
  });

  final String id;
  final bool signedIn;
  final ValueChanged<int> onCountChanged;

  @override
  State<_VibeComments> createState() => _VibeCommentsState();
}

class _VibeCommentsState extends State<_VibeComments> {
  final _body = TextEditingController();
  late Future<List<Map<String, dynamic>>> _comments = _load();
  bool _sending = false;
  bool _failed = false;

  String get _path =>
      '/customer/vibe/reviews/${Uri.encodeComponent(widget.id)}/comments';

  Future<List<Map<String, dynamic>>> _load() async {
    final response = await LaneChatApiClient.request('GET', _path);
    final data = response.data;
    if (data is! List) throw const FormatException();
    return data
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }

  Future<void> _send() async {
    final text = _body.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() {
      _sending = true;
      _failed = false;
    });
    try {
      final response = await LaneChatApiClient.request(
        'POST',
        _path,
        data: {'body': text},
      );
      if (!mounted) return;
      final data = response.data;
      if (data is Map && data['commentCount'] is num) {
        widget.onCountChanged((data['commentCount'] as num).toInt());
      }
      _body.clear();
      setState(() => _comments = _load());
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  void dispose() {
    _body.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: FractionallySizedBox(
        heightFactor: .85,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                context.tr('Comments'),
                style: HeyLaneType.title2(color: appearance.text),
              ),
              const SizedBox(height: 8),
              Expanded(
                child: FutureBuilder(
                  future: _comments,
                  builder: (context, snapshot) {
                    if (snapshot.connectionState != ConnectionState.done) {
                      return const Center(child: CircularProgressIndicator());
                    }
                    if (snapshot.hasError) {
                      return Center(
                        child: TextButton(
                          onPressed: () => setState(() => _comments = _load()),
                          child: Text(context.tr('Retry comments')),
                        ),
                      );
                    }
                    final comments = snapshot.data ?? [];
                    if (comments.isEmpty) {
                      return Center(child: Text(context.tr('No comments yet')));
                    }
                    return ListView.builder(
                      itemCount: comments.length,
                      itemBuilder: (context, index) {
                        final comment = comments[index];
                        final name =
                            comment['author']?.toString() ??
                            context.tr('Guest');
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: HeyLaneAvatar(
                            name: name,
                            size: 36,
                            imageUrl: comment['avatarUrl']?.toString(),
                          ),
                          title: Text(name),
                          subtitle: Text(comment['body']?.toString() ?? ''),
                        );
                      },
                    );
                  },
                ),
              ),
              if (widget.signedIn)
                TextField(
                  controller: _body,
                  enabled: !_sending,
                  maxLength: 1000,
                  decoration: InputDecoration(
                    labelText: context.tr('Write a comment'),
                    errorText: _failed
                        ? context.tr('Could not send your comment. Try again.')
                        : null,
                    suffixIcon: IconButton(
                      tooltip: context.tr('Send comment'),
                      onPressed: _sending ? null : _send,
                      icon: const Icon(Icons.send_outlined),
                    ),
                  ),
                )
              else
                Text(
                  context.tr('Sign in to join the conversation.'),
                  style: HeyLaneType.bodyS(color: appearance.muted),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
