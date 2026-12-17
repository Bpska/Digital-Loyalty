import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';

class ChatThreadPagePlaceholder extends StatelessWidget {
  final String? chatId;
  final String? placeName;

  const ChatThreadPagePlaceholder({
    super.key,
    this.chatId,
    this.placeName,
  });

  @override
  Widget build(BuildContext context) {
    final args = ModalRoute.of(context)?.settings.arguments;
    String id = chatId ?? '';
    String name = placeName ?? 'Place';
    if (args is Map<String, dynamic>) {
      id = args['chatId'] as String? ?? id;
      name = args['placeName'] as String? ?? name;
    }

    return ChatThreadScreen(chatId: id, placeName: name);
  }
}
