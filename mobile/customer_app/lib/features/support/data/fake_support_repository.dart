import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';
import 'package:uuid/uuid.dart';

final class FakeSupportRepository implements SupportRepository {
  final _feedback = <String, FeedbackThread>{};

  @override
  Future<String> sendFeedback({
    required String submissionId,
    required FeedbackCategory category,
    required String message,
    required List<String> photos,
  }) async {
    final item = _feedback.putIfAbsent(
      submissionId,
      () => FeedbackThread(
        id: submissionId,
        ticketNumber: 'HL-${submissionId.substring(0, 5).toUpperCase()}',
        category: category,
        subject: message.split('\n').first,
        status: 'QUEUED',
        photoCount: photos.length,
        messages: [(fromSupport: false, body: message)],
      ),
    );
    return item.ticketNumber;
  }

  @override
  Future<List<FeedbackThread>> getFeedback() async =>
      _feedback.values.toList().reversed.toList();

  @override
  Future<SupportTicketResult> submitMessage({
    required String message,
    String? category,
    String? preferredChannel,
    String? attachmentUrl,
  }) async {
    await Future.delayed(const Duration(milliseconds: 350));
    final ticketNumber =
        'HL-${const Uuid().v4().substring(0, 5).toUpperCase()}';
    return SupportTicketResult(
      accepted: true,
      ticketId: ticketNumber,
      message:
          'Support request registered successfully. Our concierge will reach you shortly.',
      createdAt: DateTime.now(),
    );
  }

  @override
  Future<List<SupportFaqItem>> getFaqs() async {
    await Future.delayed(const Duration(milliseconds: 100));
    return const [
      SupportFaqItem(
        id: 'faq-1',
        question: 'How do I redeem my HeyLane points at checkout?',
        answer:
            'You can apply HeyLane Points directly on the checkout/payment screen by enabling the "Use Points" toggle. Points can be exchanged for member passes or bill discounts across verified dining and hotel merchants.',
        category: 'Points & Passes',
      ),
      SupportFaqItem(
        id: 'faq-2',
        question: 'What is the cancellation policy for hotel stays?',
        answer:
            'Most properties offer free cancellation up to 48 hours before check-in date. Full refund is credited back to your original payment method within 5 business days.',
        category: 'Bookings',
      ),
      SupportFaqItem(
        id: 'faq-3',
        question: 'Can I split the bill or order for my table via QR code?',
        answer:
            'Yes! Simply scan the QR code located on your table to access the live digital menu and place KOT orders instantly.',
        category: 'Dining',
      ),
    ];
  }
}
