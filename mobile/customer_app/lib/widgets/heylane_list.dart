import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// ListRow: 52–80 tall, photo/icon tile left, chevron right, inset hairline divider.
class HeyLaneListRow extends StatelessWidget {
  final String title;
  final String? subtitle;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool showChevron;
  final bool showDivider;
  final double height;

  const HeyLaneListRow({
    super.key,
    required this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.onTap,
    this.showChevron = true,
    this.showDivider = true,
    this.height = 64.0,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap != null
              ? () {
                  HapticFeedback.lightImpact();
                  onTap!();
                }
              : null,
          child: Container(
            height: height,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                if (leading != null) ...[
                  leading!,
                  const SizedBox(width: 14),
                ],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        title,
                        style: HeyLaneType.body(color: context.heyLane.text).copyWith(
                          fontWeight: FontWeight.w500,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (subtitle != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: HeyLaneType.caption(color: context.heyLane.subtle),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailing != null) ...[
                  trailing!,
                  const SizedBox(width: 8),
                ],
                if (showChevron)
                  HeyLaneIcon(
                    HeyLaneIconName.uiChevronRight,
                    size: 16,
                    color: context.heyLane.subtle,
                  ),
              ],
            ),
          ),
        ),
        if (showDivider)
          Padding(
            padding: EdgeInsets.only(left: 60, right: 16),
            child: Divider(height: 1, color: context.heyLane.border),
          ),
      ],
    );
  }
}

/// SettingsGroup: white radius-22 container with caps overline header.
/// Rows inside with inset dividers.
class HeyLaneSettingsGroup extends StatelessWidget {
  final String? header;
  final List<Widget> children;

  const HeyLaneSettingsGroup({
    super.key,
    this.header,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (header != null) ...[
          Padding(
            padding: const EdgeInsets.only(left: 8, bottom: 8),
            child: Text(
              header!,
              style: HeyLaneType.overline(color: context.heyLane.subtle),
            ),
          ),
        ],
        Container(
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: context.heyLane.border),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(22),
            child: Column(
              children: children,
            ),
          ),
        ),
      ],
    );
  }
}
