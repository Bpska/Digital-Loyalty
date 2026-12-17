import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';

final syncLegacyCircleProvider = FutureProvider.family<void, String>((
  ref,
  userId,
) async {
  final api = ref.watch(diningApiProvider);
  try {
    final existing = await FirebaseFirestore.instance
        .collection('follows')
        .where('followerId', isEqualTo: userId)
        .get()
        .timeout(const Duration(seconds: 2));
    final uuid = RegExp(
      r'^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$',
      caseSensitive: false,
    );
    final ids = existing.docs
        .map((doc) => doc.data()['followingId'])
        .whereType<String>()
        .where(uuid.hasMatch)
        .toSet()
        .toList();
    for (var start = 0; start < ids.length; start += 100) {
      if (!ref.mounted || ref.read(currentUserIdProvider) != userId) return;
      await api.dio.post<void>(
        '/customer/circle/following',
        data: {'userIds': ids.skip(start).take(100).toList()},
      );
    }
  } catch (_) {
    // The current circle still works when the legacy Firestore is unavailable.
  }
});

final circlePicksProvider = FutureProvider.autoDispose
    .family<Set<String>, String>((ref, branches) async {
      final userId = ref.watch(currentUserIdProvider);
      if (userId == null || branches.isEmpty) return const {};
      final api = ref.watch(diningApiProvider);
      await ref.watch(syncLegacyCircleProvider(userId).future);
      if (!ref.mounted) return const {};
      final branchIds = branches.split(',');
      const maxBranchIds = 130;
      final picked = <String>{};
      for (var offset = 0; offset < branchIds.length; offset += maxBranchIds) {
        if (!ref.mounted) return const {};
        final response = await api.dio.post<Map<String, dynamic>>(
          '/customer/circle/picks',
          data: {
            'branchIds': branchIds.skip(offset).take(maxBranchIds).toList(),
          },
        );
        picked.addAll((response.data?['branchIds'] as List).cast<String>());
      }
      return picked;
    });
