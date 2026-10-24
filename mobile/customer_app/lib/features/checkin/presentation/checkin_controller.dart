import 'dart:async';

import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/core/location/location_service.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_repository.dart';
import 'package:scanloyal_customer/features/checkin/domain/qr_payload_parser.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';

part 'checkin_controller.g.dart';

@riverpod
class CheckInController extends _$CheckInController {
  bool _disposed = false;

  @override
  FutureOr<CheckInResult?> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return null;
  }

  Future<bool> scanAndSubmit(String rawValue) async {
    state = const AsyncLoading();
    final next = await AsyncValue.guard(() async {
      final parsed = QrPayloadParser.parse(rawValue);
      final location = await ref
          .read(locationServiceProvider)
          .currentPosition();
      final result = await ref
          .read(checkInRepositoryProvider)
          .submit(
            parsed.copyWith(
              latitude: location.latitude,
              longitude: location.longitude,
            ),
          );
      try {
        ref.invalidate(dashboardControllerProvider);
      } catch (_) {}
      return result;
    });
    if (!_disposed) {
      state = next;
      return !state.hasError;
    }
    return false;
  }

  void reset() {
    if (!_disposed) {
      state = const AsyncData(null);
    }
  }
}

@Riverpod(keepAlive: true)
CheckInRepository checkInRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');

@Riverpod(keepAlive: true)
LocationService locationService(Ref ref) => LocationService();
