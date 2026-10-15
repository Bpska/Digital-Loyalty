import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/history/domain/history_models.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';

final class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});
  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

final class _HistoryScreenState extends ConsumerState<HistoryScreen>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final TabController tabs = TabController(length: 2, vsync: this);
  String? business;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.read(historyControllerProvider.notifier).refresh();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(historyControllerProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.history),
        bottom: TabBar(
          controller: tabs,
          tabs: [
            Tab(text: l10n.visits),
            Tab(text: l10n.loyaltyHistory),
          ],
        ),
      ),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: FilledButton(
            onPressed: () =>
                ref.read(historyControllerProvider.notifier).refresh(),
            child: Text(l10n.retry),
          ),
        ),
        data: (data) {
          final businesses = {
            ...data.visits.map((e) => e.businessName),
            ...data.loyalty.map((e) => e.businessName),
          }.toList()..sort();
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                child: DropdownButtonFormField<String>(
                  initialValue: business,
                  decoration: InputDecoration(labelText: l10n.filterBusiness),
                  items: [
                    DropdownMenuItem<String>(
                      value: null,
                      child: Text(l10n.allBusinesses),
                    ),
                    ...businesses.map(
                      (name) =>
                          DropdownMenuItem(value: name, child: Text(name)),
                    ),
                  ],
                  onChanged: (value) {
                    setState(() => business = value);
                    ref
                        .read(historyControllerProvider.notifier)
                        .setBusiness(value);
                  },
                ),
              ),
              Expanded(
                child: TabBarView(
                  controller: tabs,
                  children: [
                    _Visits(data: data),
                    _Loyalty(data: data),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

final class _Visits extends ConsumerWidget {
  const _Visits({required this.data});
  final HistorySnapshot data;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    return RefreshIndicator(
      onRefresh: () => ref.read(historyControllerProvider.notifier).refresh(),
      child: data.visits.isEmpty
          ? _Empty(message: l10n.noVisitsYet)
          : ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount:
                  data.visits.length + (data.visitsCursor == null ? 0 : 1),
              itemBuilder: (_, i) {
                if (i == data.visits.length) {
                  return TextButton(
                    onPressed: () => ref
                        .read(historyControllerProvider.notifier)
                        .moreVisits(),
                    child: Text(l10n.loadMore),
                  );
                }
                final item = data.visits[i];
                return ListTile(
                  leading: const CircleAvatar(child: Icon(Icons.storefront)),
                  title: Text(item.businessName),
                  subtitle: Text(
                    '${item.branchName} Â· ${DateFormat.yMMMd().add_jm().format(item.occurredAt)}',
                  ),
                  trailing: Text(item.summary),
                );
              },
            ),
    );
  }
}

final class _Loyalty extends ConsumerWidget {
  const _Loyalty({required this.data});
  final HistorySnapshot data;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    return RefreshIndicator(
      onRefresh: () => ref.read(historyControllerProvider.notifier).refresh(),
      child: data.loyalty.isEmpty
          ? _Empty(message: l10n.noLoyaltyHistory)
          : ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount:
                  data.loyalty.length + (data.loyaltyCursor == null ? 0 : 1),
              itemBuilder: (_, i) {
                if (i == data.loyalty.length) {
                  return TextButton(
                    onPressed: () => ref
                        .read(historyControllerProvider.notifier)
                        .moreLoyalty(),
                    child: Text(l10n.loadMore),
                  );
                }
                final item = data.loyalty[i];
                return ListTile(
                  leading: Icon(
                    item.status == LoyaltyHistoryStatus.approved
                        ? Icons.check_circle
                        : item.status == LoyaltyHistoryStatus.rejected
                        ? Icons.cancel
                        : Icons.schedule,
                  ),
                  title: Text(item.businessName),
                  subtitle: Text(
                    DateFormat.yMMMd().add_jm().format(item.occurredAt),
                  ),
                  trailing: Text(_status(l10n, item.status)),
                );
              },
            ),
    );
  }
}

final class _Empty extends StatelessWidget {
  const _Empty({required this.message});
  final String message;
  @override
  Widget build(BuildContext context) => ListView(
    physics: const AlwaysScrollableScrollPhysics(),
    children: [SizedBox(height: 300, child: Center(child: Text(message)))],
  );
}

String _status(AppLocalizations l10n, LoyaltyHistoryStatus value) =>
    switch (value) {
      LoyaltyHistoryStatus.pending => l10n.pending,
      LoyaltyHistoryStatus.approved => l10n.approved,
      LoyaltyHistoryStatus.rejected => l10n.rejected,
    };
