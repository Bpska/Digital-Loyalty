import 'dart:async';
import 'package:scanloyal_customer/features/notifications/notification_navigation.dart';
import 'dart:convert';
import 'dart:io';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
  debugPrint('Background message: ${message.messageId}');
}

class PushNotificationService {
  PushNotificationService._();
  static final instance = PushNotificationService._();

  final _messaging = FirebaseMessaging.instance;
  final _localNotifications = FlutterLocalNotificationsPlugin();
  ApiClient? _api;
  static final updates = StreamController<Map<String, dynamic>>.broadcast();
  static String? activeChatId;
  bool _navigationReady = false;
  Map<String, dynamic>? _pendingNavigation;

  void markNavigationReady() {
    _navigationReady = true;
    final pending = _pendingNavigation;
    _pendingNavigation = null;
    if (pending != null) _navigateFromData(pending);
  }

  void markNavigationUnavailable() { _navigationReady = false; }

  static const _channel = AndroidNotificationChannel(
    'heylane_notifications',
    'HeyLane Notifications',
    description: 'Notifications from HeyLane',
    importance: Importance.high,
  );

  void setApiClient(ApiClient api) => _api = api;

  Future<void> initialize() async {
    FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);

    await _setupLocalNotifications();
    _listenForegroundMessages();
    _listenNotificationTaps();

    _messaging.onTokenRefresh.listen((newToken) {
      _registerTokenWithBackend(newToken);
    });
    await _requestPermission();
  }

  Future<String?> getToken() => _messaging.getToken();

  Future<void> registerCurrentToken() async {
    try {
      final token = await _messaging.getToken();
      if (token != null) await _registerTokenWithBackend(token);
    } catch (error) {
      debugPrint('Push registration will retry later: $error');
    }
  }

  Future<void> _registerTokenWithBackend(String token) async {
    final api = _api;
    if (api == null || api.accessToken == null || api.accessToken!.isEmpty) return;
    try {
      final platform = Platform.isIOS ? 'IOS' : 'ANDROID';
      await api.dio.post(
        '/customer/push-devices',
        data: {'token': token, 'platform': platform},
      );
      debugPrint('FCM token registered with backend');
    } catch (e) {
      debugPrint('Failed to register FCM token: $e');
    }
  }

  Future<void> _requestPermission() async {
    final settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );
    debugPrint('Notification permission: ${settings.authorizationStatus}');
  }

  Future<void> _setupLocalNotifications() async {
    const androidSettings = AndroidInitializationSettings(
      'ic_stat_heylane',
    );
    const initSettings = InitializationSettings(
      android: androidSettings,
      iOS: DarwinInitializationSettings(
        requestAlertPermission: false,
        requestBadgePermission: false,
        requestSoundPermission: false,
      ),
    );

    await _localNotifications.initialize(
      settings: initSettings,
      onDidReceiveNotificationResponse: _onNotificationTap,
    );

    if (Platform.isAndroid) {
      await _localNotifications
          .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin
          >()
          ?.createNotificationChannel(_channel);
    }
  }

  void _listenForegroundMessages() {
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      updates.add(message.data);
      if (activeChatId != null && message.data['threadId'] == activeChatId) {
        return;
      }
      final notification = message.notification;
      if (notification == null) return;

      _localNotifications.show(
        id: notification.hashCode,
        title: notification.title,
        body: notification.body,
        notificationDetails: NotificationDetails(
          iOS: const DarwinNotificationDetails(),
          android: AndroidNotificationDetails(
            _channel.id,
            _channel.name,
            channelDescription: _channel.description,
            icon: 'ic_stat_heylane',
            importance: Importance.high,
            priority: Priority.high,
          ),
        ),
        payload: jsonEncode(message.data),
      );
    });
  }

  void _listenNotificationTaps() {
    FirebaseMessaging.onMessageOpenedApp.listen(_handleNotificationNavigation);

    _localNotifications.getNotificationAppLaunchDetails().then((details) {
      final response = details?.notificationResponse;
      if (details?.didNotificationLaunchApp == true && response != null) {
        _onNotificationTap(response);
      }
    });
    _messaging.getInitialMessage().then((message) {
      if (message != null) _handleNotificationNavigation(message);
    });
  }

  void _handleNotificationNavigation(RemoteMessage message) {
    debugPrint('Notification tapped: ${message.data}');
    _navigateFromData(message.data);
  }

  void _onNotificationTap(NotificationResponse response) {
    if (response.payload == null) return;
    debugPrint('Local notification tapped: ${response.payload}');
    try {
      final data = Map<String, dynamic>.from(jsonDecode(response.payload!));
      _navigateFromData(data);
    } catch (_) {}
  }

  void _navigateFromData(Map<String, dynamic> data) {
    updates.add(data);
    final context = AppShellController.shellNavigatorKey.currentContext;
    if (!_navigationReady || context == null) {
      _pendingNavigation = data;
      return;
    }
    openNotification(context, data);
  }
}
