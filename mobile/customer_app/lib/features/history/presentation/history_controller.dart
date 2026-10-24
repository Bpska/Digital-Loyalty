import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';
part 'history_controller.g.dart';

@riverpod
class HistoryController extends _$HistoryController {
  String? _business;
  bool _isLoadingMoreVisits = false;
  bool _isLoadingMoreLoyalty = false;
  bool _disposed = false;

  @override
  Future<HistorySnapshot> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(historyRepositoryProvider).load();
  }

  Future<void> setBusiness(String? business) async {
    _business = business;
    await refresh();
  }

  Future<void> refresh() async {
    final previous = state.value;
    try {
      final updated = await ref
          .read(historyRepositoryProvider)
          .load(business: _business, forceRefresh: true);
      if (!_disposed) {
        state = AsyncData(updated);
      }
    } catch (e, st) {
      if (!_disposed) {
        if (previous != null) {
          // Preserve existing list content on refresh error
          state = AsyncData(previous);
        } else {
          state = AsyncError(e, st);
        }
      }
    }
  }

  Future<void> moreVisits() async {
    final current = state.value;
    if (current == null || current.visitsCursor == null || _isLoadingMoreVisits) {
      return;
    }
    _isLoadingMoreVisits = true;
    try {
      final updated = await ref
          .read(historyRepositoryProvider)
          .loadMoreVisits(current, business: _business);
      if (!_disposed) {
        state = AsyncData(updated);
      }
    } catch (_) {
      // Preserve existing list content when loading another page fails
      if (!_disposed) {
        state = AsyncData(current);
      }
    } finally {
      _isLoadingMoreVisits = false;
    }
  }

  Future<void> moreLoyalty() async {
    final current = state.value;
    if (current == null || current.loyaltyCursor == null || _isLoadingMoreLoyalty) {
      return;
    }
    _isLoadingMoreLoyalty = true;
    try {
      final updated = await ref
          .read(historyRepositoryProvider)
          .loadMoreLoyalty(current, business: _business);
      if (!_disposed) {
        state = AsyncData(updated);
      }
    } catch (_) {
      // Preserve existing list content when loading another page fails
      if (!_disposed) {
        state = AsyncData(current);
      }
    } finally {
      _isLoadingMoreLoyalty = false;
    }
  }
}

@Riverpod(keepAlive: true)
HistoryRepository historyRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
