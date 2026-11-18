import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';

/// Provider for the raw ApiClient — overridden in bootstrap() so the
/// ordering / dining layer has direct HTTP access when needed.
final diningApiProvider = Provider<ApiClient>(
  (ref) => throw UnimplementedError('Set in bootstrap'),
);
