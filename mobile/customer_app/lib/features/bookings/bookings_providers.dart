import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

final firestoreProvider = Provider<FirebaseFirestore>((ref) {
  return FirebaseFirestore.instance;
});

final bookingsStreamProvider = StreamProvider.autoDispose
    .family<QuerySnapshot, List<String>>((ref, statuses) {
  final uid = ref.watch(currentUserIdProvider);
  if (uid == null) return const Stream.empty();
  return ref.watch(firestoreProvider)
      .collection('bookings')
      .where('userId', isEqualTo: uid)
      .where('status', whereIn: statuses)
      .orderBy('createdAt', descending: true)
      .snapshots();
});
