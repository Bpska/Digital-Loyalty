import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';

abstract final class SalonData {
  /// Zero hardcoded salons in code.
  /// Salons are loaded dynamically from the PostgreSQL database via backend API.
  static const List<SalonModel> salons = [];
}

