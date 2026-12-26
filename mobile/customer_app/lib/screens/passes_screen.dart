import 'package:flutter/services.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'dart:math' as math;
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/vip_pass/vip_pass_provider.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/widgets/loyalty_card_carousel.dart';
import 'package:scanloyal_customer/screens/pass_at_counter_screen.dart';
import 'package:scanloyal_customer/screens/passes/loyalty_programs_screen.dart';
import 'package:scanloyal_customer/screens/passes/coupons_and_rewards_screens.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

class _PassItemData {
  final String businessId;
  final String placeName;
  final String kind;
  final String? memberName;
  final int points;
  final int pointsNeeded;
  final String benefit;
  final String? validity;
  final bool isActive;

  _PassItemData({
    required this.businessId,
    required this.placeName,
    required this.kind,
    this.memberName,
    required this.points,
    required this.pointsNeeded,
    required this.benefit,
    this.validity,
    this.isActive = true,
  });
}

/// PassesScreen: Primary Passes tab UI.
/// - Swipe loyalty cards one at a time with native sound and haptic feedback.
/// - Tapping the selected card opens pass-at-counter.
/// - "Filling up" section with MiniWheel rows.
/// - "Fill the wheel, get the pass" 3-step explanation.
/// - "Recent" timeline.
class PassesScreen extends StatefulWidget {
  final ScrollController scrollController;

  /// Loyalty data supplied by the authenticated customer API.
  final List<LoyaltyWallet>? wallets;
  final List<CustomerCoupon>? coupons;
  final List<CustomerReward>? rewards;
  final List<PointsEntry>? pointsHistory;
  final List<CustomerVipPassItem> vipPasses;
  final List<VipPassProgressItem> vipProgress;
  final String? customerName;
  final bool isLoading;
  final bool isOffline;
  final String? errorMessage;
  final VoidCallback? onRetry;

  const PassesScreen({
    super.key,
    required this.scrollController,
    this.wallets,
    this.coupons,
    this.rewards,
    this.pointsHistory,
    this.vipPasses = const [],
    this.vipProgress = const [],
    this.customerName,
    this.isLoading = false,
    this.isOffline = false,
    this.errorMessage,
    this.onRetry,
  });

  @override
  State<PassesScreen> createState() => _PassesScreenState();
}

class _PassesScreenState extends State<PassesScreen> {
  LoyaltyFilter _loyaltyFilter = LoyaltyFilter.all;

  List<_PassItemData> get _walletCards {
    final live = widget.wallets;
    if (live == null || live.isEmpty) return const [];
    final name = widget.customerName ?? context.tr('You');
    final sorted = [...live]
      ..sort((a, b) {
        final pa = a.target > 0 ? a.points / a.target : 0.0;
        final pb = b.target > 0 ? b.points / b.target : 0.0;
        return pb.compareTo(pa);
      });
    return sorted.map((w) {
      final isStamp = w.loyaltyType.toUpperCase() == 'STAMP';
      final target = w.target > 0 ? w.target : (isStamp ? 6 : 100);
      final progressValue = isStamp ? w.stamps : w.points;
      final complete = progressValue >= target;
      final isVip = w.icons['isVip'] == 'true';
      final vipThreshold =
          int.tryParse(w.icons['vipThresholdPoints'] ?? '') ?? 100;
      final toVip =
          (vipThreshold -
                  (int.tryParse(w.icons['lifetimeEarned'] ?? '') ?? w.points))
              .clamp(0, vipThreshold);
      return _PassItemData(
        businessId: w.businessId,
        placeName: w.businessName,
        kind: isVip
            ? context.tr('VIP PASS')
            : context.tr("MEMBER · {0} pts to VIP", {'0': toVip}),
        memberName: name,
        points: progressValue,
        pointsNeeded: target,
        benefit: w.rewardTitle.isNotEmpty
            ? w.rewardTitle
            : context.tr('Member reward'),
        validity: complete
            ? (isStamp
                  ? context.tr('Stamp complete!')
                  : context.tr('Active pass'))
            : (isStamp
                  ? context.tr("{0} stamps to go", {
                      '0': target - progressValue,
                    })
                  : context.tr("{0} pts to go", {'0': target - progressValue})),
        isActive: complete,
      );
    }).toList();
  }

  void _openWalletAtCounter(LoyaltyWallet w) {
    final isStamp = w.loyaltyType.toUpperCase() == 'STAMP';
    final target = w.target > 0 ? w.target : (isStamp ? 6 : 100);
    final progressValue = isStamp ? w.stamps : w.points;
    final complete = progressValue >= target;
    final isVip = w.icons['isVip'] == 'true';
    final vipThreshold =
        int.tryParse(w.icons['vipThresholdPoints'] ?? '') ?? 100;
    final toVip =
        (vipThreshold -
                (int.tryParse(w.icons['lifetimeEarned'] ?? '') ?? w.points))
            .clamp(0, vipThreshold);
    _openCounterScreen(
      _PassItemData(
        businessId: w.businessId,
        placeName: w.businessName,
        kind: isVip
            ? context.tr('VIP PASS')
            : context.tr("MEMBER · {0} pts to VIP", {'0': toVip}),
        memberName: widget.customerName ?? context.tr('You'),
        points: progressValue,
        pointsNeeded: target,
        benefit: w.rewardTitle.isNotEmpty
            ? w.rewardTitle
            : context.tr('Member reward'),
        validity: complete
            ? (isStamp
                  ? context.tr('Stamp complete!')
                  : context.tr('Active pass'))
            : (isStamp
                  ? context.tr("{0} stamps to go", {
                      '0': target - progressValue,
                    })
                  : context.tr("{0} pts to go", {'0': target - progressValue})),
        isActive: complete,
      ),
    );
  }

  void _openCounterScreen(_PassItemData pass) {
    final matchingVip = widget.vipPasses
        .where((vp) => vp.businessId == pass.businessId && vp.usable)
        .firstOrNull;
    if (matchingVip != null) {
      _openVipPassAtCounter(matchingVip);
      return;
    }
    final matchingWallet = widget.wallets
        ?.where((w) => w.businessId == pass.businessId)
        .firstOrNull;
    final visits = int.tryParse(matchingWallet?.icons['timesVisited'] ?? '') ?? 0;
    final minPts = int.tryParse(matchingWallet?.icons['minRedeemPoints'] ?? '') ?? 0;
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => PassAtCounterScreen(
          placeName: pass.placeName,
          kind: pass.kind,
          memberName: pass.memberName ?? context.tr('Member'),
          benefit: pass.benefit,
          validity: pass.validity ?? context.tr('Active'),
          visitCount: visits,
          minBill: minPts,
        ),
      ),
    );
  }

  void _openVipPassAtCounter(CustomerVipPassItem vp) {
    final validDate = DateFormat('dd MMM yyyy').format(vp.validUntil);
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => PassAtCounterScreen(
          placeName: vp.businessName,
          kind: vp.passName.toUpperCase(),
          memberName: vp.holderName,
          benefit: vp.discountLabel,
          validity: 'Valid until $validDate',
          visitCount: vp.visitsUsed,
          minBill: vp.minBillAmount.round(),
          passNumber: vp.passNumber,
          discountSummary: vp.discountType.toUpperCase() == 'FLAT'
              ? '₹${vp.discountValue.round()}'
              : '${vp.discountValue.toStringAsFixed(0)}%',
          nonTransferableNote: vp.nonTransferableNote,
        ),
      ),
    );
  }

  Widget _buildVipPassCard(BuildContext context, CustomerVipPassItem vp) {
    final validDate = DateFormat('dd MMM yyyy').format(vp.validUntil);
    final visitsText = vp.maxVisits != null
        ? '${vp.remainingVisits ?? 0} of ${vp.maxVisits} visits left'
        : '${vp.visitsUsed} visits used · Unlimited';
    final isUsable = vp.usable;

    return GestureDetector(
      onTap: () => _openVipPassAtCounter(vp),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: isUsable
                ? const [
                    Color(0xFF062C22),
                    Color(0xFF0A4B3A),
                    Color(0xFF0F6B52),
                  ]
                : const [Color(0xFF2B2F36), Color(0xFF3E444D)],
          ),
          borderRadius: HeyLaneRadius.borderL,
          border: Border.all(
            color: isUsable ? const Color(0x66F59E0B) : Colors.white24,
            width: 1.2,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.14),
              blurRadius: 16,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: isUsable
                        ? const Color(0x33F59E0B)
                        : Colors.white.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(
                      color: isUsable
                          ? const Color(0x88FCD34D)
                          : Colors.white24,
                    ),
                  ),
                  child: Text(
                    isUsable ? 'OFFICIAL VIP PASS' : vp.effectiveStatus,
                    style: const TextStyle(
                      fontFamily: 'Geist',
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFFFCD34D),
                      letterSpacing: 0.9,
                    ),
                  ),
                ),
                const Spacer(),
                GestureDetector(
                  onTap: () {
                    Clipboard.setData(ClipboardData(text: vp.passNumber));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Copied Pass # ${vp.passNumber}')),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          vp.passNumber,
                          style: const TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                            letterSpacing: 0.8,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Icon(
                          Icons.copy_rounded,
                          size: 13,
                          color: Color(0xFFFCD34D),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              vp.businessName,
              style: HeyLaneType.caption(
                color: Colors.white70,
              ).copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 2),
            Text(
              vp.passName,
              style: HeyLaneType.title2(
                color: Colors.white,
              ).copyWith(fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 4),
            Text(
              vp.discountLabel,
              style: const TextStyle(
                fontFamily: 'Geist',
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: Color(0xFFFCD34D),
              ),
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'ORIGINAL HOLDER',
                          style: HeyLaneType.caption(
                            color: Colors.white60,
                          ).copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          vp.holderName,
                          style: HeyLaneType.label(
                            color: Colors.white,
                          ).copyWith(fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          'VALID UNTIL',
                          style: HeyLaneType.caption(
                            color: Colors.white60,
                          ).copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          validDate,
                          style: HeyLaneType.label(
                            color: Colors.white,
                          ).copyWith(fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                const Icon(
                  Icons.verified_user_outlined,
                  size: 14,
                  color: Color(0xFFA7F3D0),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '$visitsText · Non-transferable (ID/OTP verified at desk)',
                    style: HeyLaneType.caption(
                      color: const Color(0xFFD1FAE5),
                    ).copyWith(fontSize: 11),
                  ),
                ),
                const Icon(
                  Icons.qr_code_2_rounded,
                  size: 18,
                  color: Colors.white,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVipProgressCard(BuildContext context, VipPassProgressItem prog) {
    final spentStr = NumberFormat.decimalPattern(
      'en_IN',
    ).format(prog.currentSpend.round());
    final targetStr = NumberFormat.decimalPattern(
      'en_IN',
    ).format(prog.minSpendThreshold.round());
    final remainStr = NumberFormat.decimalPattern(
      'en_IN',
    ).format(prog.remainingToUnlock.round());
    final ratio = (prog.progressPct / 100.0).clamp(0.0, 1.0);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderL,
        border: Border.all(
          color: context.heyLane.isDark
              ? Colors.white.withValues(alpha: 0.12)
              : Colors.black.withValues(alpha: 0.08),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  '${prog.businessName} · ${prog.passName}',
                  style: HeyLaneType.label(
                    color: context.heyLane.text,
                  ).copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              Text(
                '${prog.progressPct}%',
                style: HeyLaneType.label(
                  color: HeyLaneColors.emerald,
                ).copyWith(fontWeight: FontWeight.w900),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: ratio,
              minHeight: 7,
              backgroundColor: HeyLaneColors.emerald.withValues(alpha: 0.14),
              valueColor: const AlwaysStoppedAnimation<Color>(
                HeyLaneColors.emerald,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '₹$spentStr / ₹$targetStr spent · Spend ₹$remainStr more to unlock ${prog.passName}',
            style: HeyLaneType.caption(
              color: context.heyLane.subtle,
            ).copyWith(fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final cards = _walletCards;
    final hasVipData =
        widget.vipPasses.isNotEmpty || widget.vipProgress.isNotEmpty;
    final hasData =
        hasVipData ||
        cards.isNotEmpty ||
        (widget.coupons?.isNotEmpty ?? false) ||
        (widget.rewards?.isNotEmpty ?? false);
    if (!hasData && widget.isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (!hasData && widget.errorMessage != null) {
      return Scaffold(
        appBar: AppBar(title: Text(context.tr('Passes'))),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  context.tr(
                    'Could not load your loyalty passes. Please try again.',
                  ),
                ),
                const SizedBox(height: 16),
                TextButton(
                  onPressed: widget.onRetry,
                  child: Text(context.tr('Retry')),
                ),
              ],
            ),
          ),
        ),
      );
    }
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(72),
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              8,
              HeyLaneSpacing.screenMargin,
              6,
            ),
            child: Builder(
              builder: (context) {
                final isDark = context.heyLane.isDark;
                final glassColor = isDark
                    ? const Color(0xCC1C2228)
                    : Colors.white.withValues(alpha: 0.80);
                final glassBorder = isDark
                    ? Colors.white.withValues(alpha: 0.14)
                    : Colors.black.withValues(alpha: 0.08);
                final glassShadow = BoxShadow(
                  color: Colors.black.withValues(alpha: isDark ? 0.24 : 0.06),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                );
                return Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                        child: Container(
                          height: 48,
                          padding: const EdgeInsets.symmetric(horizontal: 18),
                          decoration: BoxDecoration(
                            color: glassColor,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: glassBorder),
                            boxShadow: [glassShadow],
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            context.tr('Passes'),
                            style: HeyLaneType.title2(
                              color: context.heyLane.text,
                            ).copyWith(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ),
                    ),
                    const Spacer(),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                        child: GestureDetector(
                          onTap: () =>
                              AppShellController.pushNamed(context, '/search'),
                          child: Container(
                            height: 48,
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            decoration: BoxDecoration(
                              color: glassColor,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: glassBorder),
                              boxShadow: [glassShadow],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.explore_outlined,
                                  size: 18,
                                  color: HeyLaneColors.emerald,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  context.tr('Find places'),
                                  style: HeyLaneType.label(
                                    color: context.heyLane.text,
                                  ).copyWith(fontSize: 13.5),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
      bottomNavigationBar:
          hasData && (widget.isOffline || widget.errorMessage != null)
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  context.tr('Pull down to refresh'),
                  textAlign: TextAlign.center,
                ),
              ),
            )
          : null,
      body: RefreshIndicator(
        onRefresh: () async => widget.onRetry?.call(),
        child:
            (!hasVipData &&
                cards.isEmpty &&
                (widget.coupons == null || widget.coupons!.isEmpty) &&
                (widget.rewards == null || widget.rewards!.isEmpty))
            ? LayoutBuilder(
                builder: (context, constraints) => SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  child: SizedBox(
                    height: constraints.maxHeight,
                    child: _buildEmptyState(context),
                  ),
                ),
              )
            : ListView(
                controller: widget.scrollController,
                physics: const AlwaysScrollableScrollPhysics(
                  parent: BouncingScrollPhysics(),
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: HeyLaneSpacing.screenMargin,
                  vertical: HeyLaneSpacing.s2,
                ),
                children: [
                  if (widget.vipPasses.isNotEmpty) ...[
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Text(
                        context.tr('Your VIP Passes'),
                        style: HeyLaneType.title3(
                          color: context.heyLane.text,
                        ).copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                    ...widget.vipPasses.map(
                      (vp) => _buildVipPassCard(context, vp),
                    ),
                    const SizedBox(height: 16),
                  ],
                  if (widget.vipProgress.isNotEmpty) ...[
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Text(
                        context.tr('Unlock VIP Pass'),
                        style: HeyLaneType.title3(
                          color: context.heyLane.text,
                        ).copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                    ...widget.vipProgress.map(
                      (prog) => _buildVipProgressCard(context, prog),
                    ),
                    const SizedBox(height: 16),
                  ],

                  if (cards.isNotEmpty) ...[
                    LoyaltyCardCarousel(
                      cardIds: cards.map((card) => card.businessId).toList(),
                      itemBuilder: (context, index) {
                        final card = cards[index];
                        return PassCard(
                          placeName: card.placeName,
                          kind: card.kind,
                          memberName: card.memberName,
                          points: card.points,
                          pointsNeeded: card.pointsNeeded,
                          benefit: card.benefit,
                          validity: card.validity,
                          isActive: card.isActive,
                          onTap: () => _openCounterScreen(card),
                        );
                      },
                    ),

                    const SizedBox(height: 12),
                    Center(
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          HeyLaneIcon(
                            HeyLaneIconName.uiInfo,
                            size: 14,
                            color: context.heyLane.subtle,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              cards.length > 1
                                  ? context.tr(
                                      'Swipe to switch. Tap a card to show it at the counter.',
                                    )
                                  : context.tr(
                                      'Tap your card to show it at the counter.',
                                    ),
                              textAlign: TextAlign.center,
                              style: HeyLaneType.caption(
                                color: context.heyLane.subtle,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: HeyLaneSpacing.sectionGap),

                    // 2. Business Loyalty Cards (Recent 3 sorted by visit, with filter chips & View more)
                    Builder(
                      builder: (context) {
                        final allWallets = sortWalletsByRecentVisit(
                          widget.wallets ?? const [],
                          widget.pointsHistory,
                        );
                        final filteredWallets = allWallets
                            .where(
                              (w) => walletMatchesFilter(w, _loyaltyFilter),
                            )
                            .toList();
                        final previewWallets = filteredWallets.take(2).toList();
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  context.tr('LOYALTY PROGRAMS & VISITS'),
                                  style: HeyLaneType.overline(
                                    color: context.heyLane.muted,
                                  ),
                                ),
                                const Spacer(),
                                Text(
                                  context.tr("{0} active", {
                                    '0': allWallets.length,
                                  }),
                                  style: HeyLaneType.caption(
                                    color: context.heyLane.accent,
                                  ).copyWith(fontWeight: FontWeight.w700),
                                ),
                              ],
                            ),
                            const SizedBox(height: HeyLaneSpacing.s2),
                            buildLoyaltyFilterChipsRow(
                              context,
                              _loyaltyFilter,
                              (f) => setState(() => _loyaltyFilter = f),
                            ),
                            const SizedBox(height: HeyLaneSpacing.s3),
                            if (previewWallets.isEmpty)
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(16),
                                decoration: HeyLaneElevation.cardDecoration(
                                  context,
                                  borderRadius: HeyLaneRadius.borderM,
                                ),
                                child: Text(
                                  context.tr(
                                    'No loyalty programs match this filter',
                                  ),
                                  style: HeyLaneType.bodyS(
                                    color: context.heyLane.muted,
                                  ),
                                ),
                              )
                            else
                              ...previewWallets.map(
                                (w) => GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  onTap: () =>
                                      Navigator.of(
                                        context,
                                        rootNavigator: true,
                                      ).push(
                                        MaterialPageRoute(
                                          builder: (_) =>
                                              LoyaltyProgramDetailScreen(
                                                wallet: w,
                                                customerName:
                                                    widget.customerName,
                                                pointsHistory:
                                                    widget.pointsHistory ??
                                                    const [],
                                                rewards:
                                                    widget.rewards ?? const [],
                                                coupons:
                                                    widget.coupons ?? const [],
                                                onOpenAtCounter: () =>
                                                    _openWalletAtCounter(w),
                                              ),
                                        ),
                                      ),
                                  child: _buildBusinessLoyaltyCard(context, w),
                                ),
                              ),
                            if (allWallets.isNotEmpty)
                              SizedBox(
                                width: double.infinity,
                                child: OutlinedButton(
                                  onPressed: () =>
                                      Navigator.of(
                                        context,
                                        rootNavigator: true,
                                      ).push(
                                        MaterialPageRoute(
                                          builder: (_) => LoyaltyProgramsScreen(
                                            wallets: allWallets,
                                            coupons: widget.coupons ?? const [],
                                            rewards: widget.rewards ?? const [],
                                            pointsHistory:
                                                widget.pointsHistory ??
                                                const [],
                                            customerName: widget.customerName,
                                            initialFilter: _loyaltyFilter,
                                            onOpenAtCounter:
                                                _openWalletAtCounter,
                                          ),
                                        ),
                                      ),
                                  style: OutlinedButton.styleFrom(
                                    foregroundColor: HeyLaneColors.emerald,
                                    side: BorderSide(
                                      color: HeyLaneColors.emerald.withValues(
                                        alpha: 0.4,
                                      ),
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 12,
                                    ),
                                  ),
                                  child: Text(
                                    context.tr('View more ({0})', {
                                      '0': filteredWallets.length,
                                    }),
                                    style: HeyLaneType.label(
                                      color: HeyLaneColors.emerald,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ],

                  // 2b. Live Coupon Codes (only 2 shown, View all opens AllCouponsScreen)
                  if (widget.coupons != null && widget.coupons!.isNotEmpty) ...[
                    const SizedBox(height: HeyLaneSpacing.sectionGap),
                    Row(
                      children: [
                        Text(
                          context.tr('COUPON CODES'),
                          style: HeyLaneType.overline(
                            color: context.heyLane.muted,
                          ),
                        ),
                        const Spacer(),
                        TextButton(
                          onPressed: () =>
                              Navigator.of(context, rootNavigator: true).push(
                                MaterialPageRoute(
                                  builder: (_) => AllCouponsScreen(
                                    coupons: widget.coupons!,
                                  ),
                                ),
                              ),
                          child: Text(
                            context.tr('View all ({0})', {
                              '0': widget.coupons!.length,
                            }),
                            style: HeyLaneType.caption(
                              color: HeyLaneColors.emerald,
                            ).copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: HeyLaneSpacing.s2),
                    ...widget.coupons!
                        .take(2)
                        .toList()
                        .asMap()
                        .entries
                        .map(
                          (e) => CouponTicketCard(
                            coupon: e.value,
                            paletteIndex: e.key,
                          ),
                        ),
                  ],

                  // 2c. Live Loyalty Rewards (only 3 shown, View all opens AllRewardsScreen)
                  if (widget.rewards != null && widget.rewards!.isNotEmpty) ...[
                    const SizedBox(height: HeyLaneSpacing.sectionGap),
                    Row(
                      children: [
                        Text(
                          context.tr('LOYALTY REWARDS'),
                          style: HeyLaneType.overline(
                            color: context.heyLane.muted,
                          ),
                        ),
                        const Spacer(),
                        TextButton(
                          onPressed: () =>
                              Navigator.of(context, rootNavigator: true).push(
                                MaterialPageRoute(
                                  builder: (_) => AllRewardsScreen(
                                    rewards: widget.rewards!,
                                  ),
                                ),
                              ),
                          child: Text(
                            context.tr('View all ({0})', {
                              '0': widget.rewards!.length,
                            }),
                            style: HeyLaneType.caption(
                              color: HeyLaneColors.emerald,
                            ).copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: HeyLaneSpacing.s2),
                    ...widget.rewards!
                        .take(3)
                        .toList()
                        .asMap()
                        .entries
                        .map(
                          (e) => LoyaltyRewardVoucherCard(
                            reward: e.value,
                            colorIndex: e.key,
                          ),
                        ),
                  ],

                  const SizedBox(height: HeyLaneSpacing.sectionGap),

                  // 4. "Recent" timeline
                  Text(
                    context.tr('RECENT ACTIVITY'),
                    style: HeyLaneType.overline(color: context.heyLane.muted),
                  ),
                  const SizedBox(height: HeyLaneSpacing.s3),

                  if (widget.pointsHistory != null &&
                      widget.pointsHistory!.isNotEmpty)
                    ...widget.pointsHistory!.take(10).map((entry) {
                      final sign = entry.delta >= 0 ? '+' : '';
                      final dateLabel = DateFormat(
                        'd MMM, h:mm a',
                      ).format(entry.occurredAt.toLocal());
                      return _buildTimelineItem(
                        place: entry.businessName,
                        action: entry.reason,
                        points: context.tr("{0}{1} pts", {
                          '0': sign,
                          '1': entry.delta,
                        }),
                        time: dateLabel,
                      );
                    })
                  else
                    Container(
                      padding: const EdgeInsets.symmetric(
                        vertical: 24,
                        horizontal: 16,
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        context.tr('No activity yet'),
                        style: HeyLaneType.caption(
                          color: context.heyLane.muted,
                        ),
                      ),
                    ),

                  const SizedBox(height: HeyLaneSpacing.sectionGap),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: OutlinedButton.icon(
                      onPressed: () => _showPassTermsSheet(context),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: context.heyLane.text,
                        side: BorderSide(color: context.heyLane.border),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      icon: const Icon(
                        Icons.gavel_rounded,
                        size: 18,
                        color: HeyLaneColors.emerald,
                      ),
                      label: Text(
                        context.tr('Pass Terms & Conditions'),
                        style: HeyLaneType.label(color: context.heyLane.text),
                      ),
                    ),
                  ),

                  // 128px content bottom padding so items clear floating tab bar
                  SizedBox(height: TabContentViewport.bottomGap(context, 24)),
                ],
              ),
      ),
    );
  }

  Future<void> _showPassTermsSheet(BuildContext context) async {
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: context.heyLane.surface,
      shape: const RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      builder: (ctx) => FutureBuilder<dynamic>(
        future: LaneChatApiClient.request(
          'GET',
          '/customer/loyalty/terms',
        ).then((r) => r.data).catchError((_) => null),
        builder: (modalCtx, snap) {
          final data = snap.data is Map
              ? Map<String, dynamic>.from(snap.data as Map)
              : <String, dynamic>{};
          final masterTerms =
              (data['masterPassTerms']?.toString().trim().isNotEmpty == true)
              ? data['masterPassTerms'].toString().trim()
              : context.tr(
                  'All HeyLane Passes & Loyalty rewards are subject to active partner participation, valid customer account verification, and fair-use redemption limits.',
                );
          final apiBizTerms =
              (data['businessTerms'] as List?)
                  ?.whereType<Map>()
                  .map((e) => Map<String, dynamic>.from(e))
                  .toList() ??
              <Map<String, dynamic>>[];

          final fallbackBizTerms = (widget.wallets ?? const <LoyaltyWallet>[])
              .map(
                (w) => {
                  'businessName': w.businessName,
                  'programName':
                      w.icons['programName'] ?? '${w.businessName} Loyalty',
                  'terms': (w.icons['passTerms'] ?? '').trim().isNotEmpty
                      ? w.icons['passTerms']!.trim()
                      : w.rewardTitle,
                },
              )
              .toList();

          final bizTerms = apiBizTerms.isNotEmpty
              ? apiBizTerms
              : fallbackBizTerms;

          return SafeArea(
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.sizeOf(modalCtx).height * 0.78,
              ),
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: context.heyLane.subtle.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      context.tr('Pass Terms & Conditions'),
                      style: HeyLaneType.title3(color: context.heyLane.text),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: context.heyLane.background,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: context.heyLane.border),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            context.tr('HEYLANE PLATFORM RULES (MASTER PANEL)'),
                            style: HeyLaneType.overline(
                              color: HeyLaneColors.emeraldDark,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            masterTerms,
                            style: HeyLaneType.body(
                              color: context.heyLane.text,
                            ).copyWith(height: 1.45),
                          ),
                        ],
                      ),
                    ),
                    if (bizTerms.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        context.tr('BUSINESS LOYALTY RULES'),
                        style: HeyLaneType.overline(
                          color: context.heyLane.muted,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ...bizTerms.map(
                        (b) => Container(
                          width: double.infinity,
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: context.heyLane.background,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: context.heyLane.border),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${b['businessName'] ?? ''} · ${b['programName'] ?? ''}',
                                style: HeyLaneType.label(
                                  color: context.heyLane.text,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                (b['terms'] ?? '').toString(),
                                style: HeyLaneType.caption(
                                  color: context.heyLane.muted,
                                ).copyWith(height: 1.4),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            HeyLaneIcon(
              HeyLaneIconName.tabPasses,
              size: 56,
              color: context.heyLane.adaptive(
                HeyLaneColors.track,
                HeyLaneAppearance.darkMuted,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              context.tr('Visit a place on HeyLane to start filling a wheel'),
              textAlign: TextAlign.center,
              style: HeyLaneType.title3(color: context.heyLane.text),
            ),
            const SizedBox(height: 8),
            Text(
              context.tr('Each visit earns points towards a loyalty pass.'),
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),
            const SizedBox(height: 24),
            HeyLaneButton.primary(
              label: context.tr('Find places'),
              onPressed: () =>
                  AppShellController.selectTab(HeyLaneTab.laneMaps),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBusinessLoyaltyCard(BuildContext context, LoyaltyWallet w) {
    final meta = w.icons;
    final programName = (meta['programName'] ?? '').trim().isNotEmpty
        ? meta['programName']!.trim()
        : context.tr("{0} Loyalty", {'0': w.businessName});
    final pointsPer100 = double.tryParse(meta['pointsPer100'] ?? '') ?? 10.0;
    final ptValue =
        double.tryParse(meta['redemptionValuePerPoint'] ?? '') ?? 0.25;
    final minRedeem = int.tryParse(meta['minRedeemPoints'] ?? '') ?? 100;
    final maxRedeemPct =
        double.tryParse(meta['maxRedeemPercent'] ?? '') ?? 50.0;
    final stampEnabled =
        meta['stampEnabled'] == 'true' ||
        w.loyaltyType.toUpperCase() == 'STAMP';
    final stampsRequired =
        int.tryParse(meta['stampsRequired'] ?? '') ??
        (w.target > 0 ? w.target : 6);
    final stampReward = (meta['stampReward'] ?? '').trim().isNotEmpty
        ? meta['stampReward']!.trim()
        : w.rewardTitle;
    final visits = int.tryParse(meta['timesVisited'] ?? '') ?? w.stamps;
    final stampComplete = stampEnabled && visits >= stampsRequired;

    final ptsRateLabel = pointsPer100 == pointsPer100.roundToDouble()
        ? context.tr("{0} pts / ₹100", {'0': pointsPer100.toInt()})
        : context.tr("{0} pts / ₹100", {'0': pointsPer100.toStringAsFixed(1)});
    final ptValLabel = ptValue == ptValue.roundToDouble()
        ? context.tr("1 pt = ₹{0}", {'0': ptValue.toInt()})
        : context.tr("1 pt = ₹{0}", {'0': ptValue.toStringAsFixed(2)});

    final target = stampEnabled
        ? stampsRequired
        : (minRedeem > 0 ? minRedeem : 100);
    final current = stampEnabled ? visits : w.points;
    final remaining = (target - current).clamp(0, target);

    return Container(
      margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s4),
      padding: const EdgeInsets.all(16),
      decoration: HeyLaneElevation.cardDecoration(
        context,
        borderRadius: HeyLaneRadius.borderL,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _LoyaltyArcRing(
                size: 52,
                progress: target > 0 ? (current / target).clamp(0.0, 1.0) : 0.0,
                label:
                    '${(target > 0 ? ((current / target) * 100).round().clamp(0, 100) : 0)}%',
              ),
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
                      style: HeyLaneType.caption(
                        color: context.heyLane.accent,
                      ).copyWith(fontWeight: FontWeight.w700),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              HeyLaneStatusChip.member(
                label: remaining == 0
                    ? (stampEnabled
                          ? context.tr('Stamp Done!')
                          : context.tr('Active!'))
                    : context.tr("{0} Visit{1}", {
                        '0': visits,
                        '1': visits == 1 ? '' : 's',
                      }),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Points & Visits summary strip
          Wrap(
            spacing: 10,
            runSpacing: 6,
            children: [
              _buildMetaPill(
                Icons.card_membership_rounded,
                context.tr('LOYALTY CARD'),
              ),
              _buildMetaPill(
                Icons.stars_rounded,
                context.tr("{0} pts balance", {'0': w.points}),
              ),
              _buildMetaPill(
                Icons.directions_walk_rounded,
                context.tr("{0} visit{1}", {
                  '0': visits,
                  '1': visits == 1 ? '' : 's',
                }),
              ),
              _buildMetaPill(
                Icons.trending_up_rounded,
                context.tr("Earn {0}", {'0': ptsRateLabel}),
              ),
              _buildMetaPill(
                Icons.currency_rupee_rounded,
                context.tr("{0} (up to {1}% off)", {
                  '0': ptValLabel,
                  '1': maxRedeemPct.toInt(),
                }),
              ),
            ],
          ),

          if (stampEnabled) ...[
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF0F2C24), Color(0xFF173D32)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: HeyLaneRadius.borderM,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        context.tr('STAMP CARD'),
                        style: HeyLaneType.overline(color: HeyLaneColors.gold),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: stampComplete
                              ? HeyLaneColors.emerald
                              : context.heyLane.surface.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          stampComplete
                              ? context.tr('STAMP COMPLETE!')
                              : context.tr("{0} / {1} stamps", {
                                  '0': visits,
                                  '1': stampsRequired,
                                }),
                          style: HeyLaneType.caption(
                            color: HeyLaneColors.white,
                          ).copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    stampReward.isNotEmpty
                        ? context.tr("Collect {0} stamps → {1}", {
                            '0': stampsRequired,
                            '1': stampReward,
                          })
                        : context.tr(
                            "Collect {0} stamps to unlock your free reward",
                            {'0': stampsRequired},
                          ),
                    style: HeyLaneType.caption(
                      color: Colors.white.withValues(alpha: 0.9),
                    ).copyWith(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: List.generate(stampsRequired.clamp(1, 12), (i) {
                      final filled = i < visits;
                      return Container(
                        width: 30,
                        height: 30,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: filled
                              ? HeyLaneColors.gold
                              : context.heyLane.surface.withValues(alpha: 0.10),
                          border: Border.all(
                            color: filled
                                ? HeyLaneColors.gold
                                : Colors.white.withValues(alpha: 0.28),
                            width: 1.5,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: filled
                            ? const Icon(
                                Icons.check_rounded,
                                size: 16,
                                color: Color(0xFF0F2C24),
                              )
                            : Text(
                                '${i + 1}',
                                style: HeyLaneType.caption(
                                  color: Colors.white.withValues(alpha: 0.7),
                                ).copyWith(fontWeight: FontWeight.w700),
                              ),
                      );
                    }),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildMetaPill(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: context.heyLane.surfaceMuted,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: HeyLaneColors.emerald),
          const SizedBox(width: 4),
          Text(
            label,
            style: HeyLaneType.caption(
              color: context.heyLane.secondaryText,
            ).copyWith(fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  Widget _buildTimelineItem({
    required String place,
    required String action,
    required String points,
    required String time,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s2),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(
              color: HeyLaneColors.goldTint,
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: HeyLaneIcon(
                HeyLaneIconName.tabPasses,
                size: 18,
                color: HeyLaneColors.goldInk,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  place,
                  style: HeyLaneType.label(color: context.heyLane.text),
                ),
                Text(
                  action,
                  style: HeyLaneType.caption(color: context.heyLane.muted),
                ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                points,
                style: TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: context.heyLane.accent,
                ),
              ),
              Text(
                time,
                style: HeyLaneType.caption(color: context.heyLane.subtle),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _LoyaltyArcRing extends StatelessWidget {
  final double size;
  final double progress;
  final String label;

  const _LoyaltyArcRing({
    required this.size,
    required this.progress,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _LoyaltyArcPainter(
          progress: progress.clamp(0.0, 1.0),
          trackColor: context.heyLane.border,
          progressColor: progress >= 1.0
              ? HeyLaneColors.gold
              : HeyLaneColors.emerald,
        ),
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              fontFamily: 'Geist',
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: context.heyLane.text,
            ),
          ),
        ),
      ),
    );
  }
}

class _LoyaltyArcPainter extends CustomPainter {
  final double progress;
  final Color trackColor;
  final Color progressColor;

  const _LoyaltyArcPainter({
    required this.progress,
    required this.trackColor,
    required this.progressColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.shortestSide - 6) / 2;
    final rect = Rect.fromCircle(center: center, radius: radius);

    final trackPaint = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4.5;
    canvas.drawCircle(center, radius, trackPaint);

    if (progress > 0) {
      final arcPaint = Paint()
        ..color = progressColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4.5
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(
        rect,
        -math.pi / 2,
        2 * math.pi * progress,
        false,
        arcPaint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _LoyaltyArcPainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.trackColor != trackColor ||
      oldDelegate.progressColor != progressColor;
}
