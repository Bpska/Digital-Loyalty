import 'dart:async';
import 'dart:convert';
import 'dart:js_interop';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:web/web.dart' as web;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

const _channel = 'heylane.owner-preview';
final _runtime = OwnerPreviewRuntime();
final _pending = <String, Completer<dynamic>>{};
String? _instance;
int _sequence = 0;

void _send(String type, [Map<String, dynamic> body = const {}]) {
  web.window.parent?.postMessage(
    jsonEncode({
      'channel': _channel,
      'type': type,
      'instance': _instance,
      ...body,
    }).toJS,
    web.window.location.origin.toJS,
  );
}

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SemanticsBinding.instance.ensureSemantics();
  OwnerPreviewRuntime.current = _runtime;
  _runtime.transport = (method, path, query, data) async {
    final id = 'request-${++_sequence}';
    final completer = Completer<dynamic>();
    _pending[id] = completer;
    _send('request', {
      'id': id,
      'method': method,
      'path': path,
      'query': query,
      'data': data,
    });
    try {
      return await completer.future.timeout(const Duration(seconds: 20));
    } finally {
      _pending.remove(id);
    }
  };
  _runtime.onAction = (action, data) =>
      _send('action', {'action': action, 'data': data});
  web.window.addEventListener(
    'message',
    ((web.MessageEvent event) {
      if (event.origin != web.window.location.origin ||
          event.source != web.window.parent ||
          event.data == null ||
          !event.data.isA<JSString>()) {
        return;
      }
      try {
        final message =
            jsonDecode((event.data as JSString).toDart) as Map<String, dynamic>;
        if (message['channel'] != _channel) return;
        if (message['type'] == 'draft') {
          _instance = message['instance'] as String?;
          _runtime.update(Map<String, dynamic>.from(message['payload'] as Map));
          WidgetsBinding.instance.addPostFrameCallback(
            (_) => _send('rendered', {'revision': message['revision']}),
          );
        } else if (message['instance'] == _instance &&
            message['type'] == 'response') {
          final completer = _pending[message['id']];
          if (completer != null && !completer.isCompleted) {
            if (message['ok'] == true) {
              completer.complete(message['data']);
            } else {
              completer.completeError(
                StateError(
                  message['error']?.toString() ?? 'Preview request failed.',
                ),
              );
            }
          }
        }
      } catch (_) {
        /* Ignore messages outside the preview protocol. */
      }
    }).toJS,
  );
  runApp(
    ProviderScope(
      overrides: [
        sessionControllerProvider.overrideWith(_PreviewSession.new),
        hotelRepositoryProvider.overrideWith((ref) => NestHotelRepository(ref.watch(diningApiProvider))),
        diningApiProvider.overrideWith((ref) {
          final isolated = _runtime.createDio();
          final api = ApiClient(
            environment: AppEnvironment.dev(),
            sessionStore: SecureSessionStore(const FlutterSecureStorage()),
            onSessionExpired: () async {},
          );
          // No native auth, retries or network fallback in the preview.
          api.dio.interceptors.clear();
          api.dio.interceptors.addAll(isolated.interceptors);
          ref.onDispose(() => api.dio.close(force: true));
          return api;
        }),
      ],
      child: const _OwnerPreviewApp(),
    ),
  );
  _send('ready');
}

class _PreviewSession extends SessionController {
  @override
  FutureOr<AuthSession?> build() => null;
}

class _OwnerPreviewApp extends StatefulWidget {
  const _OwnerPreviewApp();

  @override
  State<_OwnerPreviewApp> createState() => _OwnerPreviewAppState();
}

class _OwnerPreviewAppState extends State<_OwnerPreviewApp> {
  late final TabBarScrollVisibilityController _scrollController;

  @override
  void initState() {
    super.initState();
    _scrollController = TabBarScrollVisibilityController();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: HeyLaneTheme.lightTheme,
    builder: (context, child) => HeyLaneTheme.readableText(context, child!),
    home: AnimatedBuilder(
      animation: _runtime,
      builder: (context, _) {
        if (_runtime.payload.isEmpty) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }
        final payload = _runtime.payload;
        return Stack(
          children: [
            NotificationListener<ScrollNotification>(
              onNotification: _scrollController.handleNotification,
              child: Navigator(
                key: ValueKey(
                  '${payload['businessId']}:${payload['branchId']}:${payload['category']}',
                ),
                onGenerateInitialRoutes: (_, _) => [
                  MaterialPageRoute<void>(
                    builder: (_) => AnimatedBuilder(
                      animation: _runtime,
                      builder: (_, _) => _buildProfile(),
                    ),
                  ),
                ],
              ),
            ),
            ValueListenableBuilder<bool>(
              valueListenable: _scrollController.visibility,
              builder: (_, isVisible, __) => HeyLaneFloatingTabBar(
                activeTab: HeyLaneTab.home,
                visible: isVisible,
                onTabSelected: (tab) {
                  _runtime.action('tab', {'tab': tab.label});
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        '${tab.label} is outside this business profile preview.',
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        );
      },
    ),
  );

  Widget _buildProfile() {
    final payload = _runtime.payload;
    final profile = _runtime.profile;
    final photos = (profile['heroMedia'] as List? ?? [])
        .whereType<Map>()
        .map((m) => m['url']?.toString() ?? '')
        .where((url) => url.isNotEmpty)
        .toList();
    return PlacePageScreen(
      businessId: payload['businessId']?.toString(),
      branchId: payload['branchId']?.toString(),
      businessType: payload['category']?.toString() ?? 'HOTEL',
      category: payload['category']?.toString() ?? 'HOTEL',
      categoryEyebrow: payload['eyebrow']?.toString() ?? '',
      placeName: payload['name']?.toString() ?? '',
      subtitle: profile['tagline']?.toString() ?? '',
      heroImageUrl: photos.isEmpty ? '' : photos.first,
      logoUrl: profile['logoUrl']?.toString(),
      coverPhotos: photos,
      description: profile['about']?.toString(),
      address: profile['address']?.toString(),
      phone: payload['phone']?.toString(),
      openingHours: profile['openingHours']?.toString(),
      openingHoursTimeFormat: profile['openingHoursTimeFormat']?.toString(),
      previewProfile: profile,
    );
  }
}
