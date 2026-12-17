import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';

void main() {
  const baseUrl = 'https://api.example.test/api/v1';

  Future<List<CategoryBannerImage>> load(String category, Object slides) {
    final dio = Dio(BaseOptions(baseUrl: baseUrl));
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          expect(
            options.uri.toString(),
            '$baseUrl/app/category-banners/$category',
          );
          handler.resolve(
            Response(
              requestOptions: options,
              data: <String, dynamic>{'slides': slides},
            ),
          );
        },
      ),
    );
    addTearDown(dio.close);
    final api = ApiClient(
      environment: AppEnvironment.devBackend(baseUrl: baseUrl),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
    final container = ProviderContainer(
      overrides: [diningApiProvider.overrideWithValue(api)],
    );
    addTearDown(container.dispose);
    return container.read(categoryBannersProvider(category).future);
  }

  test(
    'resolves starter and uploaded URLs and keeps valid campaign slides',
    () async {
      final images = await load('ride', [
        {
          'imageUrl': '/api/v1/app/category-banner-images/ride-1.jpg',
          'alt': 'Ride',
        },
        null,
        {'imageUrl': 'https://['},
        {'imageUrl': 'file:///banner.png'},
        {'imageUrl': 42},
        {
          'imageUrl': '/uploads/category-banners/campaign.png',
          'headline': 'Ride offer',
          'ctaLabel': 'Explore',
          'ctaDestination': 'https://example.test/offers',
        },
      ]);

      expect(images.map((image) => image.url), [
        '$baseUrl/app/category-banner-images/ride-1.jpg',
        'https://api.example.test/uploads/category-banners/campaign.png',
      ]);
      expect(images.first.alt, 'Ride');
      expect(images.last.headline, 'Ride offer');
      expect(images.last.ctaLabel, 'Explore');
      expect(images.last.ctaDestination, 'https://example.test/offers');
    },
  );

  test('handles empty or malformed slide lists', () async {
    expect(await load('cafe', []), isEmpty);
    expect(await load('restaurant', {'imageUrl': '/banner.png'}), isEmpty);
  });
}
