import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/image/app_image_cache_config.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/network/retry_interceptor.dart';
import 'package:scanloyal_customer/core/pagination/paginated_list_manager.dart';
import 'package:scanloyal_customer/core/utils/debouncer.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';

void main() {
  group('1. ImageUrlOptimizer — Server Thumbnail Generation', () {
    test('generates appropriately sized Unsplash thumbnails for all categories', () {
      const rawUrl = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2000&q=100';

      final logoUrl = ImageUrlOptimizer.getThumbnailUrl(rawUrl, category: ImageCategory.logo);
      expect(logoUrl, contains('w=${ImageCategory.logo.width}'));
      expect(logoUrl, contains('h=${ImageCategory.logo.height}'));

      final menuUrl = ImageUrlOptimizer.getThumbnailUrl(rawUrl, category: ImageCategory.menuItem);
      expect(menuUrl, contains('w=${ImageCategory.menuItem.width}'));

      final merchantUrl = ImageUrlOptimizer.getThumbnailUrl(rawUrl, category: ImageCategory.merchantCard);
      expect(merchantUrl, contains('w=${ImageCategory.merchantCard.width}'));

      final hotelUrl = ImageUrlOptimizer.getThumbnailUrl(rawUrl, category: ImageCategory.hotelResult);
      expect(hotelUrl, contains('w=${ImageCategory.hotelResult.width}'));
    });

    test('optimizes Google user content URLs with size query', () {
      const googleUrl = 'https://lh3.googleusercontent.com/aida-public/sample-image';
      final thumb = ImageUrlOptimizer.getThumbnailUrl(googleUrl, category: ImageCategory.logo);
      expect(thumb, contains('=w120-h120-c'));
    });

    test('optimizes Cloudinary URLs with dynamic transformations', () {
      const cloudinaryUrl = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
      final thumb = ImageUrlOptimizer.getThumbnailUrl(cloudinaryUrl, category: ImageCategory.menuItem);
      expect(thumb, contains('/upload/c_fill,w_240,h_200,f_auto,q_auto/sample.jpg'));
    });

    test('optimizes generic image servers with w and h query parameters', () {
      const genericUrl = 'https://api.scanloyal.com/images/property_123.jpg';
      final thumb = ImageUrlOptimizer.getThumbnailUrl(genericUrl, category: ImageCategory.hotelResult);
      expect(thumb, contains('w=600'));
      expect(thumb, contains('h=360'));
    });
  });

  group('2. AppImageCacheConfig — Bounded Memory Caching & Decode Sizing', () {
    test('initializes bounded image cache limits', () {
      AppImageCacheConfig.configureBoundedImageCache(maxCount: 150, maxSizeBytes: 50 * 1024 * 1024);
      final cache = PaintingBinding.instance.imageCache;
      expect(cache.maximumSize, equals(150));
      expect(cache.maximumSizeBytes, equals(50 * 1024 * 1024));
    });

    testWidgets('calculates decode dimensions capped by device pixel ratio', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) {
              final (cacheW, cacheH) = AppImageCacheConfig.calculateDecodeDimensions(
                context: context,
                displayWidth: 300,
                displayHeight: 200,
                maxPixelRatio: 2.5,
              );
              // In widget test default DPR is typically 3.0 or 1.0, capped at maxPixelRatio (2.5) or less
              expect(cacheW, isNotNull);
              expect(cacheH, isNotNull);
              expect(cacheW! <= (300 * 2.5).round(), isTrue);
              return const SizedBox();
            },
          ),
        ),
      );
    });
  });

  group('3. SafeRetryInterceptor — Timeouts, Idempotency & Safe Retries', () {
    test('retries safe GET requests on transient connection timeout', () async {
      final dio = Dio();
      var attempts = 0;

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            attempts++;
            if (attempts <= 2) {
              handler.reject(
                DioException(
                  requestOptions: options,
                  type: DioExceptionType.connectionTimeout,
                ),
                true,
              );
            } else {
              handler.resolve(
                Response(
                  requestOptions: options,
                  data: {'status': 'ok'},
                  statusCode: 200,
                ),
              );
            }
          },
        ),
      );

      dio.interceptors.add(
        SafeRetryInterceptor(
          dio: dio,
          maxRetries: 2,
          initialDelay: const Duration(milliseconds: 10),
          maxDelay: const Duration(milliseconds: 50),
        ),
      );

      final response = await dio.get<Map<String, dynamic>>('https://api.scanloyal.com/hotels');
      expect(response.statusCode, equals(200));
      expect(attempts, equals(3)); // Initial + 2 retries
    });

    test('refuses to automatically retry non-idempotent transaction writes (POST without Idempotency-Key)', () async {
      final dio = Dio();
      var attempts = 0;

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            attempts++;
            handler.reject(
              DioException(
                requestOptions: options,
                type: DioExceptionType.connectionTimeout,
              ),
              true,
            );
          },
        ),
      );

      dio.interceptors.add(
        SafeRetryInterceptor(
          dio: dio,
          maxRetries: 2,
          initialDelay: const Duration(milliseconds: 10),
        ),
      );

      try {
        await dio.post<Map<String, dynamic>>(
          'https://api.scanloyal.com/transactions/charge',
          data: {'amount': 500},
        );
        fail('Should have thrown DioException');
      } on DioException {
        // Must NOT retry unsafe POST transaction write
        expect(attempts, equals(1));
      }
    });

    test('permits bounded retries for idempotent writes when Idempotency-Key is verified', () async {
      final dio = Dio();
      var attempts = 0;

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            attempts++;
            if (attempts == 1) {
              handler.reject(
                DioException(
                  requestOptions: options,
                  type: DioExceptionType.connectionError,
                ),
                true,
              );
            } else {
              handler.resolve(
                Response(
                  requestOptions: options,
                  data: {'bookingId': 'bk-123'},
                  statusCode: 200,
                ),
              );
            }
          },
        ),
      );

      dio.interceptors.add(
        SafeRetryInterceptor(
          dio: dio,
          maxRetries: 2,
          initialDelay: const Duration(milliseconds: 10),
        ),
      );

      final response = await dio.post<Map<String, dynamic>>(
        'https://api.scanloyal.com/bookings/hold',
        options: Options(headers: {'Idempotency-Key': 'uuid-idempotent-key-123'}),
      );
      expect(response.statusCode, equals(200));
      expect(attempts, equals(2));
    });

    test('does NOT retry 4xx errors (client errors)', () async {
      final dio = Dio();
      var attempts = 0;

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            attempts++;
            handler.reject(
              DioException(
                requestOptions: options,
                type: DioExceptionType.badResponse,
                response: Response(
                  requestOptions: options,
                  statusCode: 404,
                ),
              ),
              true,
            );
          },
        ),
      );

      dio.interceptors.add(
        SafeRetryInterceptor(
          dio: dio,
          maxRetries: 2,
          initialDelay: const Duration(milliseconds: 10),
        ),
      );

      try {
        await dio.get<void>('https://api.scanloyal.com/not-found');
      } catch (_) {
        expect(attempts, equals(1)); // Never retry 404
      }
    });
  });

  group('4. SearchQueryCoordinator & Debouncing — Rapid Search & Cancellation', () {
    test('debounces rapid search input and cancels obsolete requests', () async {
      final coordinator = SearchQueryCoordinator<String>(
        debounceDuration: const Duration(milliseconds: 50),
      );

      final results = <String>[];
      final cancelledTokens = <CancelToken>[];

      void performSearch(String text) {
        coordinator.submitQuery(
          query: text,
          searchAction: (query, cancelToken) async {
            cancelToken.whenCancel.then((_) => cancelledTokens.add(cancelToken));
            await Future<void>.delayed(const Duration(milliseconds: 30));
            if (cancelToken.isCancelled) {
              throw DioException(
                requestOptions: RequestOptions(path: '/search'),
                type: DioExceptionType.cancel,
              );
            }
            return 'Results for: $query';
          },
          onResult: (res) => results.add(res),
        );
      }

      // Simulate rapid typing: "h", "ho", "hot", "hotel"
      performSearch('h');
      await Future<void>.delayed(const Duration(milliseconds: 10));
      performSearch('ho');
      await Future<void>.delayed(const Duration(milliseconds: 10));
      performSearch('hot');
      await Future<void>.delayed(const Duration(milliseconds: 10));
      performSearch('hotel');

      // Wait for debounce and execution
      await Future<void>.delayed(const Duration(milliseconds: 150));

      // Only the final debounced search query ('hotel') should have executed to completion
      expect(results.length, equals(1));
      expect(results.first, equals('Results for: hotel'));

      coordinator.dispose();
    });

    test('ignores obsolete response if newer search was submitted before it returned', () async {
      final coordinator = SearchQueryCoordinator<String>(
        debounceDuration: const Duration(milliseconds: 10),
      );

      final received = <String>[];

      // Query 1: slow response (80ms)
      coordinator.submitQuery(
        query: 'slow',
        searchAction: (query, cancelToken) async {
          await Future<void>.delayed(const Duration(milliseconds: 80));
          return query;
        },
        onResult: (res) => received.add(res),
      );

      await Future<void>.delayed(const Duration(milliseconds: 25));

      // Query 2: fast response (20ms)
      coordinator.submitQuery(
        query: 'fast',
        searchAction: (query, cancelToken) async {
          await Future<void>.delayed(const Duration(milliseconds: 20));
          return query;
        },
        onResult: (res) => received.add(res),
      );

      await Future<void>.delayed(const Duration(milliseconds: 120));

      // Only 'fast' should have been accepted, obsolete 'slow' response was dropped
      expect(received, equals(['fast']));
      coordinator.dispose();
    });
  });

  group('5. PaginatedListManager — Stable Ordering, Deduplication, Error & Refresh Preservation', () {
    test('deduplicates items by ID and preserves stable ordering', () async {
      final manager = PaginatedListManager<Map<String, dynamic>>(
        idSelector: (item) => item['id'] as String,
        comparator: (a, b) => (a['sortOrder'] as int).compareTo(b['sortOrder'] as int),
        fetchPage: (cursor) async {
          if (cursor == null) {
            return const PageResult(
              items: [
                {'id': 'item-1', 'sortOrder': 1, 'name': 'Item 1'},
                {'id': 'item-2', 'sortOrder': 2, 'name': 'Item 2'},
              ],
              nextCursor: 'page-2',
            );
          } else {
            return const PageResult(
              items: [
                // 'item-2' is duplicated intentionally
                {'id': 'item-2', 'sortOrder': 2, 'name': 'Item 2'},
                {'id': 'item-3', 'sortOrder': 3, 'name': 'Item 3'},
              ],
              nextCursor: null,
              hasNextPage: false,
            );
          }
        },
      );

      await manager.loadInitial();
      expect(manager.state.items.length, equals(2));

      await manager.fetchNextPage();
      // Should deduplicate 'item-2' and have exactly 3 unique items
      expect(manager.state.items.length, equals(3));
      expect(manager.state.items.map((i) => i['id']), equals(['item-1', 'item-2', 'item-3']));
      expect(manager.state.hasNextPage, isFalse);
    });

    test('preserves existing list content when loading next page fails', () async {
      var failNextPage = false;
      final manager = PaginatedListManager<Map<String, dynamic>>(
        idSelector: (item) => item['id'] as String,
        fetchPage: (cursor) async {
          if (cursor == null) {
            return const PageResult(
              items: [
                {'id': 'h-1', 'name': 'Hotel 1'},
                {'id': 'h-2', 'name': 'Hotel 2'},
              ],
              nextCursor: 'cursor-2',
            );
          }
          if (failNextPage) {
            throw Exception('Network connection timed out');
          }
          return const PageResult(items: [], nextCursor: null);
        },
      );

      await manager.loadInitial();
      expect(manager.state.items.length, equals(2));

      // Trigger failure on next page
      failNextPage = true;
      await manager.fetchNextPage();

      // CRITICAL: Existing list content is preserved!
      expect(manager.state.items.length, equals(2));
      expect(manager.state.items.first['id'], equals('h-1'));
      expect(manager.state.nextPageError, isNotNull);
    });

    test('avoids clearing entire screen during pull-to-refresh', () async {
      final manager = PaginatedListManager<Map<String, dynamic>>(
        idSelector: (item) => item['id'] as String,
        fetchPage: (cursor) async {
          await Future<void>.delayed(const Duration(milliseconds: 30));
          return const PageResult(
            items: [
              {'id': 'h-1', 'name': 'Updated Hotel 1'},
            ],
            nextCursor: null,
          );
        },
        initialItems: [
          {'id': 'h-1', 'name': 'Old Hotel 1'},
        ],
      );

      expect(manager.state.items.isNotEmpty, isTrue);

      final refreshFuture = manager.loadInitial(forceRefresh: true);
      // During refresh, isRefreshing is true but items are STILL visible (not cleared!)
      expect(manager.state.isRefreshing, isTrue);
      expect(manager.state.items.length, equals(1));
      expect(manager.state.isLoadingFirstPage, isFalse);

      await refreshFuture;
      expect(manager.state.isRefreshing, isFalse);
      expect(manager.state.items.first['name'], equals('Updated Hotel 1'));
    });

    test('enforces concurrency limit (at most 1 in-flight page fetch)', () async {
      var fetchCallCount = 0;
      final completer = Completer<PageResult<Map<String, dynamic>>>();

      final manager = PaginatedListManager<Map<String, dynamic>>(
        idSelector: (item) => item['id'] as String,
        fetchPage: (cursor) async {
          fetchCallCount++;
          return completer.future;
        },
        initialItems: [{'id': 'init-1'}],
      );

      // Trigger multiple rapid page fetches simultaneously
      final f1 = manager.fetchNextPage();
      final f2 = manager.fetchNextPage();
      final f3 = manager.fetchNextPage();

      expect(fetchCallCount, equals(1)); // Only 1 in flight!

      completer.complete(
        const PageResult(
          items: [{'id': 'page2-1'}],
          nextCursor: null,
        ),
      );

      await Future.wait([f1, f2, f3]);
      expect(manager.state.items.length, equals(2));
    });
  });

  group('6. Fixed Image Aspect Ratio & Placeholder Layout Shift Verification', () {
    testWidgets('AppNetworkImage renders fixed aspect ratio placeholder with no layout jump', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 320,
                child: AppNetworkImage(
                  imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945',
                  aspectRatio: 16 / 9,
                  category: ImageCategory.hotelResult,
                ),
              ),
            ),
          ),
        ),
      );

      // Verify the widget immediately has exact 16:9 dimensions (320w x 180h) before any network bytes arrive
      final imageBox = tester.renderObject(find.byType(AppNetworkImage)) as RenderBox;
      expect(imageBox.size.width, equals(320.0));
      expect(imageBox.size.height, closeTo(180.0, 0.1));
    });
  });
}
