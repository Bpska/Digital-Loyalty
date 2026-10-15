import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';

abstract interface class CheckInRepository {
  Future<CheckInResult> submit(CheckInPayload payload);
}
