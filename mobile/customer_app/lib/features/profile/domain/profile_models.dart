import 'package:freezed_annotation/freezed_annotation.dart';
part 'profile_models.freezed.dart';
part 'profile_models.g.dart';

@freezed
abstract class CustomerProfile with _$CustomerProfile {
  const factory CustomerProfile({
    required String id,
    required String name,
    required String email,
    required String phone,
    String? avatarUrl,
    DateTime? createdAt,
  }) = _CustomerProfile;
  factory CustomerProfile.fromJson(Map<String, dynamic> json) =>
      _$CustomerProfileFromJson(json);
}
