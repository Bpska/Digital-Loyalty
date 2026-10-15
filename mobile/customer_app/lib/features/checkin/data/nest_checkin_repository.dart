import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_repository.dart';

final class NestCheckInRepository implements CheckInRepository {
  NestCheckInRepository(this._api);
  final ApiClient _api;

  @override
  Future<CheckInResult> submit(CheckInPayload payload) async {
    try {
      final response = await _api.dio.post<Map<String, dynamic>>(
        '/checkins',
        data: payload.toJson(),
      );
      return CheckInResult.fromJson(response.data!);
    } on DioException catch (error) {
      final body = error.response?.data;
      final errorBody = body is Map<String, dynamic> ? body['error'] : null;
      final code = errorBody is Map<String, dynamic>
          ? errorBody['code']?.toString()
          : null;
      throw switch (code) {
        'CHECKIN_COOLDOWN' => const CheckInException(
          CheckInFailureKind.cooldown,
          'checkInCooldown',
        ),
        'CHECKIN_DAILY_LIMIT' => const CheckInException(
          CheckInFailureKind.dailyLimit,
          'dailyLimitReached',
        ),
        'CHECKIN_OUT_OF_RANGE' => const CheckInException(
          CheckInFailureKind.outOfRange,
          'outsideCheckInArea',
        ),
        _ => const CheckInException(CheckInFailureKind.server, 'checkInFailed'),
      };
    }
  }
}
