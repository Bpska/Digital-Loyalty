import 'package:scanloyal_customer/features/support/domain/support_models.dart';

abstract interface class SupportRepository {
  Future<SupportTicketResult> submitMessage({
    required String message,
    String? category,
    String? preferredChannel,
    String? attachmentUrl,
  });

  Future<List<SupportFaqItem>> getFaqs();

  Future<String> sendFeedback({
    required String submissionId,
    required FeedbackCategory category,
    required String message,
    required List<String> photos,
  });

  Future<List<FeedbackThread>> getFeedback();
}
