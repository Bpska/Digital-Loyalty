import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/domain/history_repository.dart';

final class FakeHistoryRepository implements HistoryRepository {
  @override
  Future<HistorySnapshot> load({
    String? business,
    bool forceRefresh = false,
  }) async {
    final now = DateTime.now();
    final all = HistorySnapshot(
      visits: [
        VisitHistoryEntry(
          id: 'visit-1',
          businessName: 'Brew House Café',
          branchName: 'Central Branch',
          occurredAt: now.subtract(const Duration(days: 1)),
          summary: '+1 stamp',
        ),
        VisitHistoryEntry(
          id: 'visit-2',
          businessName: 'Glamour Studio',
          branchName: 'City Centre',
          occurredAt: now.subtract(const Duration(days: 4)),
          summary: '+25 points',
        ),
      ],
      loyalty: [
        LoyaltyHistoryEntry(
          id: 'approval-1',
          businessName: 'Brew House Café',
          occurredAt: now.subtract(const Duration(days: 1)),
          status: LoyaltyHistoryStatus.approved,
          requestedPoints: 25,
          approvedPoints: 25,
          stamps: 1,
        ),
      ],
      updatedAt: now,
    );
    if (business == null) return all;
    return all.copyWith(
      visits: all.visits.where((e) => e.businessName == business).toList(),
      loyalty: all.loyalty.where((e) => e.businessName == business).toList(),
    );
  }

  @override
  Future<HistorySnapshot> loadMoreVisits(
    HistorySnapshot current, {
    String? business,
  }) async => current;
  @override
  Future<HistorySnapshot> loadMoreLoyalty(
    HistorySnapshot current, {
    String? business,
  }) async => current;
}
