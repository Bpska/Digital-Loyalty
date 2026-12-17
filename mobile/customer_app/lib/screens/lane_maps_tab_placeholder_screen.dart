import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/screens/lane_maps_screen.dart';

/// Global key to access LaneMapsScreenState from the app shell for category filtering
final GlobalKey<LaneMapsScreenState> laneMapsKey = GlobalKey<LaneMapsScreenState>();

/// LaneMapsTabPlaceholderScreen - Bridges the tab shell to LaneMapsScreen.
class LaneMapsTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const LaneMapsTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return LaneMapsScreen(
      key: laneMapsKey,
      scrollController: scrollController,
    );
  }
}
