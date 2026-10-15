import 'package:geolocator/geolocator.dart';
import 'package:permission_handler/permission_handler.dart' as permissions;
import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';

final class LocationCoordinates {
  const LocationCoordinates(this.latitude, this.longitude);
  final double latitude;
  final double longitude;
}

final class LocationService {
  Future<LocationCoordinates> currentPosition() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const CheckInException(
        CheckInFailureKind.locationUnavailable,
        'locationServicesDisabled',
      );
    }
    var status = await permissions.Permission.locationWhenInUse.status;
    if (status.isDenied) {
      status = await permissions.Permission.locationWhenInUse.request();
    }
    if (!status.isGranted) {
      throw const CheckInException(
        CheckInFailureKind.locationDenied,
        'locationPermissionDenied',
      );
    }
    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        timeLimit: Duration(seconds: 12),
      ),
    );
    return LocationCoordinates(position.latitude, position.longitude);
  }
}
