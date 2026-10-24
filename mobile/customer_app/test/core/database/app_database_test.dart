import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';

void main() {
  late AppDatabase db;

  setUp(() {
    db = AppDatabase.forTesting(NativeDatabase.memory());
  });

  tearDown(() async {
    await db.close();
  });

  test('writes and reads cache entries with metadata', () async {
    await db.writeCache(
      'account:user1:dashboard',
      '{"balance": 150}',
      isPrivate: true,
      scope: 'user1',
    );
    await db.writeCache(
      'merchant:masala-brew:info',
      '{"name": "Masala Brew"}',
      isPrivate: false,
    );

    final userCache = await db.readCacheEntry('account:user1:dashboard');
    expect(userCache, isNotNull);
    expect(userCache!.payload, '{"balance": 150}');
    expect(userCache.isPrivate, isTrue);
    expect(userCache.scope, 'user1');

    final merchantCache = await db.readCacheEntry('merchant:masala-brew:info');
    expect(merchantCache, isNotNull);
    expect(merchantCache!.payload, '{"name": "Masala Brew"}');
    expect(merchantCache.isPrivate, isFalse);
  });

  test('clearPrivateCache removes private and account-scoped entries while keeping public', () async {
    await db.writeCache('account:user1:dashboard', '{"cards": 3}', isPrivate: true, scope: 'user1');
    await db.writeCache('account:user1:wallet', '{"points": 200}', isPrivate: true, scope: 'user1');
    await db.writeCache('merchant:hotel_101:details', '{"stars": 4}', isPrivate: false);

    final deleted = await db.clearPrivateCache(accountId: 'user1');
    expect(deleted, 2);

    expect(await db.readCache('account:user1:dashboard'), isNull);
    expect(await db.readCache('account:user1:wallet'), isNull);
    expect(await db.readCache('merchant:hotel_101:details'), isNotNull);
  });

  test('clearing private cache without specific accountId clears all account:* keys', () async {
    await db.writeCache('account:userA:dash', 'dataA', isPrivate: true);
    await db.writeCache('account:userB:dash', 'dataB', isPrivate: true);
    await db.writeCache('public:menu:t1', 'menuData', isPrivate: false);

    await db.clearPrivateCache();

    expect(await db.readCache('account:userA:dash'), isNull);
    expect(await db.readCache('account:userB:dash'), isNull);
    expect(await db.readCache('public:menu:t1'), isNotNull);
  });
}
