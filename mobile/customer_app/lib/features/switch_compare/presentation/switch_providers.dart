import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/switch_compare/data/switch_repository.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';

final switchRepositoryProvider = Provider<SwitchRepository>((ref) {
  final api = ref.watch(diningApiProvider);
  return SwitchRepository(api);
});

final productSwitchProvider = FutureProvider.autoDispose
    .family<ProductSwitchResponse, ({String productId, SwitchProduct? fallback})>((ref, args) {
  final repo = ref.watch(switchRepositoryProvider);
  return repo.fetchProductSwitch(args.productId, fallbackProduct: args.fallback);
});

final categorySwitchItemsProvider = FutureProvider.autoDispose
    .family<SwitchCategoryPage, ({String categoryId, int page})>((ref, args) {
  final repo = ref.watch(switchRepositoryProvider);
  return repo.fetchCategorySwitchItems(args.categoryId, page: args.page, pageSize: 20);
});
