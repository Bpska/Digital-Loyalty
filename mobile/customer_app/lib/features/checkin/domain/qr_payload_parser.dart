import 'dart:convert';

import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';

final class QrPayloadParser {
  const QrPayloadParser._();

  static CheckInPayload parse(String raw) {
    final value = raw.trim();
    if (value.isEmpty) {
      throw const CheckInException(CheckInFailureKind.invalidQr, 'invalidQr');
    }

    final Uri? uri = Uri.tryParse(value);
    if (uri != null && uri.queryParameters.isNotEmpty) {
      return _fromMap(uri.queryParameters);
    }

    try {
      final decoded = jsonDecode(value);
      if (decoded is Map<String, dynamic>) return _fromMap(decoded);
    } catch (_) {
      // Fall through to the canonical invalid-QR failure.
    }
    throw const CheckInException(CheckInFailureKind.invalidQr, 'invalidQr');
  }

  static CheckInPayload _fromMap(Map<String, dynamic> values) {
    final businessId = values['businessId']?.toString().trim() ?? '';
    final branchId = values['branchId']?.toString().trim() ?? '';
    final token = values['token']?.toString().trim() ?? '';
    if (businessId.isEmpty || branchId.isEmpty || token.isEmpty) {
      throw const CheckInException(CheckInFailureKind.invalidQr, 'invalidQr');
    }
    return CheckInPayload(
      businessId: businessId,
      branchId: branchId,
      token: token,
    );
  }
}
