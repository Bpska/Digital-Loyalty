import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';
import 'package:uuid/uuid.dart';

final class NestSupportRepository implements SupportRepository {
  NestSupportRepository(this._api);

  final ApiClient _api;

  @override
  Future<SupportTicketResult> submitMessage({
    required String message,
    String? category,
    String? preferredChannel,
    String? attachmentUrl,
  }) async {
    final formattedMessage = StringBuffer(message);
    if (category != null && category.isNotEmpty) {
      formattedMessage.write('\n\n[Category: $category]');
    }
    if (preferredChannel != null && preferredChannel.isNotEmpty) {
      formattedMessage.write(' [Channel: $preferredChannel]');
    }
    if (attachmentUrl != null && attachmentUrl.isNotEmpty) {
      formattedMessage.write(' [Attachment: $attachmentUrl]');
    }

    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/support',
      data: {'message': formattedMessage.toString()},
    );

    final accepted = response.data?['accepted'] == true || response.statusCode == 202;
    final ticketId = 'BP-${const Uuid().v4().substring(0, 5).toUpperCase()}';

    return SupportTicketResult(
      accepted: accepted,
      ticketId: ticketId,
      message: 'Support request registered successfully. Our concierge will reach you shortly.',
      createdAt: DateTime.now(),
    );
  }

  @override
  Future<List<SupportFaqItem>> getFaqs() async {
    return const [
      SupportFaqItem(
        id: 'faq-1',
        question: 'How do I redeem my loyalty points during checkout?',
        answer: 'You can toggle the "Redeem BharatPerks Coins" switch on the Review & Book screen to apply points directly.',
        category: 'Rewards',
      ),
      SupportFaqItem(
        id: 'faq-2',
        question: 'What is the cancellation policy for hotel stays?',
        answer: 'Most properties offer free cancellation up to 48 hours before check-in date. Full refund is credited back to your original payment method within 5 business days.',
        category: 'Bookings',
      ),
      SupportFaqItem(
        id: 'faq-3',
        question: 'Can I split the bill or order for my table via QR code?',
        answer: 'Yes! Simply scan the QR code located on your table to access the live digital menu and place KOT orders instantly.',
        category: 'Dining',
      ),
    ];
  }
}
