import 'package:scanloyal_customer/core/theme/flutter_material.dart';

/// Mount a tab on its first visit, retain its state, and pause hidden tickers.
class LazyTabStack extends StatefulWidget {
  const LazyTabStack({super.key, required this.index, required this.children})
    : assert(index >= 0 && index < children.length);

  final int index;
  final List<Widget> children;

  @override
  State<LazyTabStack> createState() => _LazyTabStackState();
}

class _LazyTabStackState extends State<LazyTabStack> {
  final _visited = <int>{};

  @override
  Widget build(BuildContext context) {
    _visited.add(widget.index);
    return IndexedStack(
      index: widget.index,
      children: [
        for (var i = 0; i < widget.children.length; i++)
          _visited.contains(i)
              ? TickerMode(
                  enabled: i == widget.index,
                  child: RepaintBoundary(child: widget.children[i]),
                )
              : const SizedBox.shrink(),
      ],
    );
  }
}
