import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('verify sqlite cipher support returns empty when sqlcipher is not compiled in', () async {
    // This test formally documents and verifies that standard SQLite on Android/Flutter
    // does not include SQLCipher by default unless sqlcipher_flutter_libs is linked.
    var cipherVersion = <dynamic>[];
    final db = NativeDatabase.memory(
      setup: (database) {
        try {
          cipherVersion = database.select('PRAGMA cipher_version;');
        } catch (_) {}
      },
    );

    // Opening memory db
    await db.ensureOpen(_TestExecutorUser());
    await db.close();

    // In standard environments without SQLCipher, cipher_version returns []
    // Therefore, our implementation avoids blindly asserting PRAGMA cipher and provides
    // graceful detection and scoped cache clearing on logout.
    expect(cipherVersion, isEmpty);
  });
}

class _TestExecutorUser extends QueryExecutorUser {
  @override
  Future<void> beforeOpen(QueryExecutor executor, OpeningDetails details) async {}

  @override
  int get schemaVersion => 1;
}
