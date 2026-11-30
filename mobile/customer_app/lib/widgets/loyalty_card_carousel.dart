import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// A single-card viewport. Feedback follows selection changes, never refreshes.
class LoyaltyCardCarousel extends StatefulWidget {
  const LoyaltyCardCarousel({
    super.key,
    required this.cardIds,
    required this.itemBuilder,
  });

  final List<String> cardIds;
  final IndexedWidgetBuilder itemBuilder;

  @override
  State<LoyaltyCardCarousel> createState() => _LoyaltyCardCarouselState();
}

class _LoyaltyCardCarouselState extends State<LoyaltyCardCarousel> {
  late final PageController _controller;
  int _selected = 0;
  bool _syncing = false;
  int _revision = 0;

  @override
  void initState() {
    super.initState();
    _controller = PageController(keepPage: false);
  }

  @override
  void didUpdateWidget(covariant LoyaltyCardCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (listEquals(oldWidget.cardIds, widget.cardIds)) return;
    final selectedId = oldWidget.cardIds.elementAtOrNull(_selected);
    final retained = selectedId == null
        ? -1
        : widget.cardIds.indexOf(selectedId);
    _selected = retained >= 0
        ? retained
        : _selected.clamp(
            0,
            (widget.cardIds.length - 1).clamp(0, widget.cardIds.length),
          );
    _syncing = true;
    final revision = ++_revision;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || revision != _revision) return;
      if (_controller.hasClients) _controller.jumpToPage(_selected);
      _syncing = false;
    });
  }

  void _onPageChanged(int index) {
    if (_syncing || index == _selected || index >= widget.cardIds.length) {
      return;
    }
    setState(() => _selected = index);
    // Native feedback respects the phone's sound and haptic settings.
    unawaited(HapticFeedback.lightImpact().catchError((Object _) {}));
    unawaited(
      SystemSound.play(SystemSoundType.click).catchError((Object _) {}),
    );
  }

  void _goTo(int index) {
    if (_syncing || !_controller.hasClients) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.jumpToPage(index);
    } else {
      _controller.animateToPage(
        index,
        duration: const Duration(milliseconds: 240),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.cardIds.isEmpty) return const SizedBox.shrink();
    final multiple = widget.cardIds.length > 1;
    return Column(
      children: [
        SizedBox(
          height: 244,
          child: PageView.builder(
            key: const ValueKey('loyalty-card-pages'),
            controller: _controller,
            physics: multiple
                ? const PageScrollPhysics()
                : const NeverScrollableScrollPhysics(),
            onPageChanged: _onPageChanged,
            itemCount: widget.cardIds.length,
            findChildIndexCallback: (key) {
              final index = widget.cardIds.indexOf(
                (key as ValueKey<String>).value,
              );
              return index < 0 ? null : index;
            },
            itemBuilder: (context, index) => KeyedSubtree(
              key: ValueKey(widget.cardIds[index]),
              child: TickerMode(
                enabled: index == _selected,
                child: RepaintBoundary(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(4, 4, 4, 24),
                    child: Center(child: widget.itemBuilder(context, index)),
                  ),
                ),
              ),
            ),
          ),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (multiple)
              IconButton(
                enableFeedback: false,
                tooltip: context.tr('Previous loyalty card'),
                onPressed: _selected > 0 ? () => _goTo(_selected - 1) : null,
                icon: const Icon(Icons.chevron_left_rounded),
                color: HeyLaneColors.emerald,
              ),
            Semantics(
              liveRegion: true,
              child: Text(
                context.tr("{0} of {1}", {'0': _selected + 1, '1': widget.cardIds.length}),
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: HeyLaneColors.ink3,
                ),
              ),
            ),
            if (multiple)
              IconButton(
                enableFeedback: false,
                tooltip: context.tr('Next loyalty card'),
                onPressed: _selected < widget.cardIds.length - 1
                    ? () => _goTo(_selected + 1)
                    : null,
                icon: const Icon(Icons.chevron_right_rounded),
                color: HeyLaneColors.emerald,
              ),
          ],
        ),
      ],
    );
  }
}
