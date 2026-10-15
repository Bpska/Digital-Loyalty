import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';
part 'history_controller.g.dart';

@riverpod
class HistoryController extends _$HistoryController {
  String? _business;
  @override
  Future<HistorySnapshot> build() => ref.read(historyRepositoryProvider).load();
  Future<void> setBusiness(String? business) async {
    _business = business;
    await refresh();
  }

  Future<void> refresh() async {
    state = await AsyncValue.guard(
      () => ref
          .read(historyRepositoryProvider)
          .load(business: _business, forceRefresh: true),
    );
  }

  Future<void> moreVisits() async {
    final current = state.value;
    if (current == null) return;
    state = await AsyncValue.guard(
      () => ref
          .read(historyRepositoryProvider)
          .loadMoreVisits(current, business: _business),
    );
  }

  Future<void> moreLoyalty() async {
    final current = state.value;
    if (current == null) return;
    state = await AsyncValue.guard(
      () => ref
          .read(historyRepositoryProvider)
          .loadMoreLoyalty(current, business: _business),
    );
  }
}

@Riverpod(keepAlive: true)
HistoryRepository historyRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
