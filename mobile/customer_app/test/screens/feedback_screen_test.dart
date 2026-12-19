import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/support/data/fake_support_repository.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/presentation/feedback_screen.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo_picker.dart';

class _PhotoPicker extends VibePhotoPicker {
  @override
  Future<VibePhoto?> pick(ImageSource source) async => VibePhoto(
    base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aO4cAAAAASUVORK5CYII=',
    ),
    'png',
  );
}

void main() {
  testWidgets(
    'sends a suggestion with a photo and shows it in feedback history',
    (tester) async {
      final repository = FakeSupportRepository();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            supportRepositoryProvider.overrideWithValue(repository),
            feedbackHistoryProvider.overrideWith(
              (ref) => repository.getFeedback(),
            ),
            vibePhotoPickerProvider.overrideWithValue(_PhotoPicker()),
          ],
          child: const MaterialApp(home: FeedbackScreen()),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Suggestion'));
      await tester.enterText(
        find.byType(TextFormField),
        'Remember my map filter.',
      );
      await tester.ensureVisible(find.text('Add photo'));
      await tester.tap(find.text('Add photo'));
      await tester.pumpAndSettle();
      expect(find.byTooltip('Remove photo'), findsOneWidget);

      final send = find.text('Send message');
      await tester.ensureVisible(send);
      await tester.tap(send);
      await tester.pumpAndSettle();
      expect(
        find.textContaining('Message sent. Reference HL-'),
        findsOneWidget,
      );
      expect(find.byTooltip('Remove photo'), findsNothing);
      final thread = (await repository.getFeedback()).single;
      expect(thread.category, FeedbackCategory.suggestion);
      expect(thread.photoCount, 1);
      expect(thread.messages.single.body, 'Remember my map filter.');

      final feedback = find.text(thread.subject);
      await tester.ensureVisible(feedback);
      await tester.tap(feedback);
      await tester.pumpAndSettle();
      expect(find.text('You'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}
