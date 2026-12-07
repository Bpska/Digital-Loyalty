import 'dart:io';
import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

Future<QueryExecutor> openAppDatabaseConnection(String encryptionKey) async {
  final directory = await getApplicationSupportDirectory();
  final file = File(p.join(directory.path, 'scanloyal.sqlite'));
  final escapedKey = encryptionKey.replaceAll("'", "''");
  return NativeDatabase.createInBackground(
    file,
    setup: (database) {
      try {
        final cipherRows = database.select('PRAGMA cipher_version;');
        if (cipherRows.isNotEmpty) {
          database.execute("PRAGMA key = '$escapedKey';");
        }
      } catch (_) {
        // Vanilla SQLite does not expose SQLCipher pragmas.
      }
    },
  );
}
