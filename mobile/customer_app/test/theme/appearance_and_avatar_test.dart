import 'dart:convert';

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/theme/theme_mode_provider.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _SignedIn extends SessionController {
  @override
  AuthSession build() => AuthSession(
    user: const AuthUser(
      id: 'customer-1',
      name: 'Demo Customer',
      platformRole: 'NONE',
    ),
    tokens: TokenPair(
      accessToken: '',
      refreshToken: '',
      accessTokenExpiresIn: 0,
      refreshTokenExpiresAt: DateTime(2026),
    ),
  );
}

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  testWidgets(
    'a selected theme updates existing surfaces and survives a restart',
    (tester) async {
      final container = ProviderContainer();
      addTearDown(container.dispose);
      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: Consumer(
            builder: (context, ref, child) => MaterialApp(
              theme: HeyLaneTheme.lightTheme,
              darkTheme: HeyLaneTheme.darkTheme,
              themeMode: ref.watch(themeModeProvider),
              home: const Scaffold(
                body: HeyLaneContentCard(child: Text('Settings')),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final card = find
          .descendant(
            of: find.byType(HeyLaneContentCard),
            matching: find.byType(Container),
          )
          .first;
      Color? cardColor() =>
          (tester.widget<Container>(card).decoration as BoxDecoration).color;

      expect(cardColor(), Colors.white);
      await container.read(themeModeProvider.notifier).toggleDark(true);
      await tester.pumpAndSettle();
      expect(cardColor(), HeyLaneAppearance.darkSurface);

      final restarted = ProviderContainer();
      addTearDown(restarted.dispose);
      final restored = restarted.listen(themeModeProvider, (_, __) {});
      await tester.pumpAndSettle();
      expect(restored.read(), ThemeMode.dark);

      await container.read(themeModeProvider.notifier).toggleDark(false);
      await tester.pumpAndSettle();
      expect(cardColor(), Colors.white);
    },
  );

  testWidgets('uploading a photo updates every mounted account avatar', (
    tester,
  ) async {
    final repository = FakeProfileRepository();
    final container = ProviderContainer(
      overrides: [
        sessionControllerProvider.overrideWith(_SignedIn.new),
        profileRepositoryProvider.overrideWithValue(repository),
      ],
    );
    addTearDown(container.dispose);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                CurrentUserAvatar(size: 30),
                CurrentUserAvatar(size: 38),
                CurrentUserAvatar(size: 76),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('DC'), findsNWidgets(3));

    final bytes = base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCEkAAAAASUVORK5CYII=',
    );
    await container
        .read(profileControllerProvider.notifier)
        .upload(bytes, 'avatar.png');
    await tester.pumpAndSettle();

    final images = tester.widgetList<HeyLaneNetworkImage>(
      find.byType(HeyLaneNetworkImage),
    );
    expect(images.map((image) => image.width), [30, 38, 76]);
    expect(images.map((image) => image.url).toSet(), {
      (await repository.load()).avatarUrl,
    });
  });
}
