import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/notifications/domain/notification_models.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/screens/chat_list_screen.dart';

class _Inbox extends NotificationsController {
  @override
  Future<NotificationSnapshot> build() async => NotificationSnapshot(
    items: List.generate(
      35,
      (i) => AppNotification(
        id: '$i',
        title: 'Notification $i',
        body: 'An update from your neighborhood',
        type: NotificationType.system,
        createdAt: DateTime(2026),
      ),
    ),
    updatedAt: DateTime(2026),
  );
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

  testWidgets('Bookings switches directly to All and handles quick tab taps', (
    tester,
  ) async {
    await open(tester);
    await tester.tap(find.text('Bookings'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('All'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(
      find.byKey(const PageStorageKey('chats-1')).hitTestable(),
      findsNothing,
    );

    await tester.tap(find.text('Bookings'));
    await tester.pump(const Duration(milliseconds: 30));
    await tester.tap(find.text('All'));
    await tester.pumpAndSettle();
    expect(find.text('Pine Cafe').hitTestable(), findsOneWidget);
    expect(find.text('Lake Hotel').hitTestable(), findsOneWidget);
    expect(find.text('View my bookings').hitTestable(), findsNothing);
    expect(tester.takeException(), isNull);
  });
  testWidgets('Lane Chat opens a populated, scrollable Notifications list', (
    tester,
  ) async {
    await open(tester);
    expect(find.text('Lane Chat'), findsOneWidget);
    await tester.tap(find.byTooltip('Notifications'));
    await tester.pumpAndSettle();
    expect(find.text('Notification 0').hitTestable(), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Notification 20'), 330);
    expect(find.text('Notification 20').hitTestable(), findsOneWidget);
    expect(find.byTooltip('Notification options'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
