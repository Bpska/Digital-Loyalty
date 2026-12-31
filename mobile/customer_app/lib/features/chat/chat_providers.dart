import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';

final currentUserProvider = Provider<AuthUser?>((ref) {
  final session = ref.watch(sessionControllerProvider).value;
  return session?.user;
});

final currentUserIdProvider = Provider<String?>((ref) {
  return ref.watch(currentUserProvider)?.id;
});

class LaneChatApiClient {
  static ApiClient? _api;
  static void configure(ApiClient api) => _api = api;
  static String? get workingBaseUrl => _api?.dio.options.baseUrl;

  static Future<Response<dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? queryParameters,
    dynamic data,
    ProgressCallback? onSendProgress,
  }) async {
    final preview = OwnerPreviewRuntime.current;
    if (preview != null) {
      return preview.request(method, path, query: queryParameters, data: data);
    }
    final api = _api;
    if (api == null) throw StateError('Chat API is not initialized');
    return api.dio.request<dynamic>(
      path,
      data: data,
      queryParameters: queryParameters,
      options: Options(method: method),
      onSendProgress: onSendProgress,
    );
  }
}

// Legacy backend unreadCount is for the business inbox. Customer counts are
// derived from incoming unread messages when the explicit field is absent.
int customerUnreadCount(Map<String, dynamic> thread) {
  final explicit = thread['unreadCount_user'];
  if (explicit is num) return explicit.toInt();
  final messages = thread['messages'];
  if (messages is List) {
    return messages
        .whereType<Map>()
        .where(
          (message) =>
              message['sender'] == 'BUSINESS' && message['seen'] != true,
        )
        .length;
  }
  return 0;
}

bool isBookingThread(Map<String, dynamic> thread) {
  if (['booking', 'table', 'stay', 'appointment'].contains(thread['type'])) {
    return true;
  }
  final messages = thread['messages'];
  return messages is List &&
      messages.whereType<Map>().any((m) => m['type'] == 'booking_card');
}

List<Map<String, dynamic>> filterChatThreads(
  List<Map<String, dynamic>> threads, {
  int filter = 0,
  String query = '',
}) {
  final search = query.trim().toLowerCase();
  return threads.where((thread) {
    if (filter == 1 && customerUnreadCount(thread) == 0) return false;
    if (filter == 2 && !isBookingThread(thread)) return false;
    return search.isEmpty ||
        [thread['businessName'], thread['lastMessage']].whereType<String>().any(
          (value) => value.toLowerCase().contains(search),
        );
  }).toList();
}

Future<Map<String, dynamic>> _fetchChatFeed(AuthUser? user) async {
  final res = await LaneChatApiClient.request(
    'GET',
    '/customer/chat/feed',
    queryParameters: {
      if (user?.id != null && user!.id.isNotEmpty) 'customerId': user.id,
      if (user?.phone != null && user!.phone!.isNotEmpty)
        'customerPhone': user.phone,
    },
  );
  if (res.data is Map<String, dynamic>) {
    return res.data as Map<String, dynamic>;
  }
  return const {
    'threads': [],
    'statuses': [],
    'campaigns': [],
    'availableBusinesses': [],
  };
}

String _chatCacheKey(String userId) => 'heylane_chat_feed_cache_$userId';

Future<Map<String, dynamic>?> _readCachedChatFeed(String userId) async {
  try {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_chatCacheKey(userId));
    if (raw == null || raw.isEmpty) return null;
    final decoded = jsonDecode(raw);
    if (decoded is Map) return Map<String, dynamic>.from(decoded);
  } catch (_) {}
  return null;
}

Future<void> _writeCachedChatFeed(
  String userId,
  Map<String, dynamic> data,
) async {
  try {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_chatCacheKey(userId), jsonEncode(data));
  } catch (_) {}
}

final chatFeedStreamProvider = StreamProvider<Map<String, dynamic>>(
  (ref) async* {
    final user = ref.watch(currentUserProvider);
    if (user == null) {
      yield const {
        'threads': [],
        'statuses': [],
        'campaigns': [],
        'availableBusinesses': [],
      };
      return;
    }
    var hasLoaded = false;
    final cached = await _readCachedChatFeed(user.id);
    if (cached != null) {
      hasLoaded = true;
      yield cached;
    }
    while (true) {
      try {
        final data = await _fetchChatFeed(user);
        hasLoaded = true;
        unawaited(_writeCachedChatFeed(user.id, data));
        yield data;
      } catch (error, stack) {
        if (!hasLoaded) {
          yield* Stream<Map<String, dynamic>>.error(error, stack);
        }
      }
      await Future<void>.delayed(const Duration(seconds: 6));
      if (!ref.mounted) return;
    }
  },
);

bool hasChatMessages(Map<String, dynamic> thread) {
  final last = thread['lastMessage']?.toString().trim() ?? '';
  if (last.isNotEmpty) return true;
  final messages = thread['messages'];
  return messages is List && messages.isNotEmpty;
}

final chatListStreamProvider =
    Provider<AsyncValue<List<Map<String, dynamic>>>>((ref) {
      return ref.watch(chatFeedStreamProvider).whenData((feed) {
        final raw = feed['threads'];
        if (raw is List) {
          return raw
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .where(hasChatMessages)
              .toList();
        }
        return <Map<String, dynamic>>[];
      });
    });

final statusesStreamProvider =
    Provider<AsyncValue<List<Map<String, dynamic>>>>((ref) {
      return ref.watch(chatFeedStreamProvider).whenData((feed) {
        final raw = feed['statuses'];
        if (raw is List) {
          final now = DateTime.now();
          return raw
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .where((st) {
                final expStr = st['expiresAt']?.toString();
                final exp = expStr != null ? DateTime.tryParse(expStr) : null;
                if (exp != null) return exp.isAfter(now);
                final createdStr = st['createdAt']?.toString();
                final created = createdStr != null ? DateTime.tryParse(createdStr) : null;
                if (created != null) {
                  return created.add(const Duration(hours: 24)).isAfter(now);
                }
                return true;
              })
              .toList();
        }
        return <Map<String, dynamic>>[];
      });
    });

final availableBusinessesProvider =
    Provider.autoDispose<List<Map<String, dynamic>>>((ref) {
      final feed = ref.watch(chatFeedStreamProvider).value;
      final raw = feed?['availableBusinesses'];
      if (raw is List) {
        return raw
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
      return const [];
    });

Future<List<Map<String, dynamic>>> _fetchThreadMessages(String chatId) async {
  final res = await LaneChatApiClient.request(
    'GET',
    '/customer/chat/threads/$chatId',
  );
  final data = res.data;
  if (data is Map<String, dynamic>) {
    final thread = data['thread'];
    if (thread is Map && thread['messages'] is List) {
      final list = (thread['messages'] as List)
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      return list.reversed.toList();
    }
  }
  return <Map<String, dynamic>>[];
}

final chatMessagesStreamProvider = StreamProvider.autoDispose
    .family<List<Map<String, dynamic>>, String>((ref, chatId) async* {
      yield await _fetchThreadMessages(chatId);
      await for (final _ in Stream<void>.periodic(const Duration(seconds: 2))) {
        try {
          yield await _fetchThreadMessages(chatId);
        } catch (_) {}
      }
    });

class ChatService {
  final Ref _ref;
  final AuthUser? _user;

  ChatService(this._ref, this._user);

  Future<Map<String, dynamic>> sendMessage(
    String chatId,
    String text, {
    String type = 'text',
    Map<String, dynamic>? metadata,
  }) async {
    if (text.trim().isEmpty && type == 'text') {
      throw ArgumentError('Message is empty');
    }
    final response = await LaneChatApiClient.request(
      'POST',
      '/customer/chat/threads/$chatId/messages',
      data: {
        'text': text.trim(),
        'type': type,
        if (metadata != null) 'metadata': metadata,
        'sender': 'CUSTOMER',
        'senderName': _user?.name ?? 'Customer',
      },
    );
    try {
      _ref.invalidate(chatMessagesStreamProvider(chatId));
      _ref.invalidate(chatFeedStreamProvider);
    } catch (_) {}
    final message = response.data?['message'];
    if (message is! Map) throw StateError('Message was not accepted');
    return Map<String, dynamic>.from(message);
  }

  Future<void> markAsRead(String chatId) async {
    try {
      await LaneChatApiClient.request(
        'POST',
        '/customer/chat/threads/$chatId/seen',
        data: {'reader': 'CUSTOMER'},
      );
      _ref.invalidate(chatFeedStreamProvider);
    } catch (_) {}
  }

  Future<void> deleteThread(String chatId) async {
    await LaneChatApiClient.request(
      'DELETE',
      '/customer/chat/threads/$chatId',
    );
    try {
      _ref.invalidate(chatFeedStreamProvider);
    } catch (_) {}
  }

  Future<String> getOrCreateChat({
    required String businessId,
    required String businessName,
    String? businessLogo,
    String? initialMessage,
  }) async {
    final res = await LaneChatApiClient.request(
      'POST',
      '/customer/chat/threads',
      data: {
        'businessId': businessId,
        'customerId': _user?.id,
        'customerName': _user?.name ?? 'Guest User',
        'customerPhone': _user?.phone ?? '',
        'channel': 'LANE_CHAT',
        'sender': 'CUSTOMER',
        'senderName': _user?.name ?? 'Guest User',
        if (initialMessage != null && initialMessage.trim().isNotEmpty)
          'initialMessage': initialMessage.trim(),
      },
    );
    try {
      _ref.invalidate(chatFeedStreamProvider);
    } catch (_) {}
    final data = res.data;
    if (data is Map && data['thread'] is Map && data['thread']['id'] != null) {
      return data['thread']['id'].toString();
    }
    throw Exception('Failed to open chat thread');
  }
}

final chatServiceProvider = Provider<ChatService?>((ref) {
  final user = ref.watch(currentUserProvider);
  return ChatService(ref, user);
});
