import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

part 'app_database.g.dart';

class CacheRecords extends Table {
  TextColumn get key => text()();
  TextColumn get payload => text()();
  DateTimeColumn get updatedAt => dateTime()();
  BoolColumn get isPrivate => boolean().withDefault(const Constant(false))();
  TextColumn get scope => text().nullable()();

  @override
  Set<Column<Object>> get primaryKey => {key};
}

class CacheEntry {
  const CacheEntry({
    required this.payload,
    required this.updatedAt,
    this.isPrivate = false,
    this.scope,
  });

  final String payload;
  final DateTime updatedAt;
  final bool isPrivate;
  final String? scope;
}

@DriftDatabase(tables: [CacheRecords])
class AppDatabase extends _$AppDatabase {
  AppDatabase._(super.executor);

  /// Visible for testing or custom memory executors.
  AppDatabase.forTesting(super.executor);

  static Future<AppDatabase> open({required String encryptionKey}) async {
    final directory = await getApplicationSupportDirectory();
    final file = File(p.join(directory.path, 'scanloyal.sqlite'));
    final escapedKey = encryptionKey.replaceAll("'", "''");
    final executor = NativeDatabase.createInBackground(
      file,
      setup: (database) {
        // Empirically verify if SQLCipher is present in the native SQLite binary
        try {
          final cipherRows = database.select('PRAGMA cipher_version;');
          if (cipherRows.isNotEmpty) {
            database.execute("PRAGMA key = '$escapedKey';");
          }
        } catch (_) {
          // Vanilla SQLite: cipher pragma unsupported
        }
      },
    );
    return AppDatabase._(executor);
  }

  @override
  int get schemaVersion => 2;

  @override
  MigrationStrategy get migration => MigrationStrategy(
        onCreate: (m) async {
          await m.createAll();
        },
        onUpgrade: (m, from, to) async {
          if (from < 2) {
            await m.addColumn(cacheRecords, cacheRecords.isPrivate);
            await m.addColumn(cacheRecords, cacheRecords.scope);
          }
        },
      );

  Future<String?> readCache(String key) async => (await (select(
    cacheRecords,
  )..where((row) => row.key.equals(key))).getSingleOrNull())?.payload;

  Future<CacheEntry?> readCacheEntry(String key) async {
    final row = await (select(
      cacheRecords,
    )..where((r) => r.key.equals(key))).getSingleOrNull();
    if (row == null) return null;
    return CacheEntry(
      payload: row.payload,
      updatedAt: row.updatedAt,
      isPrivate: row.isPrivate,
      scope: row.scope,
    );
  }

  Future<void> writeCache(
    String key,
    String payload, {
    bool isPrivate = false,
    String? scope,
    DateTime? updatedAt,
  }) =>
      into(cacheRecords).insertOnConflictUpdate(
        CacheRecordsCompanion.insert(
          key: key,
          payload: payload,
          updatedAt: updatedAt ?? DateTime.now(),
          isPrivate: Value(isPrivate),
          scope: Value(scope),
        ),
      );

  Future<int> deleteCache(String key) =>
      (delete(cacheRecords)..where((row) => row.key.equals(key))).go();

  Future<int> deleteCacheByPrefix(String prefix) =>
      (delete(cacheRecords)..where((row) => row.key.like('$prefix%'))).go();

  Future<int> clearPrivateCache({String? accountId}) =>
      (delete(cacheRecords)..where((row) {
        if (accountId != null && accountId.isNotEmpty) {
          return row.isPrivate.equals(true) |
              row.key.like('account:$accountId%') |
              row.scope.equals(accountId);
        }
        return row.isPrivate.equals(true) | row.key.like('account:%');
      })).go();

  Future<int> clearAllCache() => delete(cacheRecords).go();
}
