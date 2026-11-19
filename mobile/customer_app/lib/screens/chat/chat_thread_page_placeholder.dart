import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';

/// ChatThreadPage - Full-screen flow.
/// TAB BAR IS HIDDEN so composer takes the bottom edge.
class ChatThreadPagePlaceholder extends StatelessWidget {
  final String? placeName;

  const ChatThreadPagePlaceholder({
    super.key,
    this.placeName,
  });

  @override
  Widget build(BuildContext context) {
    final args = ModalRoute.of(context)?.settings.arguments;
    String name = placeName ?? 'Example Café';
    if (args is Map<String, dynamic>) {
      name = args['placeName'] as String? ?? name;
    } else if (args is String) {
      name = args;
    }

    return ChatThreadScreen(placeName: name);
  }
}
