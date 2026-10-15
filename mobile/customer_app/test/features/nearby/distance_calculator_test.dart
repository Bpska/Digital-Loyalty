import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/nearby/data/fake_nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/domain/distance_calculator.dart';

void main() {
  test('distance is zero for identical coordinates', () {
    expect(distanceKm(20, 85, 20, 85), closeTo(0, 0.001));
  });

  test(
    'fixture branches are sorted by distance when location is supplied',
    () async {
      final snapshot = await FakeNearbyRepository().load(
        latitude: 20.2961,
        longitude: 85.8245,
      );
      expect(
        snapshot.branches.first.distanceKm!,
        lessThanOrEqualTo(snapshot.branches.last.distanceKm!),
      );
    },
  );
}
