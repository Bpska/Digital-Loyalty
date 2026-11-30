import 'package:flutter/cupertino.dart';
import 'package:scanloyal_customer/screens/chat_thread_screen.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

void openNotification(BuildContext context, Map<String, dynamic> data) {
  final threadId = data['threadId']?.toString();
  final link = Uri.tryParse(data['deepLink']?.toString() ?? '');
  final linkedThread =
      link?.pathSegments.length == 3 &&
          link!.pathSegments[0] == 'chat' &&
          link.pathSegments[1] == 'thread'
      ? link.pathSegments.last
      : null;
  final thread = threadId ?? linkedThread;
  final navigator = Navigator.of(context, rootNavigator: true);
  if (thread != null && thread.isNotEmpty) {
    navigator.push(
      CupertinoPageRoute<void>(
        builder: (_) => ChatThreadScreen(
          chatId: thread,
          placeName:
              data['businessName']?.toString() ??
              data['title']?.toString() ??
              'Chat',
        ),
      ),
    );
    return;
  }
  final type = data['type']?.toString();
  if (type == 'booking' || link?.path.startsWith('/bookings') == true) {
    navigator.push(
      CupertinoPageRoute<void>(builder: (_) => const MyBookingsScreen()),
    );
  } else if (data['businessId'] != null) {
    navigator.push(
      CupertinoPageRoute<void>(
        builder: (_) => PlacePageScreen(
          businessId: data['businessId'].toString(),
          branchId: data['branchId']?.toString(),
        ),
      ),
    );
  } else if (type == 'chat' || link?.path.startsWith('/chat') == true) {
    navigator.popUntil((route) => route.isFirst);
    AppShellController.selectTab(HeyLaneTab.chat);
  } else if (['reward', 'offer', 'passes'].contains(type) ||
      link?.path.startsWith('/rewards') == true) {
    navigator.popUntil((route) => route.isFirst);
    AppShellController.selectTab(HeyLaneTab.passes);
  } else if (link?.path == '/lane-map') {
    navigator.popUntil((route) => route.isFirst);
    AppShellController.selectTab(HeyLaneTab.laneMaps);
  }
}
