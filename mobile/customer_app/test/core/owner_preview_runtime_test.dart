import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';

void main() {
  tearDown(() => OwnerPreviewRuntime.current = null);
  test('native app does not activate the owner preview runtime', () {
    expect(OwnerPreviewRuntime.current, isNull);
  });
  test('preview Dio routes all requests through its isolated bridge', () async {
    final runtime = OwnerPreviewRuntime();
    final calls = <String>[];
    runtime.transport = (method, path, query, data) async {
      calls.add('$method $path');
      return {'preview': true};
    };
    final response = await runtime.createDio().post<Map<String, dynamic>>(
      'https://api.example/api/v1/public/hotels/owned/book',
      data: {'guestName': 'Preview guest'},
    );
    expect(response.data?['preview'], isTrue);
    expect(calls, ['POST /public/hotels/owned/book']);
  });
  test('draft changes notify the shared app widget without saving', () {
    final runtime = OwnerPreviewRuntime();
    var changes = 0;
    runtime.addListener(() => changes++);
    runtime.update({
      'profile': {'about': 'First draft'},
    });
    runtime.update({
      'profile': {'about': 'Edited draft'},
    });
    expect(changes, 2);
    expect(runtime.profile['about'], 'Edited draft');
  });
}
