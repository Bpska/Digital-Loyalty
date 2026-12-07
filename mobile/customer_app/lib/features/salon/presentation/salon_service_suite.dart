import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:video_player/video_player.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

typedef SalonServiceLoader =
    Future<List<SalonServiceModel>> Function(String businessId);

class SalonServiceSuite extends StatefulWidget {
  const SalonServiceSuite({
    super.key,
    required this.businessId,
    required this.onEnquire,
    this.loader,
  });
  final String businessId;
  final VoidCallback onEnquire;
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
                'Services',
                style: TextStyle(fontSize: 23, fontWeight: FontWeight.w800),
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
        else
          ..._services.map(
            (service) => Container(
              key: ValueKey(service.id),
              margin: const EdgeInsets.only(top: 14),
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: const Color(0xFFE5E9E7)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (service.media.isNotEmpty)
                    _ServiceGallery(media: service.media),
                  Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          service.category,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF007A61),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          service.name,
                          style: const TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (service.description.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(
                            service.description,
                            style: const TextStyle(
                              color: Color(0xFF64716A),
                              height: 1.5,
                            ),
                          ),
                        ],
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 12,
                          runSpacing: 8,
                          children: [
                            Text('${service.durationMinutes} min'),
                            Text(service.gender),
                            ...service.includedItems.map(
                              (item) => Text(
                                item,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: Color(0xFF64716A),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    money.format(service.price),
                                    style: const TextStyle(
                                      fontSize: 21,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  const Text(
                                    'GST included where applicable',
                                    style: TextStyle(
                                      fontSize: 10,
                                      color: Color(0xFF64716A),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            TextButton(
                              onPressed: widget.onEnquire,
                              child: const Text('Message to book'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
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
  int _index = 0;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      SizedBox(
        height: 210,
        child: PageView.builder(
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
