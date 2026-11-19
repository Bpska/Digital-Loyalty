import 'package:flutter/material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// SearchScreen: Pushed screen from search field (08b-search.png).
/// Floating tab bar remains visible.
class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _query = '';
  String _activeChip = 'Open now';

  final List<String> _recentSearches = [
    'Filter coffee near KIIT',
    'Biju Mandi Saheed Nagar',
    'Apollo Pharmacy 24h',
  ];

  final List<_PickedItem> _pickedForYou = [
    _PickedItem(
      name: 'Blueberry Cafe',
      category: 'Café',
      distance: '350 m',
      reason: 'Ananya and 2 others have been',
      points: 640,
    ),
    _PickedItem(
      name: 'Saheed Mandi Produce',
      category: 'Grocery',
      distance: '650 m',
      reason: "Your circle's favourite this week",
      points: 750,
    ),
    _PickedItem(
      name: 'Khandagiri Bakery',
      category: 'Bakery',
      distance: '1.2 km',
      reason: '220 points here already',
      points: 220,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _searchController.addListener(() {
      setState(() => _query = _searchController.text.trim());
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: HeyLaneColors.paper,
        elevation: 0,
        titleSpacing: HeyLaneSpacing.screenMargin,
        title: Row(
          children: [
            // Focused input field with emerald ring
            Expanded(
              child: Container(
                height: 48,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: HeyLaneColors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: HeyLaneColors.emerald, width: 2.0),
                  boxShadow: [
                    BoxShadow(
                      color: HeyLaneColors.emerald.withValues(alpha: 0.15),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.uiSearch, size: 20, color: HeyLaneColors.emerald),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: _searchController,
                        autofocus: true,
                        style: HeyLaneType.input(),
                        decoration: InputDecoration(
                          hintText: 'Search places, vibes, items...',
                          hintStyle: HeyLaneType.body(color: HeyLaneColors.ink4),
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.zero,
                        ),
                      ),
                    ),
                    if (_query.isNotEmpty)
                      GestureDetector(
                        onTap: () => _searchController.clear(),
                        child: const HeyLaneIcon(HeyLaneIconName.uiClose, size: 18, color: HeyLaneColors.ink4),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 8),
            // Cancel button
            HeyLaneButton.text(
              label: 'Cancel',
              onPressed: () => Navigator.of(context).pop(),
            ),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s3,
        ),
        children: [
          // Quick Chips: Open now, Circle's picks, My passes
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                'Open now',
                "Circle's picks",
                'My passes',
                'Cafés',
                'Grocery',
              ].map((chip) {
                final isSelected = chip == _activeChip;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: HeyLaneFilterChip(
                    label: chip,
                    isSelected: isSelected,
                    onTap: () => setState(() => _activeChip = chip),
                  ),
                );
              }).toList(),
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),

          // 1. RECENT SEARCHES
          if (_query.isEmpty) ...[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('RECENT', style: HeyLaneType.overline()),
                HeyLaneButton.text(
                  label: 'Clear',
                  onPressed: () => setState(() => _recentSearches.clear()),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Container(
              decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
              child: Column(
                children: _recentSearches.map((item) {
                  return ListTile(
                    leading: const HeyLaneIcon(HeyLaneIconName.uiClock, size: 18, color: HeyLaneColors.ink4),
                    title: Text(item, style: HeyLaneType.body()),
                    trailing: const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.ink4),
                    onTap: () {
                      _searchController.text = item;
                    },
                  );
                }).toList(),
              ),
            ),

            const SizedBox(height: HeyLaneSpacing.sectionGap),

            // 2. PICKED FOR YOU
            Text('PICKED FOR YOU', style: HeyLaneType.overline()),
            const SizedBox(height: 12),
            ..._pickedForYou.map((place) => _buildPickedItem(place)),

            const SizedBox(height: HeyLaneSpacing.sectionGap),

            // 3. BROWSE CATEGORIES
            Text('BROWSE CATEGORIES', style: HeyLaneType.overline()),
            const SizedBox(height: 12),
            _buildBrowseRow(),
          ] else ...[
            // As-you-type live results with bold match
            Text('MATCHING SPOTS', style: HeyLaneType.overline()),
            const SizedBox(height: 12),
            ..._pickedForYou.map((place) => _buildLiveMatchItem(place, _query)),
          ],

          // 128px bottom padding to clear floating tab bar
          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }

  Widget _buildPickedItem(_PickedItem item) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Navigator.of(context).pushNamed(
          '/place',
          arguments: {
            'placeName': item.name,
            'categoryEyebrow': '${item.category.toUpperCase()} · PATIA',
          },
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
        child: Row(
          children: [
            HeyLaneAvatar(name: item.name, size: 44),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.name, style: HeyLaneType.label()),
                  const SizedBox(height: 2),
                  Text(
                    '${item.category} · ${item.distance}',
                    style: HeyLaneType.caption(color: HeyLaneColors.ink4),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.uiStar, size: 14, color: HeyLaneColors.gold),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          item.reason,
                          style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(
                            fontWeight: FontWeight.w500,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.ink4),
          ],
        ),
      ),
    );
  }

  Widget _buildLiveMatchItem(_PickedItem item, String match) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Navigator.of(context).pushNamed(
          '/place',
          arguments: {
            'placeName': item.name,
            'categoryEyebrow': '${item.category.toUpperCase()} · PATIA',
          },
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(14),
        decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderM),
        child: Row(
          children: [
            const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 20, color: HeyLaneColors.emerald),
            const SizedBox(width: 12),
            Expanded(
              child: RichText(
                text: TextSpan(
                  style: HeyLaneType.body(color: HeyLaneColors.ink),
                  children: [
                    TextSpan(
                      text: item.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    TextSpan(
                      text: ' · ${item.category} (${item.distance})',
                      style: TextStyle(color: HeyLaneColors.ink4),
                    ),
                  ],
                ),
              ),
            ),
            const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.ink4),
          ],
        ),
      ),
    );
  }

  Widget _buildBrowseRow() {
    final list = [
      {'name': 'Cafés', 'icon': HeyLaneIconName.catCafe},
      {'name': 'Grocery', 'icon': HeyLaneIconName.catGrocery},
      {'name': 'Pharmacies', 'icon': HeyLaneIconName.catPharmacy},
      {'name': 'Stays', 'icon': HeyLaneIconName.catStay},
    ];

    return Row(
      children: list.map((cat) {
        return Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () {
              Navigator.of(context).pop();
              AppShellController.selectTab(HeyLaneTab.laneMaps, categoryFilter: cat['name'] as String);
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 4),
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderM),
              child: Column(
                children: [
                  HeyLaneIcon(cat['icon'] as HeyLaneIconName, size: 24),
                  const SizedBox(height: 6),
                  Text(
                    cat['name'] as String,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }
}

class _PickedItem {
  final String name;
  final String category;
  final String distance;
  final String reason;
  final int points;

  _PickedItem({
    required this.name,
    required this.category,
    required this.distance,
    required this.reason,
    required this.points,
  });
}
