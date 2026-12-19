import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/screens/chat_list_screen.dart';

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

  testWidgets('search and All, Status, Bookings controls remain usable', (
    tester,
  ) async {
    await open(tester);
    expect(find.text('Pine Cafe').hitTestable(), findsOneWidget);
    await tester.tap(find.byTooltip('Search conversations'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const ValueKey('chat-search')), 'Lake');
    await tester.pumpAndSettle();
    expect(find.text('Pine Cafe').hitTestable(), findsNothing);
    expect(find.text('Lake Hotel').hitTestable(), findsOneWidget);
    await tester.tap(find.text('Status').hitTestable());
    await tester.pumpAndSettle();
    expect(find.text('No business statuses yet').hitTestable(), findsOneWidget);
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
  testWidgets(
    'Chat header keeps Profile and Search and supports swiping filters',
    (tester) async {
      await open(tester);
      expect(find.text('Chat'), findsOneWidget);
      expect(find.byTooltip('Notifications'), findsNothing);
      expect(find.byTooltip('Profile'), findsOneWidget);
      expect(find.byTooltip('Search conversations'), findsOneWidget);
      final top = tester.getTopLeft(find.byType(TabBar));
      await tester.fling(find.byType(TabBarView), const Offset(-350, 0), 700);
      await tester.pumpAndSettle();
      expect(
        find.text('No business statuses yet').hitTestable(),
        findsOneWidget,
      );
      expect(tester.getTopLeft(find.byType(TabBar)), top);
      expect(tester.takeException(), isNull);
    },
  );
}
