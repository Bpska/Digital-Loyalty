import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/lane_maps_screen.dart';

/// LaneMapsTabPlaceholderScreen - Bridges the tab shell to LaneMapsScreen.
class LaneMapsTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const LaneMapsTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return LaneMapsScreen(scrollController: scrollController);
  }
}
