import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// HeyLane Filter Chip: Height 36-40, full pill, 16-18 icon + 13.5 label.
/// Off: glass or white with hairline.
/// On: night fill with white text (or gold fill with night text on dark surfaces).
class HeyLaneFilterChip extends StatelessWidget {
  final String label;
  final HeyLaneIconName? icon;
  final bool isSelected;
  final VoidCallback onTap;
  final bool onDark;

  const HeyLaneFilterChip({
    super.key,
    required this.label,
    this.icon,
    required this.isSelected,
    required this.onTap,
    this.onDark = false,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    Border? border;

    if (isSelected) {
      if (onDark) {
        bg = HeyLaneColors.gold;
        fg = HeyLaneColors.night;
      } else {
        bg = context.heyLane.adaptive(HeyLaneColors.night, HeyLaneAppearance.darkAccent);
        fg = context.heyLane.adaptive(HeyLaneColors.white, HeyLaneAppearance.darkBackground);
      }
    } else {
      if (onDark) {
        bg = const Color(0x2912332A);
        fg = HeyLaneColors.textSoftOnDark;
        border = Border.all(color: HeyLaneColors.hairlineOnDark);
      } else {
        bg = context.heyLane.surface;
        fg = context.heyLane.text;
        border = Border.all(color: context.heyLane.border);
      }
    }

    return GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        onTap();
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        height: 38,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: HeyLaneRadius.borderFull,
          border: border,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              HeyLaneIcon(icon!, size: 16, color: fg),
              const SizedBox(width: 6),
            ],
            Text(
              label,
              style: HeyLaneType.label(color: fg).copyWith(
                fontSize: 13.5,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

enum HeyLaneStatusChipType {
  tableOrBooking, // Green (Table/Booking)
  preorder,       // Gold (Preorder)
  member,         // Night + Gold text (Member)
}

/// Status chip in list rows: height 24, radius 8.
class HeyLaneStatusChip extends StatelessWidget {
  final String label;
  final HeyLaneStatusChipType type;

  const HeyLaneStatusChip({
    super.key,
    required this.label,
    required this.type,
  });

  const HeyLaneStatusChip.booking({
    super.key,
    this.label = 'Table',
  }) : type = HeyLaneStatusChipType.tableOrBooking;

  const HeyLaneStatusChip.preorder({
    super.key,
    this.label = 'Preorder',
  }) : type = HeyLaneStatusChipType.preorder;

  const HeyLaneStatusChip.member({
    super.key,
    this.label = 'Member',
  }) : type = HeyLaneStatusChipType.member;

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;

    switch (type) {
      case HeyLaneStatusChipType.tableOrBooking:
        bg = context.heyLane.selection;
        fg = HeyLaneColors.emerald;
        break;
      case HeyLaneStatusChipType.preorder:
        bg = HeyLaneColors.goldTint;
        fg = HeyLaneColors.goldInk;
        break;
      case HeyLaneStatusChipType.member:
        bg = HeyLaneColors.night;
        fg = HeyLaneColors.gold;
        break;
    }

    return Container(
      height: 24,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: HeyLaneRadius.borderXs,
      ),
      alignment: Alignment.center,
      child: Text(
        label,
        style: TextStyle(
          fontFamily: 'Geist',
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: fg,
        ),
      ),
    );
  }
}
