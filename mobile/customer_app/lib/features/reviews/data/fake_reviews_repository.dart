import 'package:scanloyal_customer/features/reviews/domain/review_models.dart';
import 'package:scanloyal_customer/features/reviews/domain/reviews_repository.dart';

final class FakeReviewsRepository implements ReviewsRepository {
  @override
  Future<ReviewGeneration> generate({
    required String businessId,
    required int rating,
  }) async => ReviewGeneration(
    generationId: 'demo-generation',
    rating: rating,
    business: const ReviewBusiness(
      id: 'business-1',
      name: 'Brew House Café',
      googleReviewUrl: 'https://google.com',
    ),
    suggestions: [
      const ReviewSuggestion(
        id: 's1',
        text: 'A wonderful experience with friendly service and great quality.',
      ),
      const ReviewSuggestion(
        id: 's2',
        text: 'Excellent visit. I would happily recommend this business.',
      ),
    ],
  );
  @override
  Future<void> trackSelection({
    required String generationId,
    required String text,
  }) async {}
  @override
  Future<void> trackClick({required String generationId}) async {}
}
