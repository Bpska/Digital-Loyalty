import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// HeyLaneNetworkImage
/// A fail-safe image loader for HeyLane that supports:
/// - Relative backend paths (`/uploads/...`) with automatic multi-origin failover
///   (active API origin -> localhost -> Android emulator 10.0.2.2 -> LAN -> cloud)
/// - Full HTTP/HTTPS URLs (with localhost failover on emulators/devices)
/// - Base64 `data:image/...;base64,...` URIs via `Image.memory`
class HeyLaneNetworkImage extends StatefulWidget {
  final String? url;
  final double? width;
  final double? height;
  final BoxFit fit;
  final BorderRadius? borderRadius;
  final HeyLaneIconName fallbackIcon;
  final Widget? fallback;

  const HeyLaneNetworkImage({
    super.key,
    required this.url,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.fallbackIcon = HeyLaneIconName.uiPlace,
    this.fallback,
  });

  @override
  State<HeyLaneNetworkImage> createState() => _HeyLaneNetworkImageState();
}

class _HeyLaneNetworkImageState extends State<HeyLaneNetworkImage> {
  static String? _cachedWorkingOrigin;

  int _candidateIndex = 0;
  List<String> _candidates = const [];
  Uint8List? _memoryBytes;

  @override
  void initState() {
    super.initState();
    _prepareSource();
  }

  @override
  void didUpdateWidget(covariant HeyLaneNetworkImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url) {
      _prepareSource();
    }
  }

  static String _toOrigin(String baseUrl) {
    return baseUrl.trim().replaceFirst(RegExp(r'/api/v1/?$'), '').replaceFirst(RegExp(r'/$'), '');
  }

  static List<String> _orderedOrigins() {
    final raw = <String>[
      if (_cachedWorkingOrigin != null && _cachedWorkingOrigin!.isNotEmpty) _cachedWorkingOrigin!,
      if (LaneChatApiClient.workingBaseUrl != null && LaneChatApiClient.workingBaseUrl!.isNotEmpty)
        _toOrigin(LaneChatApiClient.workingBaseUrl!),
      if (ApiClient.workingBaseUrl != null && ApiClient.workingBaseUrl!.isNotEmpty)
        _toOrigin(ApiClient.workingBaseUrl!),
      ...AppEnvironment.candidateBaseUrls.map(_toOrigin),
    ];
    final seen = <String>{};
    return raw.where((o) => o.isNotEmpty && seen.add(o)).toList();
  }

  void _prepareSource() {
    _candidateIndex = 0;
    _memoryBytes = null;
    _candidates = const [];

    final raw = widget.url?.trim() ?? '';
    if (raw.isEmpty) return;

    // 1. Base64 data URI
    if (raw.startsWith('data:image')) {
      final commaIdx = raw.indexOf(',');
      if (commaIdx != -1) {
        try {
          _memoryBytes = base64Decode(raw.substring(commaIdx + 1));
        } catch (_) {
          _memoryBytes = null;
        }
      }
      return;
    }

    // 2. Relative path (e.g. /uploads/branches/...)
    if (raw.startsWith('/')) {
      _candidates = _orderedOrigins().map((origin) => '$origin$raw').toList();
      return;
    }

    // 3. Absolute HTTP/HTTPS URL
    final uri = Uri.tryParse(raw);
    if (uri == null || !uri.hasScheme || (uri.scheme != 'http' && uri.scheme != 'https') || uri.host.isEmpty) {
      return;
    }

    // If URL points to localhost / 127.0.0.1 / 10.0.2.2 / LAN IP, allow failover across candidate origins
    if ((uri.host == '127.0.0.1' || uri.host == 'localhost' || uri.host == '10.0.2.2' || uri.host.startsWith('192.168.') || uri.host.startsWith('172.') || uri.host.startsWith('10.')) && uri.path.startsWith('/uploads/')) {
      final pathWithQuery = uri.hasQuery ? '${uri.path}?${uri.query}' : uri.path;
      final list = <String>[
        ..._orderedOrigins().map((origin) => '$origin$pathWithQuery'),
        raw,
      ];
      final seen = <String>{};
      _candidates = list.where((u) => seen.add(u)).toList();
      return;
    }

    _candidates = [raw];
  }

  Widget _buildFallback(BuildContext context) {
    return widget.fallback ?? Container(
      width: widget.width,
      height: widget.height,
      color: context.heyLane.surfaceMuted,
      child: Center(
        child: HeyLaneIcon(widget.fallbackIcon, size: 24, color: context.heyLane.muted),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    Widget content;

    if (_memoryBytes != null) {
      content = Image.memory(
        _memoryBytes!,
        width: widget.width,
        height: widget.height,
        fit: widget.fit,
        errorBuilder: (context, error, stackTrace) => _buildFallback(context),
      );
    } else if (_candidates.isEmpty || _candidateIndex >= _candidates.length) {
      content = _buildFallback(context);
    } else {
      final currentUrl = _candidates[_candidateIndex];
      content = Image.network(
        currentUrl,
        key: ValueKey(currentUrl),
        width: widget.width,
        height: widget.height,
        fit: widget.fit,
        frameBuilder: (context, child, frame, wasSynchronouslyLoaded) {
          if (frame != null || wasSynchronouslyLoaded) {
            final uri = Uri.tryParse(currentUrl);
            if (uri != null && uri.path.startsWith('/uploads/')) {
              _cachedWorkingOrigin = '${uri.scheme}://${uri.authority}';
            }
          }
          return child;
        },
        errorBuilder: (context, error, stackTrace) {
          if (_candidateIndex + 1 < _candidates.length) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) {
                setState(() {
                  _candidateIndex += 1;
                });
              }
            });
            return Container(
              width: widget.width,
              height: widget.height,
              color: context.heyLane.surfaceMuted,
            );
          }
          return _buildFallback(context);
        },
      );
    }

    if (widget.borderRadius != null) {
      return ClipRRect(
        borderRadius: widget.borderRadius!,
        child: content,
      );
    }
    return content;
  }
}
