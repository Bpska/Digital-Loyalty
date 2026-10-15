import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';
import 'package:scanloyal_customer/features/checkin/domain/qr_payload_parser.dart';

void main() {
  test('parses website check-in link', () {
    final result = QrPayloadParser.parse(
      'https://example.com/checkin?businessId=b1&branchId=br1&token=signed',
    );
    expect(result.businessId, 'b1');
    expect(result.branchId, 'br1');
    expect(result.token, 'signed');
  });

  test('parses JSON QR payload', () {
    final result = QrPayloadParser.parse(
      '{"businessId":"b1","branchId":"br1","token":"signed"}',
    );
    expect(result.branchId, 'br1');
  });

  test('rejects incomplete payload', () {
    expect(
      () => QrPayloadParser.parse('https://example.com/checkin?businessId=b1'),
      throwsA(isA<CheckInException>()),
    );
  });
}
