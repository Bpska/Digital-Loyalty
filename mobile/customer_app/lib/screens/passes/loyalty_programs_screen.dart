import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/mini_wheel.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';

enum LoyaltyFilter { all, stamps, points, rewardsReady }

bool isWalletStampEnabled(LoyaltyWallet w) =>
    w.icons['stampEnabled'] == 'true' || w.loyaltyType.toUpperCase() == 'STAMP';

bool isWalletRewardReady(LoyaltyWallet w) {
  final meta = w.icons;
  final stampEnabled = isWalletStampEnabled(w);
  final stampsRequired =
      int.tryParse(meta['stampsRequired'] ?? '') ?? (w.target > 0 ? w.target : 6);
  final visits = int.tryParse(meta['timesVisited'] ?? '') ?? w.stamps;
  if (stampEnabled) return visits >= stampsRequired;
  final minRedeem =
      int.tryParse(meta['minRedeemPoints'] ?? '') ?? (w.target > 0 ? w.target : 100);
  return minRedeem > 0 && w.points >= minRedeem;
}

bool walletMatchesFilter(LoyaltyWallet w, LoyaltyFilter filter) {
  switch (filter) {
    case LoyaltyFilter.all:
      return true;
    case LoyaltyFilter.stamps:
      return isWalletStampEnabled(w);
    case LoyaltyFilter.points:
      return !isWalletStampEnabled(w) || w.points > 0;
    case LoyaltyFilter.rewardsReady:
      return isWalletRewardReady(w);
  }
}

List<LoyaltyWallet> sortWalletsByRecentVisit(
  List<LoyaltyWallet> wallets,
  List<PointsEntry>? history,
) {
  final latestByBiz = <String, DateTime>{};
  if (history != null) {
    for (final e in history) {
      final key = e.businessName.trim().toLowerCase();
      final prev = latestByBiz[key];
      if (prev == null || e.occurredAt.isAfter(prev)) {
        latestByBiz[key] = e.occurredAt;
      }
    }
  }
  final indexed = wallets.asMap().entries.toList();
  DateTime? visitTime(LoyaltyWallet w) {
    final raw = w.icons['lastVisitAt'] ?? w.icons['lastVisitedAt'] ?? w.icons['updatedAt'];
    if (raw != null && raw.isNotEmpty) {
      final parsed = DateTime.tryParse(raw);
      if (parsed != null) return parsed;
    }
    return latestByBiz[w.businessName.trim().toLowerCase()];
  }

  indexed.sort((a, b) {
    final ta = visitTime(a.value);
    final tb = visitTime(b.value);
    if (ta != null && tb != null) {
      final cmp = tb.compareTo(ta);
      if (cmp != 0) return cmp;
    } else if (tb != null) {
      return 1;
    } else if (ta != null) {
      return -1;
    }
    return a.key.compareTo(b.key);
  });
  return indexed.map((e) => e.value).toList();
}

Widget buildLoyaltyFilterChipsRow(
  BuildContext context,
  LoyaltyFilter selected,
  ValueChanged<LoyaltyFilter> onSelected,
) {
  final items = <(LoyaltyFilter, String)>[
    (LoyaltyFilter.all, context.tr('All')),
    (LoyaltyFilter.stamps, context.tr('Stamps')),
    (LoyaltyFilter.points, context.tr('Points')),
    (LoyaltyFilter.rewardsReady, context.tr('Rewards ready')),
  ];
  return SizedBox(
    height: 38,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(width: 8),
      itemBuilder: (_, idx) {
        final (filter, label) = items[idx];
        final active = selected == filter;
        return ChoiceChip(
          label: Text(label),
          selected: active,
          selectedColor: HeyLaneColors.emerald.withValues(alpha: 0.16),
          labelStyle: HeyLaneType.caption(
            color: active ? HeyLaneColors.emerald : context.heyLane.text,
          ).copyWith(fontWeight: active ? FontWeight.w700 : FontWeight.w500),
          onSelected: (_) => onSelected(filter),
        );
      },
    ),
  );
}

/// Full list of all configured loyalty programs with filtering and tap-to-detail navigation.
class LoyaltyProgramsScreen extends StatefulWidget {
  final List<LoyaltyWallet> wallets;
  final List<CustomerCoupon> coupons;
  final List<CustomerReward> rewards;
  final List<PointsEntry> pointsHistory;
  final String? customerName;
  final LoyaltyFilter initialFilter;
  final void Function(LoyaltyWallet wallet)? onOpenAtCounter;

  const LoyaltyProgramsScreen({
    super.key,
    required this.wallets,
    required this.coupons,
    required this.rewards,
    required this.pointsHistory,
    this.customerName,
    this.initialFilter = LoyaltyFilter.all,
    this.onOpenAtCounter,
  });

  @override
  State<LoyaltyProgramsScreen> createState() => _LoyaltyProgramsScreenState();
}

class _LoyaltyProgramsScreenState extends State<LoyaltyProgramsScreen> {
  late LoyaltyFilter _filter;

  @override
  void initState() {
    super.initState();
    _filter = widget.initialFilter;
  }

  @override
  Widget build(BuildContext context) {
    final sorted = sortWalletsByRecentVisit(widget.wallets, widget.pointsHistory)
        .where((w) => walletMatchesFilter(w, _filter))
        .toList();

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Text(
          context.tr('All Loyalty Programs'),
          style: HeyLaneType.title2(color: context.heyLane.text),
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              8,
              HeyLaneSpacing.screenMargin,
              12,
            ),
            child: buildLoyaltyFilterChipsRow(
              context,
              _filter,
              (f) => setState(() => _filter = f),
            ),
          ),
          Expanded(
            child: sorted.isEmpty
                ? Center(
                    child: Text(
                      context.tr('No matching loyalty programs'),
                      style: HeyLaneType.body(color: context.heyLane.muted),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(
                      HeyLaneSpacing.screenMargin,
                      4,
                      HeyLaneSpacing.screenMargin,
                      32,
                    ),
                    itemCount: sorted.length,
                    itemBuilder: (_, idx) {
                      final w = sorted[idx];
                      final meta = w.icons;
                      final stampEnabled = isWalletStampEnabled(w);
                      final stampsRequired =
                          int.tryParse(meta['stampsRequired'] ?? '') ?? (w.target > 0 ? w.target : 6);
                      final visits = int.tryParse(meta['timesVisited'] ?? '') ?? w.stamps;
                      final minRedeem = int.tryParse(meta['minRedeemPoints'] ?? '') ?? 100;
                      final target = stampEnabled ? stampsRequired : (minRedeem > 0 ? minRedeem : 100);
                      final current = stampEnabled ? visits : w.points;
                      final programName = (meta['programName'] ?? '').trim().isNotEmpty
                          ? meta['programName']!.trim()
                          : context.tr("{0} Loyalty", {'0': w.businessName});

                      return GestureDetector(
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => LoyaltyProgramDetailScreen(
                              wallet: w,
                              customerName: widget.customerName,
                              pointsHistory: widget.pointsHistory,
                              rewards: widget.rewards,
                              coupons: widget.coupons,
                              onOpenAtCounter: widget.onOpenAtCounter != null
                                  ? () => widget.onOpenAtCounter!(w)
                                  : null,
                            ),
                          ),
                        ),
                        child: Container(
                          margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
                          padding: const EdgeInsets.all(16),
                          decoration: HeyLaneElevation.cardDecoration(
                            context,
                            borderRadius: HeyLaneRadius.borderL,
                          ),
                          child: Row(
                            children: [
                              MiniWheel(size: 48, points: current, pointsNeeded: target),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      w.businessName,
                                      style: HeyLaneType.title3(color: context.heyLane.text),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      programName,
                                      style: HeyLaneType.caption(color: context.heyLane.muted),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      stampEnabled
                                          ? '$visits / $stampsRequired stamps · ${w.points} pts'
                                          : '${w.points} pts · $visits visits',
                                      style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                          .copyWith(fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ),
                              ),
                              Icon(Icons.chevron_right_rounded, color: context.heyLane.subtle),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

/// Detail screen for a single business's loyalty program: card, rewards/coupons, and visit history.
class LoyaltyProgramDetailScreen extends StatelessWidget {
  final LoyaltyWallet wallet;
  final String? customerName;
  final List<PointsEntry> pointsHistory;
  final List<CustomerReward> rewards;
  final List<CustomerCoupon> coupons;
  final VoidCallback? onOpenAtCounter;

  const LoyaltyProgramDetailScreen({
    super.key,
    required this.wallet,
    this.customerName,
    this.pointsHistory = const [],
    this.rewards = const [],
    this.coupons = const [],
    this.onOpenAtCounter,
  });

  @override
  Widget build(BuildContext context) {
    final bizKey = wallet.businessName.trim().toLowerCase();
    final bizHistory = pointsHistory
        .where((p) => p.businessName.trim().toLowerCase() == bizKey)
        .toList();
    final bizRewards = rewards
        .where((r) => r.businessName.trim().toLowerCase() == bizKey)
        .toList();
    final bizCoupons = coupons
        .where((c) => c.businessName.trim().toLowerCase() == bizKey)
        .toList();

    final meta = wallet.icons;
    final stampEnabled = isWalletStampEnabled(wallet);
    final stampsRequired =
        int.tryParse(meta['stampsRequired'] ?? '') ?? (wallet.target > 0 ? wallet.target : 6);
    final visits = int.tryParse(meta['timesVisited'] ?? '') ?? wallet.stamps;
    final minRedeem =
        int.tryParse(meta['minRedeemPoints'] ?? '') ?? (wallet.target > 0 ? wallet.target : 100);
    final progressValue = stampEnabled ? visits : wallet.points;
    final target = stampEnabled ? stampsRequired : (minRedeem > 0 ? minRedeem : 100);
    final rewardTitle = (meta['stampReward'] ?? '').trim().isNotEmpty
        ? meta['stampReward']!.trim()
        : (wallet.rewardTitle.isNotEmpty ? wallet.rewardTitle : context.tr('Member reward'));

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Text(
          wallet.businessName,
          style: HeyLaneType.title2(color: context.heyLane.text),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(
          HeyLaneSpacing.screenMargin,
          12,
          HeyLaneSpacing.screenMargin,
          40,
        ),
        children: [
          Center(
            child: PassCard(
              placeName: wallet.businessName,
              kind: stampEnabled
                  ? context.tr('STAMP PASS')
                  : context.tr('{0} PASS', {'0': wallet.loyaltyType.toUpperCase()}),
              memberName: customerName ?? context.tr('You'),
              points: progressValue,
              pointsNeeded: target,
              benefit: rewardTitle,
              isActive: progressValue >= target,
              onTap: onOpenAtCounter,
            ),
          ),
          const SizedBox(height: 24),
          Text(context.tr('REWARDS & OFFERS'), style: HeyLaneType.overline(color: context.heyLane.muted)),
          const SizedBox(height: 10),
          if (bizRewards.isEmpty && bizCoupons.isEmpty)
            _emptyBox(context, context.tr('No active rewards or coupons for this place yet'))
          else ...[
            ...bizRewards.map(
              (r) => _infoTile(
                context,
                icon: Icons.card_giftcard_rounded,
                title: r.title,
                subtitle: r.status,
              ),
            ),
            ...bizCoupons.map(
              (c) => _infoTile(
                context,
                icon: Icons.local_offer_outlined,
                title: c.title,
                subtitle: c.code != null && c.code!.isNotEmpty ? '${c.code} · ${c.description}' : c.description,
              ),
            ),
          ],
          const SizedBox(height: 24),
          Text(context.tr('VISIT & POINTS HISTORY'), style: HeyLaneType.overline(color: context.heyLane.muted)),
          const SizedBox(height: 10),
          if (bizHistory.isEmpty)
            _emptyBox(context, context.tr('No visit history recorded yet'))
          else
            ...bizHistory.map((entry) {
              final sign = entry.delta >= 0 ? '+' : '';
              final dateLabel = DateFormat('d MMM, h:mm a').format(entry.occurredAt.toLocal());
              return _infoTile(
                context,
                icon: Icons.history_rounded,
                title: entry.reason,
                subtitle: dateLabel,
                trailing: '$sign${entry.delta} pts',
              );
            }),
        ],
      ),
    );
  }

  Widget _emptyBox(BuildContext context, String text) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      child: Text(text, style: HeyLaneType.bodyS(color: context.heyLane.muted)),
    );
  }

  Widget _infoTile(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String subtitle,
    String? trailing,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      child: Row(
        children: [
          Icon(icon, size: 20, color: HeyLaneColors.emerald),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: HeyLaneType.label(color: context.heyLane.text)),
                const SizedBox(height: 2),
                Text(subtitle, style: HeyLaneType.caption(color: context.heyLane.muted)),
              ],
            ),
          ),
          if (trailing != null)
            Text(
              trailing,
              style: HeyLaneType.label(color: HeyLaneColors.emerald),
            ),
        ],
      ),
    );
  }
}
