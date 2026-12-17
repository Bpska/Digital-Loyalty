import 'dart:async';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:video_player/video_player.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

typedef SalonServiceLoader =
    Future<List<SalonServiceModel>> Function(String businessId);

class SalonServiceSuite extends StatefulWidget {
  const SalonServiceSuite({
    super.key,
    required this.businessId,
    required this.onEnquire,
    this.businessName = '',
    this.onViewAll,
    this.loader,
  });
  final String businessId;
  final String businessName;
  final VoidCallback onEnquire;
  final VoidCallback? onViewAll;
  final SalonServiceLoader? loader;
  @override
  State<SalonServiceSuite> createState() => _SalonServiceSuiteState();
}

class _SalonServiceSuiteState extends State<SalonServiceSuite>
    with WidgetsBindingObserver {
  List<SalonServiceModel> _services = [];
  bool _loading = true;
  bool _error = false;
  int _request = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  @override
  void didUpdateWidget(covariant SalonServiceSuite oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.businessId != oldWidget.businessId) {
      _services = [];
      _load();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _load();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  Future<void> _load() async {
    final request = ++_request;
    setState(() {
      _loading = true;
      _error = false;
    });
    try {
      List<SalonServiceModel> rows = [];
      if (widget.businessId.isNotEmpty) {
        if (widget.loader != null) {
          rows = await widget.loader!(widget.businessId);
        } else {
          final response = await LaneChatApiClient.request(
            'GET',
            '/customer/salon/services',
            queryParameters: {'businessId': widget.businessId},
          );
          final data = response.data;
          if (data is! List) {
            throw const FormatException('Invalid services response');
          }
          rows = data
              .whereType<Map>()
              .map(
                (e) => SalonServiceModel.fromJson(Map<String, dynamic>.from(e)),
              )
              .toList();
        }
      }
      if (mounted && request == _request) {
        setState(() {
          _services = rows;
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted && request == _request) {
        setState(() {
          _error = true;
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final money = NumberFormat.currency(
      locale: 'en_IN',
      symbol: '₹',
      decimalDigits: 2,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(
              child: Text(
                'Recommended',
                style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
              ),
            ),
            IconButton(
              onPressed: _loading ? null : _load,
              tooltip: 'Refresh services',
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error)
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Unable to load services.'),
              TextButton(onPressed: _load, child: const Text('Try again')),
            ],
          )
        else if (_services.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Text('No services available right now.'),
          )
        else ...[
          // Recommended horizontal scrolling preview
          SizedBox(
            height: 174,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: _services.take(6).length,
              itemBuilder: (context, idx) {
                final service = _services[idx];
                final firstImg = service.media
                    .where((m) => m.kind != 'VIDEO' && m.url.isNotEmpty)
                    .map((m) => m.url)
                    .firstOrNull ?? '';
                return GestureDetector(
                  onTap: widget.onViewAll ?? widget.onEnquire,
                  child: Container(
                    width: 148,
                    margin: EdgeInsets.only(right: idx == _services.take(6).length - 1 ? 0 : 12),
                    decoration: BoxDecoration(
                      color: context.heyLane.surface,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: context.heyLane.border),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: firstImg.isNotEmpty
                              ? HeyLaneNetworkImage(
                                  url: firstImg,
                                  width: double.infinity,
                                  fit: BoxFit.cover,
                                )
                              : Container(
                                  width: double.infinity,
                                  color: context.heyLane.surfaceMuted,
                                  alignment: Alignment.center,
                                  child: Icon(
                                    Icons.spa_outlined,
                                    size: 28,
                                    color: context.heyLane.muted,
                                  ),
                                ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(10, 8, 10, 9),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                service.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: HeyLaneType.label(color: context.heyLane.text),
                              ),
                              const SizedBox(height: 2),
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      '${service.durationMinutes} min',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: HeyLaneType.caption(color: context.heyLane.muted),
                                    ),
                                  ),
                                  Text(
                                    money.format(service.price),
                                    style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                        .copyWith(fontWeight: FontWeight.w700),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 18),
          Text(
            'Popular Services',
            style: HeyLaneType.title3(color: context.heyLane.text),
          ),
          const SizedBox(height: 10),
          // Few services preview (2-3 compact items)
          ..._services.take(3).map((service) {
            final firstImg = service.media
                .where((m) => m.kind != 'VIDEO' && m.url.isNotEmpty)
                .map((m) => m.url)
                .firstOrNull ?? '';
            return GestureDetector(
              key: ValueKey(service.id),
              onTap: widget.onViewAll ?? widget.onEnquire,
              child: Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: context.heyLane.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: context.heyLane.border),
                ),
                child: Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: firstImg.isNotEmpty
                          ? HeyLaneNetworkImage(
                              url: firstImg,
                              width: 58,
                              height: 58,
                              fit: BoxFit.cover,
                            )
                          : Container(
                              width: 58,
                              height: 58,
                              color: context.heyLane.surfaceMuted,
                              alignment: Alignment.center,
                              child: Icon(
                                Icons.spa_outlined,
                                size: 22,
                                color: context.heyLane.muted,
                              ),
                            ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            service.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.label(color: context.heyLane.text),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${service.category} · ${service.durationMinutes} min',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: HeyLaneType.caption(color: context.heyLane.muted),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      money.format(service.price),
                      style: HeyLaneType.label(color: HeyLaneColors.emerald)
                          .copyWith(fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
              ),
            );
          }),
          const SizedBox(height: 6),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: HeyLaneColors.emerald,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: widget.onViewAll ?? widget.onEnquire,
              icon: const Icon(Icons.grid_view_rounded, size: 18),
              label: const Text(
                'Explore Services',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _ServiceGallery extends StatefulWidget {
  const _ServiceGallery({required this.media});
  final List<SalonServiceMedia> media;
  @override
  State<_ServiceGallery> createState() => _ServiceGalleryState();
}

class _ServiceGalleryState extends State<_ServiceGallery> {
  late final PageController _pageController = PageController();
  Timer? _autoTimer;
  int _index = 0;

  @override
  void initState() {
    super.initState();
    if (widget.media.length > 1) {
      _autoTimer = Timer.periodic(const Duration(seconds: 3), (_) {
        if (!mounted || !_pageController.hasClients) return;
        final next = (_index + 1) % widget.media.length;
        _pageController.animateToPage(
          next,
          duration: const Duration(milliseconds: 450),
          curve: Curves.easeInOutCubic,
        );
      });
    }
  }

  @override
  void dispose() {
    _autoTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    children: [
      SizedBox(
        height: 210,
        child: PageView.builder(
          controller: _pageController,
          itemCount: widget.media.length,
          onPageChanged: (index) => setState(() => _index = index),
          itemBuilder: (context, index) {
            final media = widget.media[index];
            if (media.kind == 'VIDEO') {
              return _ServiceVideo(
                key: ValueKey(media.url),
                url: media.url,
                active: _index == index,
              );
            }
            return Semantics(
              label: media.name.isEmpty
                  ? 'Service photo ${index + 1}'
                  : media.name,
              child: HeyLaneNetworkImage(
                url: media.url,
                width: double.infinity,
                height: 210,
              ),
            );
          },
        ),
      ),
      if (widget.media.length > 1)
        Padding(
          padding: const EdgeInsets.all(8),
          child: Text(
            '${_index + 1} / ${widget.media.length} · Swipe for more',
            style: const TextStyle(fontSize: 11, color: Color(0xFF64716A)),
          ),
        ),
    ],
  );
}

class _ServiceVideo extends StatefulWidget {
  const _ServiceVideo({super.key, required this.url, required this.active});
  final String url;
  final bool active;
  @override
  State<_ServiceVideo> createState() => _ServiceVideoState();
}

class _ServiceVideoState extends State<_ServiceVideo>
    with WidgetsBindingObserver {
  late final VideoPlayerController _controller;
  bool _ready = false;
  bool _failed = false;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    final base =
        LaneChatApiClient.workingBaseUrl ??
        AppEnvironment.candidateBaseUrls.first;
    final origin = Uri.parse(
      base,
    ).replace(path: '/', query: null, fragment: null);
    _controller = VideoPlayerController.networkUrl(origin.resolve(widget.url));
    _controller
        .initialize()
        .then((_) {
          if (mounted) setState(() => _ready = true);
        })
        .catchError((_) {
          if (mounted) setState(() => _failed = true);
        });
  }

  @override
  void didUpdateWidget(covariant _ServiceVideo oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.active) _controller.pause();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _controller.pause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_failed) {
      return const Center(
        child: Text(
          'This video could not be loaded. Refresh services to retry.',
        ),
      );
    }
    if (!_ready) return const Center(child: CircularProgressIndicator());
    return ColoredBox(
      color: Colors.black,
      child: ValueListenableBuilder<VideoPlayerValue>(
        valueListenable: _controller,
        builder: (context, value, _) => Column(
          children: [
            Expanded(
              child: Center(
                child: AspectRatio(
                  aspectRatio: value.aspectRatio > 0
                      ? value.aspectRatio
                      : 16 / 9,
                  child: VideoPlayer(_controller),
                ),
              ),
            ),
            Row(
              children: [
                IconButton(
                  color: Colors.white,
                  tooltip: value.isPlaying ? 'Pause video' : 'Play video',
                  icon: Icon(value.isPlaying ? Icons.pause : Icons.play_arrow),
                  onPressed: () async {
                    if (value.isPlaying) {
                      await _controller.pause();
                    } else {
                      if (value.position >= value.duration) {
                        await _controller.seekTo(Duration.zero);
                      }
                      await _controller.play();
                    }
                  },
                ),
                Expanded(
                  child: VideoProgressIndicator(
                    _controller,
                    allowScrubbing: true,
                    padding: const EdgeInsets.symmetric(
                      vertical: 12,
                      horizontal: 8,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
