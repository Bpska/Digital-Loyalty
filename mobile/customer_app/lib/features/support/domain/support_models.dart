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
      message: json['message'] as String? ?? 'Support request accepted successfully',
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
