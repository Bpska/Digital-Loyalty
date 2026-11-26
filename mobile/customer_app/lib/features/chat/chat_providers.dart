import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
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
  static String? _workingBaseUrl;
  static String? get workingBaseUrl => _workingBaseUrl;

  static Future<Response<dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? queryParameters,
    dynamic data,
  }) async {
    final candidates = <String>[
      if (_workingBaseUrl != null) _workingBaseUrl!,
      ...AppEnvironment.candidateBaseUrls.where((u) => u != _workingBaseUrl),
    ];

    DioException? lastErr;
    for (final baseUrl in candidates) {
      final dio = Dio(
        BaseOptions(
          baseUrl: baseUrl,
          connectTimeout: const Duration(seconds: 3),
          receiveTimeout: const Duration(seconds: 6),
          headers: const {'Accept': 'application/json'},
        ),
      );
      try {
        final res = await dio.request<dynamic>(
          path,
          data: data,
          queryParameters: queryParameters,
          options: Options(method: method),
        );
        _workingBaseUrl = baseUrl;
        return res;
      } on DioException catch (e) {
        lastErr = e;
        if (e.response != null && (e.response!.statusCode ?? 500) < 500) rethrow;
      }
    }
    throw lastErr ?? Exception('Unable to connect to Lane Chat server');
  }
}

Future<Map<String, dynamic>> _fetchChatFeed(AuthUser? user) async {
  final res = await LaneChatApiClient.request(
    'GET',
    '/customer/chat/feed',
    queryParameters: {
      if (user?.id != null && user!.id.isNotEmpty) 'customerId': user.id,
      if (user?.phone != null && user!.phone!.isNotEmpty) 'customerPhone': user.phone,
    },
  );
  if (res.data is Map<String, dynamic>) {
    return res.data as Map<String, dynamic>;
  }
  return const {'threads': [], 'statuses': [], 'campaigns': [], 'availableBusinesses': []};
}

final chatFeedStreamProvider =
    StreamProvider.autoDispose<Map<String, dynamic>>((ref) async* {
  final user = ref.watch(currentUserProvider);
  try {
    yield await _fetchChatFeed(user);
  } catch (_) {
    yield const {'threads': [], 'statuses': [], 'campaigns': [], 'availableBusinesses': []};
  }
  await for (final _ in Stream<void>.periodic(const Duration(seconds: 3))) {
    try {
      yield await _fetchChatFeed(user);
    } catch (_) {}
  }
});

final chatListStreamProvider = Provider.autoDispose<AsyncValue<List<Map<String, dynamic>>>>((ref) {
  return ref.watch(chatFeedStreamProvider).whenData((feed) {
    final raw = feed['threads'];
    if (raw is List) {
      return raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
    }
    return <Map<String, dynamic>>[];
  });
});

final statusesStreamProvider = Provider.autoDispose<AsyncValue<List<Map<String, dynamic>>>>((ref) {
  return ref.watch(chatFeedStreamProvider).whenData((feed) {
    final raw = feed['statuses'];
    if (raw is List) {
      return raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
    }
    return <Map<String, dynamic>>[];
  });
});

final availableBusinessesProvider = Provider.autoDispose<List<Map<String, dynamic>>>((ref) {
  final feed = ref.watch(chatFeedStreamProvider).value;
  final raw = feed?['availableBusinesses'];
  if (raw is List) {
    return raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }
  return const [];
});

Future<List<Map<String, dynamic>>> _fetchThreadMessages(String chatId) async {
  final res = await LaneChatApiClient.request('GET', '/customer/chat/threads/$chatId');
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

final chatMessagesStreamProvider =
    StreamProvider.autoDispose.family<List<Map<String, dynamic>>, String>((ref, chatId) async* {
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

  Future<void> sendMessage(
    String chatId,
    String text, {
    String type = 'text',
    Map<String, dynamic>? metadata,
  }) async {
    if (text.trim().isEmpty && type == 'text') return;
    await LaneChatApiClient.request(
      'POST',
      '/customer/chat/threads/$chatId/messages',
      data: {
        'text': text.trim(),
        'sender': 'CUSTOMER',
        'senderName': _user?.name ?? 'Customer',
      },
    );
    try {
      _ref.invalidate(chatMessagesStreamProvider(chatId));
      _ref.invalidate(chatFeedStreamProvider);
    } catch (_) {}
  }

  Future<void> markAsRead(String chatId) async {
    try {
      await LaneChatApiClient.request(
        'POST',
        '/customer/chat/threads/$chatId/seen',
        data: {'reader': 'CUSTOMER'},
      );
      _ref.invalidate(chatFeedStreamProvider);
      _ref.invalidate(chatMessagesStreamProvider(chatId));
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
