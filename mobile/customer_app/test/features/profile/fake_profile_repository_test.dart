import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';

void main() {
  test('updates editable profile fields', () async {
    final repository = FakeProfileRepository();
    final value = await repository.update(
      name: 'New Name',
      email: 'new@example.com',
    );
    expect(value.name, 'New Name');
    expect(value.email, 'new@example.com');
  });
}
