import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/domain/support_repository.dart';

final supportRepositoryProvider = Provider<SupportRepository>((ref) {
  throw UnimplementedError('Overridden in bootstrap.');
});

final supportFaqsProvider = FutureProvider.autoDispose<List<SupportFaqItem>>((
  ref,
) async {
  final repo = ref.watch(supportRepositoryProvider);
  return repo.getFaqs();
});

final feedbackHistoryProvider =
    FutureProvider.autoDispose<List<FeedbackThread>>((ref) {
      final customerId = ref.watch(
        sessionControllerProvider.select((session) => session.value?.user.id),
      );
      if (customerId == null) return const [];
      return ref.watch(supportRepositoryProvider).getFeedback();
    });

final class SupportState {
  const SupportState({
    this.isSubmitting = false,
    this.lastResult,
    this.errorMessage,
  });

  final bool isSubmitting;
  final SupportTicketResult? lastResult;
  final String? errorMessage;

  SupportState copyWith({
    bool? isSubmitting,
    SupportTicketResult? lastResult,
    String? errorMessage,
    bool clearError = false,
  }) {
    return SupportState(
      isSubmitting: isSubmitting ?? this.isSubmitting,
      lastResult: lastResult ?? this.lastResult,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

final class SupportController extends Notifier<SupportState> {
  @override
  SupportState build() {
    return const SupportState();
  }

  SupportRepository get _repository => ref.read(supportRepositoryProvider);

  Future<SupportTicketResult?> submitTicket({
    required String message,
    String? category,
    String? preferredChannel,
    String? attachmentUrl,
  }) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      final result = await _repository.submitMessage(
        message: message,
        category: category,
        preferredChannel: preferredChannel,
        attachmentUrl: attachmentUrl,
      );
      state = state.copyWith(isSubmitting: false, lastResult: result);
      return result;
    } catch (e) {
      state = state.copyWith(isSubmitting: false, errorMessage: e.toString());
      return null;
    }
  }
}

final supportControllerProvider =
    NotifierProvider<SupportController, SupportState>(SupportController.new);
