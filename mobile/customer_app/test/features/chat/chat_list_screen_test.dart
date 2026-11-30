import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/screens/chat_list_screen.dart';

class _Inbox extends NotificationsController {
  @override
  Future<NotificationSnapshot> build() async =>
      NotificationSnapshot(items: [], updatedAt: DateTime(2026));
}

void main() {
  Future<void> open(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          notificationsControllerProvider.overrideWith(_Inbox.new),
          chatFeedStreamProvider.overrideWith(
            (ref) => Stream.value({
              'threads': [
                {
                  'id': 'cafe',
                  'businessName': 'Pine Cafe',
                  'lastMessage': 'Coffee is ready',
                  'unreadCount_user': 2,
                },
                {
                  'id': 'hotel',
                  'businessName': 'Lake Hotel',
                  'lastMessage': 'Booking confirmed',
                  'type': 'booking',
                  'unreadCount_user': 0,
                },
              ],
              'statuses': [],
              'availableBusinesses': [
                {'id': 'cafe', 'name': 'Pine Cafe', 'category': 'CAFE'},
                {'id': 'hotel', 'name': 'Lake Hotel', 'category': 'HOTEL'},
              ],
            }),
          ),
        ],
        child: const MaterialApp(home: ChatListScreen()),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('search and All, Unread, Bookings controls remain usable', (
    tester,
  ) async {
    await open(tester);
    expect(find.text('Pine Cafe').hitTestable(), findsOneWidget);
    await tester.enterText(find.byKey(const ValueKey('chat-search')), 'Lake');
    await tester.pumpAndSettle();
    expect(find.text('Pine Cafe').hitTestable(), findsNothing);
    expect(find.text('Lake Hotel').hitTestable(), findsOneWidget);
    await tester.tap(find.text('Unread').hitTestable());
    await tester.pumpAndSettle();
    expect(
      find.text('No matching conversations').hitTestable(),
      findsOneWidget,
    );
    await tester.tap(find.text('Bookings').hitTestable());
    await tester.pumpAndSettle();
    expect(find.text('Lake Hotel').hitTestable(), findsOneWidget);
    expect(find.text('View my bookings').hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('new chat opens a searchable list of real API businesses', (
    tester,
  ) async {
    await open(tester);
    await tester.tap(find.byTooltip('New chat'));
    await tester.pumpAndSettle();
    expect(find.text('New conversation'), findsOneWidget);
    final search = find.widgetWithText(TextField, 'Find a local place');
    await tester.enterText(search, 'Pine');
    await tester.pumpAndSettle();
    expect(find.text('Pine Cafe').hitTestable(), findsOneWidget);
    expect(find.text('Lake Hotel').hitTestable(), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
