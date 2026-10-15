import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/history/data/fake_history_repository.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';

void main() {
  test('loads visits and loyalty approvals', () async {
    final snapshot = await FakeHistoryRepository().load();
    expect(snapshot.visits, isNotEmpty);
    expect(snapshot.loyalty.single.status, LoyaltyHistoryStatus.approved);
  });

  test('filters both histories by business', () async {
    final snapshot = await FakeHistoryRepository().load(
      business: 'Brew House Café',
    );
    expect(
      snapshot.visits.every((item) => item.businessName == 'Brew House Café'),
      isTrue,
    );
    expect(
      snapshot.loyalty.every((item) => item.businessName == 'Brew House Café'),
      isTrue,
    );
  });

  test('load more is stable at end of fixture pagination', () async {
    final repository = FakeHistoryRepository();
    final current = await repository.load();
    expect(await repository.loadMoreVisits(current), current);
    expect(await repository.loadMoreLoyalty(current), current);
  });
}
