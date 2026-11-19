import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/widgets/mini_wheel.dart';
import 'package:scanloyal_customer/screens/pass_at_counter_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

class _PassItemData {
  final String placeName;
  final String kind;
  final String? memberName;
  final int points;
  final int pointsNeeded;
  final String benefit;
  final String? validity;
  final bool isActive;

  _PassItemData({
    required this.placeName,
    required this.kind,
    this.memberName,
    this.points = 640,
    this.pointsNeeded = 1000,
    required this.benefit,
    this.validity,
    this.isActive = true,
  });
}

/// PassesScreen: Primary Passes tab UI.
/// - Wallet stack: active card in front, 2 behind at scale 0.97/0.94, offset 56-64px so headers show.
/// - Tapping a card brings it forward; tapping the active card opens pass-at-counter.
/// - "Filling up" section with MiniWheel rows.
/// - "Fill the wheel, get the pass" 3-step explanation.
/// - "Recent" timeline.
class PassesScreen extends StatefulWidget {
  final ScrollController scrollController;

  /// Live data props — when non-null and non-empty these replace design-spec placeholders.
  final List<LoyaltyWallet>? wallets;
  final List<PointsEntry>? pointsHistory;
  final String? customerName;
  final bool isLoading;
  final bool isOffline;
  final String? errorMessage;
  final VoidCallback? onRetry;

  const PassesScreen({
    super.key,
    required this.scrollController,
    this.wallets,
    this.pointsHistory,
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
  int _activeStackIndex = 0;

  static final List<_PassItemData> _designSpecCards = [
    _PassItemData(
      placeName: 'Blueberry Cafe',
      kind: 'CAFÉ PASS',
      memberName: 'Rahul Patnaik',
      points: 1000,
      pointsNeeded: 1000,
      benefit: '10% off eligible bills',
      validity: 'Valid till Mar 2027',
      isActive: true,
    ),
    _PassItemData(
      placeName: 'Saheed Mandi Store',
      kind: 'GROCERY PASS',
      memberName: 'Rahul Patnaik',
      points: 750,
      pointsNeeded: 1000,
      benefit: '₹50 off on carts > ₹399',
      validity: '250 to go',
      isActive: false,
    ),
    _PassItemData(
      placeName: 'Apollo Care Pharmacy',
      kind: 'PHARMACY PASS',
      memberName: 'Rahul Patnaik',
      points: 400,
      pointsNeeded: 1000,
      benefit: 'Priority counter & 5% off',
      validity: '600 to go',
      isActive: false,
    ),
  ];

  List<_PassItemData> get _walletCards {
    final live = widget.wallets;
    if (live == null || live.isEmpty) return _designSpecCards;
    final name = widget.customerName;
    final sorted = [...live]
      ..sort((a, b) {
        final pa = a.target > 0 ? a.points / a.target : 0.0;
        final pb = b.target > 0 ? b.points / b.target : 0.0;
        return pb.compareTo(pa);
      });
    return sorted.map((w) {
      final target = w.target > 0 ? w.target : 1000;
      return _PassItemData(
        placeName: w.businessName,
        kind: '${w.loyaltyType.toUpperCase()} PASS',
        memberName: name,
        points: w.points,
        pointsNeeded: target,
        benefit: w.rewardTitle.isNotEmpty ? w.rewardTitle : 'Member reward',
        validity: w.points >= target
            ? 'Active pass'
            : '${target - w.points} to go',
        isActive: false,
      );
    }).toList();
  }

  void _openCounterScreen(_PassItemData pass) {
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => PassAtCounterScreen(
          placeName: pass.placeName,
          kind: pass.kind,
          memberName: pass.memberName ?? 'Rahul Patnaik',
          benefit: pass.benefit,
          validity: pass.validity ?? 'Valid till Mar 2027',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Passes', style: HeyLaneType.displayL()),
        actions: [
          HeyLaneButton.text(
            label: 'Find places',
            onPressed: () => AppShellController.pushNamed(context, '/search'),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: _walletCards.isEmpty
          ? _buildEmptyState(context)
          : ListView(
        controller: widget.scrollController,
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s2,
        ),
        children: [
          Text(
            'Your neighborhood loyalty passes. Konark wheel fills with each visit.',
            style: HeyLaneType.body(color: HeyLaneColors.ink3),
          ),
          const SizedBox(height: 20),

          // 1. Wallet Stack (3 cards overlapping, offset 60px)
          SizedBox(
            height: 216.0 + (2 * 56.0),
            child: Stack(
              children: List.generate(_walletCards.length, (index) {
                // Calculate display order relative to active index
                final relIndex = (index - _activeStackIndex) % _walletCards.length;
                final pos = (relIndex < 0) ? relIndex + _walletCards.length : relIndex;

                final double topOffset = pos * 56.0;
                final double scale = 1.0 - (pos * 0.03);
                final bool isTop = pos == 0;

                return AnimatedPositioned(
                  duration: const Duration(milliseconds: 280),
                  curve: Curves.easeOut,
                  top: topOffset,
                  left: 0,
                  right: 0,
                  child: Center(
                    child: Transform.scale(
                      scale: scale,
                      alignment: Alignment.topCenter,
                      child: PassCard(
                        placeName: _walletCards[index].placeName,
                        kind: _walletCards[index].kind,
                        memberName: _walletCards[index].memberName,
                        points: _walletCards[index].points,
                        pointsNeeded: _walletCards[index].pointsNeeded,
                        benefit: _walletCards[index].benefit,
                        validity: _walletCards[index].validity,
                        isActive: _walletCards[index].isActive,
                        onTap: () {
                          if (isTop) {
                            _openCounterScreen(_walletCards[index]);
                          } else {
                            setState(() {
                              _activeStackIndex = index;
                            });
                          }
                        },
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),

          const SizedBox(height: 12),
          Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 14, color: HeyLaneColors.ink4),
                const SizedBox(width: 6),
                Text(
                  'Tap the top card to show it at the counter',
                  style: HeyLaneType.caption(color: HeyLaneColors.ink4),
                ),
              ],
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),

          // 2. Filling up section (Mini wheel rows)
          Row(
            children: [
              Text('FILLING UP', style: HeyLaneType.overline()),
              const Spacer(),
              if (widget.wallets == null || widget.wallets!.isEmpty)
                const HeyLaneSampleBadge(),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s3),

          if (widget.wallets != null && widget.wallets!.isNotEmpty)
            ...widget.wallets!.map((w) {
              final target = w.target > 0 ? w.target : 1000;
              return _buildFillingUpRow(
                placeName: w.businessName,
                points: w.points,
                needed: target,
                benefit: w.rewardTitle.isNotEmpty ? w.rewardTitle : 'Member reward',
              );
            })
          else ...[
            _buildFillingUpRow(
              placeName: 'Biju Mandi Fresh Produce',
              points: 640,
              needed: 1000,
              benefit: 'Fresh seasonal bag & ₹40 voucher',
            ),
            _buildFillingUpRow(
              placeName: 'Khandagiri Artisan Bakery',
              points: 850,
              needed: 1000,
              benefit: 'Free beverage on every order',
            ),
            _buildFillingUpRow(
              placeName: 'Puri Sweets Corner',
              points: 250,
              needed: 1000,
              benefit: '15% festive sweet discount',
            ),
          ],

          const SizedBox(height: HeyLaneSpacing.sectionGap),

          // 3. "Fill the wheel, get the pass" 3-step explanation
          Container(
            padding: const EdgeInsets.all(20),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Fill the wheel, get the pass', style: HeyLaneType.title3()),
                const SizedBox(height: 6),
                Text(
                  'Every merchant runs their own fair program. Rewards never depend on positive reviews.',
                  style: HeyLaneType.bodyS(color: HeyLaneColors.ink3),
                ),
                const SizedBox(height: 16),
                _buildStep(
                  step: '1',
                  title: 'Visit your favorite local spots',
                  desc: 'Earn points every time you shop or dine in your lane.',
                ),
                const SizedBox(height: 12),
                _buildStep(
                  step: '2',
                  title: 'Konark wheel lights up',
                  desc: '24 gold spokes fill as you approach the milestone.',
                ),
                const SizedBox(height: 12),
                _buildStep(
                  step: '3',
                  title: 'Show card at billing',
                  desc: 'Enjoy member rates, free items, and neighborhood perks.',
                ),
              ],
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),

          // 4. "Recent" timeline
          Text('RECENT ACTIVITY', style: HeyLaneType.overline()),
          const SizedBox(height: HeyLaneSpacing.s3),

          if (widget.pointsHistory != null && widget.pointsHistory!.isNotEmpty)
            ...widget.pointsHistory!.take(10).map((entry) {
              final sign = entry.delta >= 0 ? '+' : '';
              final dateLabel = DateFormat('d MMM, h:mm a').format(entry.occurredAt.toLocal());
              return _buildTimelineItem(
                place: entry.businessName,
                action: entry.reason,
                points: '$sign${entry.delta} pts',
                time: dateLabel,
              );
            })
          else ...[
            _buildTimelineItem(
              place: 'Blueberry Cafe',
              action: 'Points added · 5th visit',
              points: '+40 pts',
              time: 'Yesterday, 4:30 PM',
            ),
            _buildTimelineItem(
              place: 'Saheed Mandi Store',
              action: 'Points added · 3rd visit',
              points: '+65 pts',
              time: '15 Nov, 11:15 AM',
            ),
            _buildTimelineItem(
              place: 'Apollo Care Pharmacy',
              action: 'Pass started · Welcome bonus',
              points: '+100 pts',
              time: '12 Nov, 6:00 PM',
            ),
          ],

          // 128px content bottom padding so items clear floating tab bar
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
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
            const HeyLaneIcon(HeyLaneIconName.tabPasses, size: 56, color: HeyLaneColors.track),
            const SizedBox(height: 20),
            Text(
              'Visit a place on HeyLane to start filling a wheel',
              textAlign: TextAlign.center,
              style: HeyLaneType.title3(color: HeyLaneColors.ink),
            ),
            const SizedBox(height: 8),
            Text(
              'Each visit earns points towards a loyalty pass.',
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: HeyLaneColors.ink3),
            ),
            const SizedBox(height: 24),
            HeyLaneButton.primary(
              label: 'Find places',
              onPressed: () => AppShellController.selectTab(HeyLaneTab.laneMaps),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFillingUpRow({
    required String placeName,
    required int points,
    required int needed,
    required String benefit,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: HeyLaneSpacing.s3),
      padding: const EdgeInsets.all(16),
      decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
      child: Row(
        children: [
          MiniWheel(
            size: 52,
            points: points,
            pointsNeeded: needed,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(placeName, style: HeyLaneType.label()),
                const SizedBox(height: 2),
                Text(
                  '$points / $needed points · $benefit',
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          HeyLaneStatusChip.member(label: '${needed - points} to go'),
        ],
      ),
    );
  }

  Widget _buildStep({
    required String step,
    required String title,
    required String desc,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 24,
          height: 24,
          decoration: const BoxDecoration(
            color: HeyLaneColors.emeraldTint,
            shape: BoxShape.circle,
          ),
          alignment: Alignment.center,
          child: Text(
            step,
            style: const TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 12,
              color: HeyLaneColors.emerald,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: HeyLaneType.label()),
              const SizedBox(height: 2),
              Text(desc, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
            ],
          ),
        ),
      ],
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
        color: HeyLaneColors.white,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: HeyLaneColors.hairline),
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
              child: HeyLaneIcon(HeyLaneIconName.tabPasses, size: 18, color: HeyLaneColors.goldInk),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(place, style: HeyLaneType.label()),
                Text(action, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                points,
                style: const TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: HeyLaneColors.emerald,
                ),
              ),
              Text(time, style: HeyLaneType.caption(color: HeyLaneColors.ink4)),
            ],
          ),
        ],
      ),
    );
  }
}
