import 'dart:convert';
import 'package:drift/native.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';

void main() {
  test('CustomerActivityTracker blocks collection when declined and purges queued events on withdrawal', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final db = AppDatabase.forTesting(NativeDatabase.memory());
    final env = AppEnvironment(
      flavor: AppFlavor.dev,
      apiBaseUrl: Uri.parse(AppEnvironment.loopbackApiUrl),
      allowFakeRepositories: true,
    );
    final api = ApiClient(
      environment: env,
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
    );
    final tracker = CustomerActivityTracker(api: api, db: db);

    // 1. Default consent is false (opt-in required)
    expect(tracker.screenTimeConsent, isFalse);
    expect(tracker.cartAnalyticsConsent, isFalse);

    await tracker.setCustomer('cust-1');
    tracker.onScreenChanged('HotelBooking', routePath: '/hotel/book');
    await tracker.trackCartAdd(
      cartKey: 'hotel:1',
      cartItemKey: 'room:1',
      itemType: 'HOTEL',
      itemName: 'Suite',
    );

    // Nothing queued while consent is declined
    expect(await db.readCache('activity_screens_queue:cust-1'), isNull);
    expect(await db.readCache('activity_cart_queue:cust-1'), isNull);

    // 2. Grant consent -> events queue locally
    await tracker.setConsents(screenTimeConsent: true, cartAnalyticsConsent: true);
    await tracker.trackCartAdd(
      cartKey: 'hotel:1',
      cartItemKey: 'room:1',
      itemType: 'HOTEL',
      itemName: 'Suite',
    );
    final queuedCartRaw = await db.readCache('activity_cart_queue:cust-1');
    expect(queuedCartRaw, isNotNull);
    expect((jsonDecode(queuedCartRaw!) as List).length, 1);

    // 3. Withdraw consent -> queued uploads are immediately purged
    await tracker.setConsents(screenTimeConsent: false, cartAnalyticsConsent: false);
    expect(await db.readCache('activity_screens_queue:cust-1'), isNull);
    expect(await db.readCache('activity_cart_queue:cust-1'), isNull);

    tracker.dispose();
    await db.close();
  });
}
