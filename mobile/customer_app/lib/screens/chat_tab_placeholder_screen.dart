import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/screens/chat_list_screen.dart';

/// Chat tab wrapper embedding ChatListScreen
class ChatTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const ChatTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return ChatListScreen(scrollController: scrollController);
  }
}
