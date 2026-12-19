final class SupportTicketSubmission {
  const SupportTicketSubmission({
    required this.message,
    this.category = 'General Inquiry',
    this.preferredChannel = 'inapp',
    this.attachmentUrl,
  });

  final String message;
  final String category;
  final String preferredChannel;
  final String? attachmentUrl;

  Map<String, dynamic> toJson() => {
    'message': message,
    'category': category,
    'preferredChannel': preferredChannel,
    if (attachmentUrl != null) 'attachmentUrl': attachmentUrl,
  };
}

final class SupportTicketResult {
  const SupportTicketResult({
    required this.accepted,
    required this.ticketId,
    required this.message,
    this.createdAt,
  });

  final bool accepted;
  final String ticketId;
  final String message;
  final DateTime? createdAt;

  factory SupportTicketResult.fromJson(Map<String, dynamic> json) {
    return SupportTicketResult(
      accepted: json['accepted'] as bool? ?? true,
      ticketId: json['ticketId'] as String? ?? 'HL-84920',
      message:
          json['message'] as String? ?? 'Support request accepted successfully',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : DateTime.now(),
    );
  }
}

final class SupportFaqItem {
  const SupportFaqItem({
    required this.id,
    required this.question,
    required this.answer,
    required this.category,
  });

  final String id;
  final String question;
  final String answer;
  final String category;
}

enum FeedbackCategory { feedback, suggestion }

final class FeedbackThread {
  const FeedbackThread({
    required this.id,
    required this.ticketNumber,
    required this.category,
    required this.subject,
    required this.status,
    required this.photoCount,
    required this.messages,
  });

  final String id;
  final String ticketNumber;
  final FeedbackCategory category;
  final String subject;
  final String status;
  final int photoCount;
  final List<({bool fromSupport, String body})> messages;

  factory FeedbackThread.fromJson(Map<String, dynamic> json) {
    final counts = json['_count'];
    final messages = json['messages'] as List? ?? const [];
    return FeedbackThread(
      id: json['id'] as String,
      ticketNumber: json['ticketNumber'] as String,
      category: json['category'] == 'SUGGESTION'
          ? FeedbackCategory.suggestion
          : FeedbackCategory.feedback,
      subject: json['subject'] as String,
      status: json['status'] as String,
      photoCount: counts is Map ? counts['photos'] as int? ?? 0 : 0,
      messages: [
        for (final message in messages.whereType<Map>())
          (
            fromSupport: message['senderType'] == 'STAFF',
            body: message['body'] as String,
          ),
      ],
    );
  }
}
