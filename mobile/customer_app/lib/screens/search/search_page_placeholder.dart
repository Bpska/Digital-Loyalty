import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// SearchPage - Pushed screen from search field where floating tab bar remains visible.
class SearchPagePlaceholder extends StatelessWidget {
  const SearchPagePlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('Search', style: HeyLaneType.title3()),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s4,
        ),
        children: [
          Container(
            height: 48,
            padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.s3),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderM),
            child: Row(
              children: [
                const HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.ink3),
                const SizedBox(width: HeyLaneSpacing.s2),
                Expanded(
                  child: TextField(
                    autofocus: true,
                    style: HeyLaneType.input(),
                    decoration: const InputDecoration(
                      hintText: 'Search shops, groceries, cafes...',
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      contentPadding: EdgeInsets.zero,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.sectionGap),
          Text('Popular Searches', style: HeyLaneType.overline()),
          const SizedBox(height: HeyLaneSpacing.s2),
          Wrap(
            spacing: HeyLaneSpacing.s2,
            runSpacing: HeyLaneSpacing.s2,
            children: [
              'Biju Mandi',
              'Blueberry Cafe',
              'Apollo Pharmacy',
              'Fresh Milk',
              'Odia Sweets',
            ]
                .map((tag) => Chip(
                      label: Text(tag, style: HeyLaneType.label()),
                      backgroundColor: HeyLaneColors.white,
                      side: const BorderSide(color: HeyLaneColors.hairline),
                      shape: const StadiumBorder(),
                    ))
                .toList(),
          ),
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }
}
