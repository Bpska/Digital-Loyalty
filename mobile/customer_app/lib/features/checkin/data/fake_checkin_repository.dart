import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_repository.dart';

final class FakeCheckInRepository implements CheckInRepository {
  @override
  Future<CheckInResult> submit(CheckInPayload payload) async {
    await Future<void>.delayed(const Duration(milliseconds: 700));
    if (payload.token == 'daily-limit') {
      throw const CheckInException(
        CheckInFailureKind.dailyLimit,
        'dailyLimitReached',
      );
    }
    if (payload.token == 'out-of-range') {
      throw const CheckInException(
        CheckInFailureKind.outOfRange,
        'outsideCheckInArea',
      );
    }
    return CheckInResult(
      checkInId: 'dev-checkin-${DateTime.now().millisecondsSinceEpoch}',
      businessId: payload.businessId,
      businessName: 'Brew House Café',
      branchName: 'Central Branch',
      message: 'checkInSuccessful',
      stampsEarned: 1,
      occurredAt: DateTime.now(),
    );
  }
}
