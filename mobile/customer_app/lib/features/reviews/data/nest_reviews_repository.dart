import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/reviews/domain/review_models.dart';
import 'package:scanloyal_customer/features/reviews/domain/reviews_repository.dart';

final class NestReviewsRepository implements ReviewsRepository {
  NestReviewsRepository(this._api);
  final ApiClient _api;
  @override
  Future<ReviewGeneration> generate({
    required String businessId,
    required int rating,
  }) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/reviews/generate',
      data: {'businessId': businessId, 'rating': rating},
    );
    return ReviewGeneration.fromJson(response.data!);
  }

  @override
  Future<void> trackSelection({
    required String generationId,
    required String text,
  }) => _api.dio.post(
    '/customer/reviews/track-selection',
    data: {'reviewGenerationId': generationId, 'selectedReview': text},
  );
  @override
  Future<void> trackClick({required String generationId}) => _api.dio.post(
    '/customer/reviews/track-click',
    data: {'reviewGenerationId': generationId},
  );
}
