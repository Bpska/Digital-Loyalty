import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/reviews/data/fake_reviews_repository.dart';

void main() {
  test('generates rating-matched suggestions and business link', () async {
    final result = await FakeReviewsRepository().generate(
      businessId: 'business-1',
      rating: 5,
    );
    expect(result.rating, 5);
    expect(result.suggestions, isNotEmpty);
    expect(result.business.googleReviewUrl, isNotEmpty);
  });
}
