import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';

void main() {
  test(
    'booking pages retain the latest status and a link to the conversation',
    () {
      final bookings = bookingCardsForThreads([
        {
          'id': 'chat-one',
          'businessName': 'Pine Cafe',
          'messages': [
            {
              'id': 'request',
              'type': 'booking_card',
              'createdAt': '2026-11-29T10:00:00Z',
              'metadata': {
                'bookingId': 'one',
                'status': 'pending',
                'date': '2026-12-01',
              },
            },
            {
              'id': 'update',
              'type': 'booking_card',
              'createdAt': '2026-11-29T11:00:00Z',
              'metadata': {
                'bookingId': 'one',
                'status': 'CONFIRMED',
                'date': '2026-12-01',
              },
            },
          ],
        },
      ]);
      expect(bookings.length, 1);
      expect(bookings.single, containsPair('status', 'confirmed'));
      expect(bookings.single, containsPair('chatId', 'chat-one'));
    },
  );
  final threads = <Map<String, dynamic>>[
    {
      'id': 'cafe',
      'businessName': 'Pine Cafe',
      'lastMessage': 'Your coffee is ready',
      'unreadCount': 8,
      'messages': [
        {'sender': 'BUSINESS', 'seen': false},
        {'sender': 'CUSTOMER', 'seen': false},
      ],
    },
    {
      'id': 'hotel',
      'businessName': 'Lake Hotel',
      'lastMessage': 'Booking confirmed',
      'messages': [
        {'sender': 'BUSINESS', 'seen': true, 'type': 'booking_card'},
      ],
    },
  ];
  test('customer unread ignores the business unread counter', () {
    expect(customerUnreadCount(threads.first), 1);
    expect(customerUnreadCount(threads.last), 0);
    expect(filterChatThreads(threads, filter: 1).map((t) => t['id']), ['cafe']);
  });
  test(
    'booking cards appear under Bookings and search combines with filters',
    () {
      expect(
        filterChatThreads(
          threads,
          filter: 2,
          query: 'LAKE',
        ).map((t) => t['id']),
        ['hotel'],
      );
      expect(filterChatThreads(threads, filter: 1, query: 'ready').length, 1);
      expect(filterChatThreads(threads, filter: 1, query: 'Hotel'), isEmpty);
      expect(
        filterChatThreads(threads, query: 'confirmed').single['id'],
        'hotel',
      );
    },
  );
  test(
    'notification images and chat destinations survive cache serialization',
    () {
      final notification = AppNotification.fromJson({
        'id': 'chat:one:two',
        'title': 'Cafe',
        'body': 'Photo',
        'type': 'chat',
        'createdAt': '2026-11-29T10:00:00Z',
        'threadId': 'one',
        'imageUrl': '/uploads/chat/two.png',
      });
      final cached = AppNotification.fromJson(notification.toJson());
      expect(cached.type, NotificationType.chat);
      expect(cached.threadId, 'one');
      expect(cached.imageUrl, '/uploads/chat/two.png');
      expect(cached.copyWith(isRead: true).isRead, isTrue);
    },
  );
  test('unknown notification types use the system presentation', () {
    final notification = AppNotification.fromJson({
      'id': 'one',
      'title': 'Update',
      'body': 'Hello',
      'type': 'future-type',
      'createdAt': '2026-11-29T10:00:00Z',
    });
    expect(notification.type, NotificationType.system);
  });
}
