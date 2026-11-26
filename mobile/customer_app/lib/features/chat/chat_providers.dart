import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';

final firestoreProvider = Provider<FirebaseFirestore>((_) => FirebaseFirestore.instance);

final currentUserProvider = Provider<AuthUser?>((ref) {
  final session = ref.watch(sessionControllerProvider).value;
  return session?.user;
});

final currentUserIdProvider = Provider<String?>((ref) {
  return ref.watch(currentUserProvider)?.id;
});

final chatListStreamProvider = StreamProvider.autoDispose<QuerySnapshot>((ref) {
  final uid = ref.watch(currentUserIdProvider);
  if (uid == null) return const Stream.empty();
  return ref.watch(firestoreProvider)
      .collection('chats')
      .where('participants', arrayContains: uid)
      .where('status', isEqualTo: 'active')
      .orderBy('lastMessageTime', descending: true)
      .snapshots();
});

final chatMessagesStreamProvider =
    StreamProvider.autoDispose.family<QuerySnapshot, String>((ref, chatId) {
  return ref.watch(firestoreProvider)
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .orderBy('timestamp', descending: true)
      .limit(30)
      .snapshots();
});

class ChatService {
  final FirebaseFirestore _db;
  final String _userId;

  ChatService(this._db, this._userId);

  Future<void> sendMessage(
    String chatId,
    String text, {
    String type = 'text',
    Map<String, dynamic>? metadata,
  }) async {
    if (text.trim().isEmpty && type == 'text') return;

    final batch = _db.batch();

    final messageRef = _db.collection('chats').doc(chatId).collection('messages').doc();
    batch.set(messageRef, {
      'senderId': _userId,
      'senderType': 'user',
      'text': text.trim(),
      'type': type,
      'metadata': metadata ?? {},
      'timestamp': FieldValue.serverTimestamp(),
      'readBy': [_userId],
      'status': 'sent',
    });

    final chatRef = _db.collection('chats').doc(chatId);
    batch.update(chatRef, {
      'lastMessage': type == 'text' ? text.trim() : '📎 $type',
      'lastMessageTime': FieldValue.serverTimestamp(),
      'lastMessageBy': _userId,
      'unreadCount_business': FieldValue.increment(1),
    });

    await batch.commit();
  }

  Future<void> markAsRead(String chatId) {
    return _db.collection('chats').doc(chatId).update({'unreadCount_user': 0});
  }

  Future<String> getOrCreateChat({
    required String businessId,
    required String businessName,
    String? businessLogo,
  }) async {
    final existingQuery = await _db
        .collection('chats')
        .where('participants', arrayContains: _userId)
        .where('businessId', isEqualTo: businessId)
        .limit(1)
        .get();

    if (existingQuery.docs.isNotEmpty) {
      return existingQuery.docs.first.id;
    }

    final newDoc = await _db.collection('chats').add({
      'participants': [_userId, businessId],
      'businessId': businessId,
      'businessName': businessName,
      'businessLogo': businessLogo ?? '',
      'lastMessage': '',
      'lastMessageTime': FieldValue.serverTimestamp(),
      'lastMessageBy': _userId,
      'unreadCount_user': 0,
      'unreadCount_business': 0,
      'status': 'active',
      'createdAt': FieldValue.serverTimestamp(),
    });
    return newDoc.id;
  }
}

final chatServiceProvider = Provider.autoDispose<ChatService?>((ref) {
  final uid = ref.watch(currentUserIdProvider);
  if (uid == null) return null;
  return ChatService(ref.watch(firestoreProvider), uid);
});
