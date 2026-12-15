import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/data/nest_auth_repository.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/features/profile/data/nest_profile_repository.dart';
import 'package:scanloyal_customer/screens/auth/email_code_dialog.dart';

void main() {
  const apiUrl = String.fromEnvironment('OTP_TEST_API');
  const inboxUrl = String.fromEnvironment('OTP_TEST_INBOX');

  test(
    'Flutter uses the local API to verify a profile email change',
    () async {
      FlutterSecureStorage.setMockInitialValues({});
      final session = SecureSessionStore(const FlutterSecureStorage());
      final client = ApiClient(
        environment: AppEnvironment.devBackend(baseUrl: apiUrl),
        sessionStore: session,
        onSessionExpired: () async {},
      );
      final auth = NestAuthRepository(client, session);
      final profile = NestProfileRepository(client);
      final inbox = Dio(BaseOptions(baseUrl: inboxUrl));
      addTearDown(client.dio.close);
      addTearDown(inbox.close);

      Future<String> readCode(String email) async {
        for (var attempt = 0; attempt < 30; attempt++) {
          final response = await inbox.get<Map<String, dynamic>>('/messages');
          for (final message in response.data!['messages'] as List) {
            if ((message['To'] as List).any(
              (entry) => entry['Address'] == email,
            )) {
              final mail = await inbox.get<Map<String, dynamic>>(
                '/message/${message['ID']}',
              );
              return RegExp(
                r'\b\d{6}\b',
              ).firstMatch(mail.data!['Text'] as String)!.group(0)!;
            }
          }
          await Future<void>.delayed(const Duration(milliseconds: 350));
        }
        throw StateError('No verification email reached the local inbox');
      }

      final suffix = DateTime.now().millisecondsSinceEpoch;
      final original = 'flutter-old-$suffix@example.test';
      final replacement = 'flutter-new-$suffix@example.test';
      const password = 'Local-Flutter-OTP-Regression!';
      const name = 'Flutter OTP QA';
      expect(await auth.emailOtpEnabled(), isTrue);
      final registration = await auth.requestEmailOtp(
        original,
        registering: true,
      );
      final registered = await auth.register(
        name: name,
        email: original,
        phone: '+919${100000000 + Random.secure().nextInt(900000000)}',
        password: password,
        emailChallengeId: registration.id,
        emailCode: await readCode(original),
      );
      final pending = await profile
          .update(name: name, email: replacement)
          .then<EmailOtpChallenge>(
            (_) => throw StateError(
              'The new email was saved without verifying it',
            ),
            onError: (Object error) => emailVerificationChallenge(error)!,
          );
      expect((await profile.load()).email, original);
      expect(
        (await auth.login(email: original, password: password)).user.id,
        registered.user.id,
      );
      final replacementCode = await readCode(replacement);
      await expectLater(
        profile.update(
          name: name,
          email: replacement,
          emailChallengeId: pending.id,
          emailCode: replacementCode == '000000' ? '000001' : '000000',
        ),
        throwsA(isA<DioException>()),
      );
      expect((await profile.load()).email, original);
      final updated = await profile.update(
        name: name,
        email: replacement,
        emailChallengeId: pending.id,
        emailCode: replacementCode,
      );
      expect(updated.email, replacement);
      await expectLater(
        auth.login(email: original, password: password),
        throwsA(isA<DioException>()),
      );
      expect(
        (await auth.login(email: replacement, password: password)).user.id,
        registered.user.id,
      );
    },
    skip: apiUrl.isEmpty || inboxUrl.isEmpty
        ? 'Requires a local API and Mailpit inbox'
        : false,
  );
}
