import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';
import 'package:uuid/uuid.dart';

final class NestSupportRepository implements SupportRepository {
  NestSupportRepository(this._api);

  final ApiClient _api;

  @override
  Future<String> sendFeedback({
    required String submissionId,
    required FeedbackCategory category,
    required String message,
    required List<String> photos,
  }) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/support/feedback',
      data: {
        'submissionId': submissionId,
        'category': category.name.toUpperCase(),
        'message': message,
        if (photos.isNotEmpty) 'photos': photos,
      },
      options: Options(
        sendTimeout: const Duration(seconds: 45),
        receiveTimeout: const Duration(seconds: 30),
      ),
    );
    final payload = response.data?['data'] ?? response.data;
    if (payload is Map &&
        payload['accepted'] == true &&
        payload['ticketId'] is String) {
      return payload['ticketId'] as String;
    }
    throw const FormatException('No feedback reference returned');
  }

  @override
  Future<List<FeedbackThread>> getFeedback() async {
    final response = await _api.dio.get<dynamic>('/customer/support/feedback');
    final data = response.data;
    final payload = data is Map ? data['data'] : data;
    if (payload is! List) {
      throw const FormatException('Invalid feedback response');
    }
    return [
      for (final item in payload)
        FeedbackThread.fromJson(Map<String, dynamic>.from(item as Map)),
    ];
  }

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

    final accepted =
        response.data?['accepted'] == true || response.statusCode == 202;
    final ticketId =
        (response.data?['ticketId'] as String?) ??
        'HL-${const Uuid().v4().substring(0, 5).toUpperCase()}';
    final msg =
        (response.data?['message'] as String?) ??
        'Support request registered successfully. Our concierge will reach you shortly.';

    return SupportTicketResult(
      accepted: accepted,
      ticketId: ticketId,
      message: msg,
      createdAt: DateTime.now(),
    );
  }

  @override
  Future<List<SupportFaqItem>> getFaqs() async {
    try {
      final res = await _api.dio.get<List<dynamic>>(
        '/customer/support/faqs',
        options: Options(extra: {'skipAuth': true}),
      );
      if (res.data != null && res.data is List) {
        return res.data!.map((item) {
          final m = Map<String, dynamic>.from(item as Map);
          return SupportFaqItem(
            id: m['id']?.toString() ?? '',
            question: m['question']?.toString() ?? '',
            answer: m['answer']?.toString() ?? '',
            category: m['category']?.toString() ?? 'General',
          );
        }).toList();
      }
    } catch (_) {}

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
        question: "My recent restaurant order points haven't reflected yet.",
        answer:
            'Points usually credit instantaneously when the bill is settled via QR or UPI. In rare cases, merchant POS reconciliation takes up to 30 minutes. If points are missing after 30 mins, submit a ticket with your bill photo.',
        category: 'Orders & Bills',
      ),
      SupportFaqItem(
        id: 'faq-3',
        question: 'Can I reschedule or cancel my hotel booking?',
        answer:
            'Free cancellations are supported up to 24 hours prior to standard check-in time (12:00 PM) for all verified partner stays. Go to Trips > Hotel Booking > Manage Booking to initiate a date change or full refund.',
        category: 'Hotel Stays',
      ),
      SupportFaqItem(
        id: 'faq-4',
        question: 'How does the Digital Stamp Pass work?',
        answer:
            'Every qualifying order above ₹150 at participating cafés and dining outlets automatically stamps 1 slot on your digital card. When you collect 5 or 10 stamps, the mystery milestone voucher unlocks instantly in your wallet.',
        category: 'Coins & Rewards',
      ),
      SupportFaqItem(
        id: 'faq-5',
        question: 'What if the merchant QR scan fails at counter?',
        answer:
            'If the physical QR standee does not scan, tap "Enter Merchant Code" at the bottom of the scanner screen, or request the cashier for their 4-digit terminal number to verify your visit manually.',
        category: 'Account & Security',
      ),
    ];
  }
}
