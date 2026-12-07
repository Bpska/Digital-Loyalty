import 'package:drift/drift.dart';

Future<QueryExecutor> openAppDatabaseConnection(String encryptionKey) async =>
    throw UnsupportedError(
      'Native customer cache is not used in the owner preview.',
    );
