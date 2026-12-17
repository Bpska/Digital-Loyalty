import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';

final customerActivityTrackerProvider = Provider<CustomerActivityTracker>((ref) {
  throw UnimplementedError('customerActivityTrackerProvider must be overridden in bootstrap');
});

class ActivityNavigatorObserver extends NavigatorObserver {
  ActivityNavigatorObserver(this._tracker);

  final CustomerActivityTracker _tracker;

  void _recordRoute(Route<dynamic>? route) {
    if (route == null) return;
    final rawName = route.settings.name;
    final label = (rawName != null && rawName.trim().isNotEmpty)
        ? rawName.trim()
        : route.runtimeType.toString();
    _tracker.onScreenChanged(label, routePath: rawName);
  }

  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPush(route, previousRoute);
    _recordRoute(route);
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPop(route, previousRoute);
    _recordRoute(previousRoute);
  }

  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) {
    super.didReplace(newRoute: newRoute, oldRoute: oldRoute);
    _recordRoute(newRoute);
  }
}

class CustomerActivityTracker with WidgetsBindingObserver {
  CustomerActivityTracker({
    required ApiClient api,
    required AppDatabase db,
    Duration idleTimeout = const Duration(seconds: 60),
    String platform = 'flutter',
  })  : _api = api,
        _db = db,
        _idleTimeout = idleTimeout,
        _platform = platform,
        _clientSessionId = _generateId('sess');

  final ApiClient _api;
  final AppDatabase _db;
  final Duration _idleTimeout;
  final String _platform;
  final String _clientSessionId;

  late final ActivityNavigatorObserver navigatorObserver = ActivityNavigatorObserver(this);

  String? _customerId;
  String? _activeScreenName;
  String? _activeRoutePath;
  String? _activeBusinessId;
  String? _activeBusinessCode;
  DateTime? _segmentStartedAt;
  DateTime? _lastInteractionAt;
  bool _pendingVisitCount = false;
  bool _isForeground = true;
  bool _isIdlePaused = false;
  bool _isFlushing = false;
  bool _observerAttached = false;
  bool _screenTimeConsent = true;
  bool _cartAnalyticsConsent = true;

  bool get screenTimeConsent => _screenTimeConsent;
  bool get cartAnalyticsConsent => _cartAnalyticsConsent;

  Future<void> setConsents({
    required bool screenTimeConsent,
    required bool cartAnalyticsConsent,
  }) async {
    _screenTimeConsent = screenTimeConsent;
    _cartAnalyticsConsent = cartAnalyticsConsent;
    final customerId = _customerId;
    if (!screenTimeConsent) {
      _idleTimer?.cancel();
      _segmentStartedAt = null;
      _pendingVisitCount = false;
      if (customerId != null && customerId.isNotEmpty) {
        await _db.deleteCache(_queueKey(customerId, 'screens'));
      }
    } else if (customerId != null && _isForeground && _activeScreenName != null && _segmentStartedAt == null) {
      _segmentStartedAt = DateTime.now().toUtc();
      _resetIdleTimer();
    }
    if (!cartAnalyticsConsent && customerId != null && customerId.isNotEmpty) {
      await _db.deleteCache(_queueKey(customerId, 'cart'));
    }
  }

  Timer? _idleTimer;
  Timer? _flushTimer;

  static final Random _rng = Random.secure();

  static String _generateId(String prefix) {
    final ts = DateTime.now().toUtc().microsecondsSinceEpoch;
    final salt = _rng.nextInt(1 << 20).toRadixString(36);
    return '$prefix-$ts-$salt';
  }

  void attachLifecycleObserver() {
    if (_observerAttached) return;
    WidgetsBinding.instance.addObserver(this);
    _observerAttached = true;
    _flushTimer ??= Timer.periodic(const Duration(seconds: 30), (_) {
      unawaited(flush());
    });
  }

  void dispose() {
    if (_observerAttached) {
      WidgetsBinding.instance.removeObserver(this);
      _observerAttached = false;
    }
    _idleTimer?.cancel();
    _flushTimer?.cancel();
  }

  Future<void> setCustomer(String? customerId) async {
    final normalized = customerId?.trim();
    if (normalized == _customerId) return;

    if (_customerId != null && _customerId!.isNotEmpty) {
      await _finalizeActiveSegment(stopReason: 'LOGOUT');
      await flush(customerIdOverride: _customerId);
    }

    _customerId = (normalized != null && normalized.isNotEmpty) ? normalized : null;
    _activeScreenName = _activeScreenName ?? 'Home';
    _segmentStartedAt = _customerId != null && _isForeground ? DateTime.now().toUtc() : null;
    _lastInteractionAt = DateTime.now().toUtc();
    _pendingVisitCount = _customerId != null;
    _isIdlePaused = false;

    if (_customerId != null) {
      _resetIdleTimer();
      await flush();
    } else {
      _idleTimer?.cancel();
    }
  }

  void markUserInteraction() {
    if (_customerId == null || !_isForeground) return;
    _lastInteractionAt = DateTime.now().toUtc();
    if (_isIdlePaused && _activeScreenName != null) {
      _isIdlePaused = false;
      _segmentStartedAt = DateTime.now().toUtc();
    }
    _resetIdleTimer();
  }

  void onScreenChanged(
    String screenName, {
    String? routePath,
    String? businessId,
    String? businessCode,
  }) {
    final cleanName = screenName.trim().isEmpty ? 'Screen' : screenName.trim();
    if (_activeScreenName == cleanName &&
        _activeBusinessId == businessId &&
        _activeBusinessCode == businessCode) {
      return;
    }

    unawaited(_switchScreen(
      cleanName,
      routePath: routePath,
      businessId: businessId,
      businessCode: businessCode,
    ));
  }

  Future<void> _switchScreen(
    String screenName, {
    String? routePath,
    String? businessId,
    String? businessCode,
  }) async {
    await _finalizeActiveSegment(stopReason: 'SCREEN_CHANGE');
    _activeScreenName = screenName;
    _activeRoutePath = routePath;
    _activeBusinessId = businessId;
    _activeBusinessCode = businessCode;
    _pendingVisitCount = true;
    _isIdlePaused = false;
    _lastInteractionAt = DateTime.now().toUtc();
    if (_customerId != null && _isForeground) {
      _segmentStartedAt = DateTime.now().toUtc();
      _resetIdleTimer();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _isForeground = true;
      _isIdlePaused = false;
      _lastInteractionAt = DateTime.now().toUtc();
      if (_customerId != null && _activeScreenName != null) {
        _segmentStartedAt = DateTime.now().toUtc();
        _resetIdleTimer();
      }
      unawaited(flush());
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached ||
        state == AppLifecycleState.hidden) {
      _isForeground = false;
      _idleTimer?.cancel();
      unawaited(() async {
        await _finalizeActiveSegment(stopReason: 'BACKGROUND');
        await flush();
      }());
    }
  }

  void _resetIdleTimer() {
    _idleTimer?.cancel();
    if (_customerId == null || !_isForeground) return;
    _idleTimer = Timer(_idleTimeout, () {
      _isIdlePaused = true;
      unawaited(_finalizeActiveSegment(stopReason: 'IDLE_TIMEOUT', endAt: _lastInteractionAt));
    });
  }

  Future<void> _finalizeActiveSegment({required String stopReason, DateTime? endAt}) async {
    final customerId = _customerId;
    final screenName = _activeScreenName;
    final startedAt = _segmentStartedAt;
    _segmentStartedAt = null;

    if (customerId == null || screenName == null || startedAt == null || !_screenTimeConsent) return;
    final endedAt = (endAt ?? DateTime.now().toUtc());
    final durationMs = endedAt.difference(startedAt).inMilliseconds.clamp(0, 3600000);
    final visitCount = _pendingVisitCount ? 1 : 0;
    _pendingVisitCount = false;

    if (durationMs <= 0 && visitCount == 0) return;

    await _enqueueScreenEvent(customerId, {
      'eventId': _generateId('scr'),
      'clientSessionId': _clientSessionId,
      'screenName': screenName,
      if (_activeRoutePath != null) 'routePath': _activeRoutePath,
      if (_activeBusinessId != null) 'businessId': _activeBusinessId,
      if (_activeBusinessCode != null) 'businessCode': _activeBusinessCode,
      'visitCount': visitCount,
      'activeDurationMs': durationMs,
      'startedAt': startedAt.toIso8601String(),
      'endedAt': endedAt.isBefore(startedAt) ? startedAt.toIso8601String() : endedAt.toIso8601String(),
      'stopReason': stopReason,
      'platform': _platform,
    });
  }

  Future<void> trackCartAdd({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        stage: 'IN_CART',
        eventType: 'CART_ADD',
      );

  Future<void> trackCartRemove({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        stage: 'REMOVED',
        eventType: 'CART_REMOVE',
      );

  Future<void> trackCheckoutStarted({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
    String? checkoutAttemptId,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        checkoutAttemptId: checkoutAttemptId,
        stage: 'CHECKOUT_STARTED',
        eventType: 'CHECKOUT_STARTED',
      );

  Future<void> trackOrderPending({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
    String? checkoutAttemptId,
    String? orderOrBookingId,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        checkoutAttemptId: checkoutAttemptId,
        orderOrBookingId: orderOrBookingId,
        stage: 'PENDING',
        eventType: 'ORDER_SUBMITTED',
      );

  Future<void> trackCheckoutFailure({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
    String? checkoutAttemptId,
    String? orderOrBookingId,
    String? reasonCode,
    String? reasonLabel,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        checkoutAttemptId: checkoutAttemptId,
        orderOrBookingId: orderOrBookingId,
        stage: 'FAILED',
        eventType: 'CHECKOUT_FAILED',
        reasonCode: reasonCode,
        reasonLabel: reasonLabel,
      );

  Future<void> trackOrderCompleted({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
    String? checkoutAttemptId,
    String? orderOrBookingId,
  }) =>
      _trackFunnel(
        cartKey: cartKey,
        cartItemKey: cartItemKey,
        itemType: itemType,
        itemName: itemName,
        businessId: businessId,
        businessCode: businessCode,
        itemId: itemId,
        quantity: quantity,
        amountPaise: amountPaise,
        checkoutAttemptId: checkoutAttemptId,
        orderOrBookingId: orderOrBookingId,
        stage: 'COMPLETED',
        eventType: 'ORDER_COMPLETED',
      );

  Future<void> _trackFunnel({
    required String cartKey,
    required String cartItemKey,
    required String itemType,
    required String itemName,
    required String stage,
    required String eventType,
    String? businessId,
    String? businessCode,
    String? itemId,
    int quantity = 1,
    int? amountPaise,
    String? checkoutAttemptId,
    String? orderOrBookingId,
    String? reasonCode,
    String? reasonLabel,
  }) async {
    final customerId = _customerId;
    if (customerId == null || customerId.isEmpty || !_cartAnalyticsConsent) return;

    await _enqueueCartEvent(customerId, {
      'dedupKey': _generateId('fnl'),
      'cartKey': cartKey,
      'cartItemKey': cartItemKey,
      if (businessId != null && businessId.isNotEmpty) 'businessId': businessId,
      if (businessCode != null && businessCode.isNotEmpty) 'businessCode': businessCode,
      'itemType': itemType,
      if (itemId != null && itemId.isNotEmpty) 'itemId': itemId,
      'itemName': itemName,
      'quantity': quantity,
      if (amountPaise != null) 'amountPaise': amountPaise,
      if (checkoutAttemptId != null) 'checkoutAttemptId': checkoutAttemptId,
      if (orderOrBookingId != null) 'orderOrBookingId': orderOrBookingId,
      'stage': stage,
      'eventType': eventType,
      if (reasonCode != null && reasonCode.isNotEmpty) 'reasonCode': reasonCode,
      if (reasonLabel != null && reasonLabel.isNotEmpty) 'reasonLabel': reasonLabel,
      'source': 'MOBILE',
      'occurredAt': DateTime.now().toUtc().toIso8601String(),
    });
    unawaited(flush());
  }

  String _queueKey(String customerId, String kind) => 'activity_${kind}_queue:$customerId';

  Future<List<Map<String, dynamic>>> _readQueue(String customerId, String kind) async {
    try {
      final raw = await _db.readCache(_queueKey(customerId, kind));
      if (raw == null || raw.isEmpty) return [];
      final decoded = jsonDecode(raw);
      if (decoded is List) {
        return decoded.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (_) {}
    return [];
  }

  Future<void> _writeQueue(String customerId, String kind, List<Map<String, dynamic>> items) async {
    if (items.isEmpty) {
      await _db.deleteCache(_queueKey(customerId, kind));
      return;
    }
    final capped = items.length > 500 ? items.sublist(items.length - 500) : items;
    await _db.writeCache(
      _queueKey(customerId, kind),
      jsonEncode(capped),
      isPrivate: true,
      scope: 'activity',
    );
  }

  Future<void> _enqueueScreenEvent(String customerId, Map<String, dynamic> event) async {
    final queue = await _readQueue(customerId, 'screens');
    queue.add(event);
    await _writeQueue(customerId, 'screens', queue);
  }

  Future<void> _enqueueCartEvent(String customerId, Map<String, dynamic> event) async {
    final queue = await _readQueue(customerId, 'cart');
    queue.add(event);
    await _writeQueue(customerId, 'cart', queue);
  }

  Future<void> flush({String? customerIdOverride}) async {
    final targetCustomerId = customerIdOverride ?? _customerId;
    if (targetCustomerId == null || targetCustomerId.isEmpty || _isFlushing) return;
    _isFlushing = true;
    try {
      if (_screenTimeConsent) {
        final screenQueue = await _readQueue(targetCustomerId, 'screens');
        if (screenQueue.isNotEmpty) {
          final batch = screenQueue.take(100).toList();
          await _api.dio.post('/customer/activity/screens/batch', data: {'events': batch});
          await _writeQueue(targetCustomerId, 'screens', screenQueue.skip(batch.length).toList());
        }
      } else {
        await _db.deleteCache(_queueKey(targetCustomerId, 'screens'));
      }

      if (_cartAnalyticsConsent) {
        final cartQueue = await _readQueue(targetCustomerId, 'cart');
        if (cartQueue.isNotEmpty) {
          final batch = cartQueue.take(50).toList();
          await _api.dio.post('/customer/activity/cart-events/batch', data: {'events': batch});
          await _writeQueue(targetCustomerId, 'cart', cartQueue.skip(batch.length).toList());
        }
      } else {
        await _db.deleteCache(_queueKey(targetCustomerId, 'cart'));
      }
    } catch (_) {
      // Keep queued offline in Drift SQLite for next sync under the original customerId.
    } finally {
      _isFlushing = false;
    }
  }
}
