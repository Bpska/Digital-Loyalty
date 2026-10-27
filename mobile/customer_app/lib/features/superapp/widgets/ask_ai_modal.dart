import 'package:flutter/material.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class AskAiModal extends StatefulWidget {
  const AskAiModal({super.key});

  static Future<void> show(BuildContext context) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => const AskAiModal(),
    );
  }

  @override
  State<AskAiModal> createState() => _AskAiModalState();
}

class _AskAiModalState extends State<AskAiModal> {
  final TextEditingController _promptController = TextEditingController();
  final List<Map<String, String>> _messages = [
    {
      'role': 'assistant',
      'text':
          'Hello! I am your SuperApp AI Concierge for Bhubaneswar 🌟. Ask me to find the best Odia cuisine, instant doctor tokens, or express rides.',
    },
  ];

  final List<String> _quickPrompts = [
    'Authentic Dalma & Mutton near Patia',
    'Fastest Auto to BBI Airport right now',
    'Cardiologist token at Apollo Clinics',
    '5-Star stay with swimming pool in Bhubaneswar',
  ];

  void _sendQuery(String query) {
    if (query.trim().isEmpty) return;
    setState(() {
      _messages.add({'role': 'user', 'text': query});
      _promptController.clear();
    });

    // Provide rich realistic response
    Future.delayed(const Duration(milliseconds: 600), () {
      if (!mounted) return;
      String response = 'Here are my top recommendations for "$query":\n';
      if (query.toLowerCase().contains('mutton') || query.toLowerCase().contains('dalma')) {
        response +=
            '• Bocca Café & Dalma Restaurant (⭐ 4.9, 1.2 km away) - Famous for authentic clay-pot mutton & herbal dalma with 10% instant bill discount.\n• Would you like to reserve a table or order delivery?';
      } else if (query.toLowerCase().contains('auto') || query.toLowerCase().contains('ride') || query.toLowerCase().contains('airport')) {
        response +=
            '• Express Auto available 2 mins away in Patia. Estimated fare to Airport: ₹180 with 10% ride discount applied. Arrives in 3 mins.';
      } else if (query.toLowerCase().contains('clinic') || query.toLowerCase().contains('apollo') || query.toLowerCase().contains('doctor')) {
        response +=
            '• Dr. P. Mohapatra (Cardiology) has Token #08 active right now at Apollo Jaydev Vihar. Live queue wait time: ~12 minutes.';
      } else {
        response +=
            '• Mayfair Lagoon & Swosti Premium are offering exclusive staycation packages with up to 20% cashback in Universal Coins!';
      }

      setState(() {
        _messages.add({'role': 'assistant', 'text': response});
      });
    });
  }

  @override
  void dispose() {
    _promptController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return AnimatedPadding(
      duration: const Duration(milliseconds: 200),
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        height: MediaQuery.of(context).size.height * 0.75,
        decoration: const BoxDecoration(
          color: SuperAppTheme.surfaceWhite,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          children: [
            // Handle bar
            const SizedBox(height: 12),
            Container(
              width: 44,
              height: 4.5,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(3),
              ),
            ),
            const SizedBox(height: 14),

            // AI Header
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF00B14F), Color(0xFF0288D1)],
                      ),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.auto_awesome, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'AI Super Concierge',
                        style: SuperAppTheme.headlineMedium.copyWith(fontSize: 17),
                      ),
                      Text(
                        'Real-time intelligence across food, stays, rides & health',
                        style: SuperAppTheme.bodySmall,
                      ),
                    ],
                  ),
                  const Spacer(),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
            ),
            const Divider(height: 20),

            // Quick Prompts list
            SizedBox(
              height: 38,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _quickPrompts.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  return ActionChip(
                    label: Text(
                      _quickPrompts[index],
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                    ),
                    backgroundColor: SuperAppTheme.squircleMintTint,
                    side: const BorderSide(color: Color(0xFFB2DFDB)),
                    shape: const StadiumBorder(),
                    onPressed: () => _sendQuery(_quickPrompts[index]),
                  );
                },
              ),
            ),
            const SizedBox(height: 10),

            // Chat Messages
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                itemCount: _messages.length,
                itemBuilder: (context, index) {
                  final msg = _messages[index];
                  final isUser = msg['role'] == 'user';
                  return Align(
                    alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      constraints: BoxConstraints(
                        maxWidth: MediaQuery.of(context).size.width * 0.78,
                      ),
                      decoration: BoxDecoration(
                        color: isUser
                            ? SuperAppTheme.primaryEmerald
                            : const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(16).copyWith(
                          bottomRight: isUser ? Radius.zero : const Radius.circular(16),
                          bottomLeft: !isUser ? Radius.zero : const Radius.circular(16),
                        ),
                      ),
                      child: Text(
                        msg['text']!,
                        style: TextStyle(
                          color: isUser ? Colors.white : SuperAppTheme.textDark,
                          fontSize: 13.5,
                          height: 1.4,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),

            // Input Bar
            Container(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
              decoration: BoxDecoration(
                color: SuperAppTheme.surfaceWhite,
                border: Border(top: BorderSide(color: Colors.grey.shade200)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Container(
                      decoration: BoxDecoration(
                        color: Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(24),
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: TextField(
                        controller: _promptController,
                        onSubmitted: _sendQuery,
                        decoration: const InputDecoration(
                          hintText: 'Ask anything in Bhubaneswar...',
                          border: InputBorder.none,
                          hintStyle: TextStyle(fontSize: 13),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: () => _sendQuery(_promptController.text),
                    style: IconButton.styleFrom(
                      backgroundColor: SuperAppTheme.primaryEmerald,
                      foregroundColor: Colors.white,
                    ),
                    icon: const Icon(Icons.arrow_upward_rounded, size: 20),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
