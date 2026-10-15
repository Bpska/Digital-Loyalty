import 'package:freezed_annotation/freezed_annotation.dart';
part 'review_models.freezed.dart';
part 'review_models.g.dart';

@freezed
abstract class ReviewBusiness with _$ReviewBusiness {
  const factory ReviewBusiness({
    required String id,
    required String name,
    String? googleReviewUrl,
  }) = _ReviewBusiness;
  factory ReviewBusiness.fromJson(Map<String, dynamic> json) =>
      _$ReviewBusinessFromJson(json);
}

@freezed
abstract class ReviewSuggestion with _$ReviewSuggestion {
  const factory ReviewSuggestion({required String id, required String text}) =
      _ReviewSuggestion;
  factory ReviewSuggestion.fromJson(Map<String, dynamic> json) =>
      _$ReviewSuggestionFromJson(json);
}

@freezed
abstract class ReviewGeneration with _$ReviewGeneration {
  const factory ReviewGeneration({
    required String generationId,
    required ReviewBusiness business,
    required int rating,
    required List<ReviewSuggestion> suggestions,
  }) = _ReviewGeneration;
  factory ReviewGeneration.fromJson(Map<String, dynamic> json) =>
      _$ReviewGenerationFromJson(json);
}
