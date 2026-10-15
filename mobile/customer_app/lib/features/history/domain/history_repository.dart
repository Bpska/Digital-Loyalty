import 'package:scanloyal_customer/features/history/domain/history_models.dart';

abstract interface class HistoryRepository {
  Future<HistorySnapshot> load({String? business, bool forceRefresh = false});
  Future<HistorySnapshot> loadMoreVisits(
    HistorySnapshot current, {
    String? business,
  });
  Future<HistorySnapshot> loadMoreLoyalty(
    HistorySnapshot current, {
    String? business,
  });
}
