import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

/// Installed only by main_owner_preview.dart. Normal mobile launches leave it null.
class OwnerPreviewRuntime extends ChangeNotifier {
  static OwnerPreviewRuntime? current;
  Map<String, dynamic> payload = {};
  Future<dynamic> Function(
    String method,
    String path,
    Map<String, dynamic>? query,
    dynamic data,
  )?
  transport;
  void Function(String action, Map<String, dynamic> data)? onAction;

  Map<String, dynamic> get profile =>
      Map<String, dynamic>.from(payload['profile'] as Map? ?? {});
  void update(Map<String, dynamic> next) {
    payload = next;
    notifyListeners();
  }

  Future<Response<dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? query,
    dynamic data,
  }) async {
    final result = await transport!(method, path, query, data);
    return Response(
      data: result,
      statusCode: 200,
      requestOptions: RequestOptions(path: path, method: method),
    );
  }

  void action(String action, [Map<String, dynamic> data = const {}]) =>
      onAction?.call(action, data);
  Dio createDio() {
    final dio = Dio();
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          try {
            final uri = Uri.parse(options.path);
            var path = uri.path.replaceFirst(RegExp(r'^/api/v1'), '');
            if (!path.startsWith('/')) path = '/$path';
            final response = await request(
              options.method,
              path,
              query: options.queryParameters,
              data: options.data,
            );
            handler.resolve(
              Response(
                data: response.data,
                statusCode: 200,
                requestOptions: options,
              ),
            );
          } catch (error) {
            handler.reject(DioException(requestOptions: options, error: error));
          }
        },
      ),
    );
    return dio;
  }
}
