import 'package:scanloyal_customer/features/support/domain/support_models.dart';

abstract interface class SupportRepository {
  Future<SupportTicketResult> submitMessage({
    required String message,
    String? category,
    String? preferredChannel,
    String? attachmentUrl,
  });

  Future<List<SupportFaqItem>> getFaqs();
}
