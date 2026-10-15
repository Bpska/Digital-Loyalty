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

  @override
  Set<Column<Object>> get primaryKey => {key};
}

@DriftDatabase(tables: [CacheRecords])
class AppDatabase extends _$AppDatabase {
  AppDatabase._(super.executor);

  static Future<AppDatabase> open({required String encryptionKey}) async {
    final directory = await getApplicationSupportDirectory();
    final file = File(p.join(directory.path, 'scanloyal.sqlite'));
    final escapedKey = encryptionKey.replaceAll("'", "''");
    final executor = NativeDatabase.createInBackground(
      file,
      setup: (database) {
        assert(database.select('PRAGMA cipher;').isNotEmpty);
        database.execute("PRAGMA key = '$escapedKey';");
      },
    );
    return AppDatabase._(executor);
  }

  @override
  int get schemaVersion => 1;

  Future<String?> readCache(String key) async => (await (select(
    cacheRecords,
  )..where((row) => row.key.equals(key))).getSingleOrNull())?.payload;

  Future<void> writeCache(String key, String payload) =>
      into(cacheRecords).insertOnConflictUpdate(
        CacheRecordsCompanion.insert(
          key: key,
          payload: payload,
          updatedAt: DateTime.now(),
        ),
      );
}
