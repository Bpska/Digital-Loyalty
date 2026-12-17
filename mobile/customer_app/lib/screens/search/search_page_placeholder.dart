import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/screens/search/search_screen.dart';

/// SearchPagePlaceholder forwards to the fully implemented SearchScreen.
class SearchPagePlaceholder extends StatelessWidget {
  const SearchPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return const SearchScreen();
  }
}
