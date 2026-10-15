import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/reviews/domain/review_models.dart';
import 'package:scanloyal_customer/features/reviews/domain/reviews_repository.dart';
part 'reviews_controller.g.dart';

@riverpod
class ReviewsController extends _$ReviewsController {
  @override
  ReviewGeneration? build() => null;
  Future<void> generate(String businessId, int rating) async {
    state = null;
    state = await ref
        .read(reviewsRepositoryProvider)
        .generate(businessId: businessId, rating: rating);
  }

  Future<void> select(String text) async {
    final current = state;
    if (current != null) {
      await ref
          .read(reviewsRepositoryProvider)
          .trackSelection(generationId: current.generationId, text: text);
    }
  }

  Future<void> trackClick() async {
    final current = state;
    if (current != null) {
      await ref
          .read(reviewsRepositoryProvider)
          .trackClick(generationId: current.generationId);
    }
  }
}

@Riverpod(keepAlive: true)
ReviewsRepository reviewsRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
