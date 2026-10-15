import 'package:scanloyal_customer/features/reviews/domain/review_models.dart';

abstract interface class ReviewsRepository {
  Future<ReviewGeneration> generate({
    required String businessId,
    required int rating,
  });
  Future<void> trackSelection({
    required String generationId,
    required String text,
  });
  Future<void> trackClick({required String generationId});
}
