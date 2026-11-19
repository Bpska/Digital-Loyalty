import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';

/// VibesScreen: "Lane Vibes" (10-lane-vibes.png / V4Vibes.dc.html).
/// Pushed from Home/Place; Tab Bar remains visible.
class VibesScreen extends StatefulWidget {
  final ScrollController? scrollController;

  const VibesScreen({super.key, this.scrollController});

  @override
  State<VibesScreen> createState() => _VibesScreenState();
}

class _VibesScreenState extends State<VibesScreen> {
  int _selectedSegment = 0; // 0 = Your circle, 1 = Community

  // Circle members row data
  final List<Map<String, dynamic>> _circlePeople = [
    {
      'name': 'Priya',
      'hasNew': true,
      'isSeen': false,
    },
    {
      'name': 'Kunal',
      'hasNew': true,
      'isSeen': false,
    },
    {
      'name': 'Ananya',
      'hasNew': true,
      'isSeen': false,
    },
    {
      'name': 'Rahul',
      'hasNew': false,
      'isSeen': true,
    },
    {
      'name': 'Sneha',
      'hasNew': false,
      'isSeen': true,
    },
  ];

  // Alternating quote cards data
  final List<Map<String, dynamic>> _quoteCards = [
    {
      'author': 'Kunal',
      'time': '3 days ago',
      'text': 'Ask for the evening slot. They remember your cut.',
      'placeName': 'Example Salon',
      'placeMeta': 'Salon · 1.1 km · you have a pass here',
      'isDark': true,
      'imageUrl': 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=400&q=80',
    },
    {
      'author': 'Ananya',
      'time': '2 weeks ago',
      'text': 'Quiet before 10, and the filter coffee is the reason I go.',
      'placeName': 'Example Café',
      'placeMeta': 'Café · 650 m · 640 of your points here',
      'isDark': false,
      'imageUrl': 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80',
    },
  ];

  // Places your circle keeps going back to
  final List<Map<String, String>> _lovedPlaces = [
    {
      'name': 'Example Café',
      'meta': 'Café · 650 m',
      'friendsCount': '4 friends',
      'imageUrl': 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=500&q=80',
    },
    {
      'name': 'Example Grocery',
      'meta': 'Grocery · 1.4 km',
      'friendsCount': '3 friends',
      'imageUrl': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80',
    },
    {
      'name': 'Example Salon',
      'meta': 'Salon · 1.1 km',
      'friendsCount': '2 friends',
      'imageUrl': 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=500&q=80',
    },
  ];

  @override
  Widget build(BuildContext context) {
    final topPadding = MediaQuery.of(context).padding.top;
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SingleChildScrollView(
        controller: widget.scrollController,
        // Bottom padding ensures complete clearance of the floating tab bar (64 + 20 + bottomInset + margin)
        padding: EdgeInsets.fromLTRB(
          0,
          topPadding + HeyLaneSpacing.s2,
          0,
          bottomInset + 128,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // a) HEADER & TITLE ("Lane Vibes" + "Share a vibe" button)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      GestureDetector(
                        onTap: () => Navigator.of(context).maybePop(),
                        child: const SizedBox(
                          width: 44,
                          height: 44,
                          child: Center(
                            child: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: HeyLaneColors.ink),
                          ),
                        ),
                      ),
                      const Spacer(),
                      // "Share a vibe" action button
                      GestureDetector(
                        onTap: () {},
                        child: Container(
                          height: 44,
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          decoration: BoxDecoration(
                            color: HeyLaneColors.night,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Row(
                            children: [
                              const HeyLaneIcon(HeyLaneIconName.uiPlus, size: 18, color: HeyLaneColors.gold),
                              const SizedBox(width: 6),
                              Text(
                                'Share a vibe',
                                style: HeyLaneType.label(color: HeyLaneColors.white).copyWith(fontSize: 14),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text('Lane Vibes', style: HeyLaneType.displayL()),
                  const SizedBox(height: 4),
                  Text('What people you know say about Patia.', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
                  const SizedBox(height: 18),

                  // b) SEGMENTED CONTROL: "Your circle" / "Community" with "3 new" badge
                  Container(
                    height: 44,
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.segment,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      children: [
                        // "Your circle"
                        Expanded(
                          child: GestureDetector(
                            onTap: () => setState(() => _selectedSegment = 0),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 200),
                              decoration: BoxDecoration(
                                color: _selectedSegment == 0 ? HeyLaneColors.white : Colors.transparent,
                                borderRadius: BorderRadius.circular(999),
                                boxShadow: _selectedSegment == 0
                                    ? [
                                        BoxShadow(
                                          color: HeyLaneColors.night.withValues(alpha: 0.12),
                                          blurRadius: 6,
                                          offset: const Offset(0, 2),
                                        ),
                                      ]
                                    : null,
                              ),
                              child: Center(
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      'Your circle',
                                      style: TextStyle(
                                        fontFamily: 'Geist',
                                        fontSize: 14,
                                        fontWeight: _selectedSegment == 0 ? FontWeight.w600 : FontWeight.w500,
                                        color: HeyLaneColors.ink,
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    // "3 new" badge
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: HeyLaneColors.gold,
                                        borderRadius: BorderRadius.circular(999),
                                      ),
                                      child: const Text(
                                        '3 new',
                                        style: TextStyle(
                                          fontFamily: 'Geist',
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w700,
                                          color: HeyLaneColors.night,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                        // "Community"
                        Expanded(
                          child: GestureDetector(
                            onTap: () => setState(() => _selectedSegment = 1),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 200),
                              decoration: BoxDecoration(
                                color: _selectedSegment == 1 ? HeyLaneColors.white : Colors.transparent,
                                borderRadius: BorderRadius.circular(999),
                                boxShadow: _selectedSegment == 1
                                    ? [
                                        BoxShadow(
                                          color: HeyLaneColors.night.withValues(alpha: 0.12),
                                          blurRadius: 6,
                                          offset: const Offset(0, 2),
                                        ),
                                      ]
                                    : null,
                              ),
                              child: Center(
                                child: Text(
                                  'Community',
                                  style: TextStyle(
                                    fontFamily: 'Geist',
                                    fontSize: 14,
                                    fontWeight: _selectedSegment == 1 ? FontWeight.w600 : FontWeight.w500,
                                    color: _selectedSegment == 1 ? HeyLaneColors.ink : HeyLaneColors.ink2,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),

            // Empty state for "Your circle" when contacts not shared
            if (_selectedSegment == 0 && _circlePeople.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin, vertical: 32),
                child: Column(
                  children: [
                    Text(
                      'Turn on contacts to see what friends say',
                      textAlign: TextAlign.center,
                      style: HeyLaneType.title3(color: HeyLaneColors.ink),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Your neighbourhood network is waiting.',
                      textAlign: TextAlign.center,
                      style: HeyLaneType.body(color: HeyLaneColors.ink3),
                    ),
                    const SizedBox(height: 20),
                    HeyLaneButton.secondary(
                      label: 'See Community',
                      onPressed: () => setState(() => _selectedSegment = 1),
                    ),
                  ],
                ),
              ),

            // c) FRIENDS ROW: Horizontal scroll of avatars with new-vibe rings
            if (_circlePeople.isNotEmpty)
            SizedBox(
              height: 84,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
                itemCount: _circlePeople.length,
                separatorBuilder: (_, __) => const SizedBox(width: 14),
                itemBuilder: (context, index) {
                  final person = _circlePeople[index];
                  final hasNew = person['hasNew'] as bool;
                  final isSeen = person['isSeen'] as bool;

                  return GestureDetector(
                    onTap: () {},
                    child: SizedBox(
                      width: 64,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          HeyLaneAvatar(
                            name: person['name'] as String,
                            size: 56,
                            ring: hasNew ? HeyLaneAvatarRing.newVibe : HeyLaneAvatarRing.none,
                            isVibeSeen: isSeen,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            person['name'] as String,
                            style: TextStyle(
                              fontFamily: 'Geist',
                              fontSize: 12,
                              fontWeight: hasNew ? FontWeight.w600 : FontWeight.w400,
                              color: HeyLaneColors.ink,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 16),

            // d) FEATURED PHOTO VIBE (430 tall, full photo, gradient, glass place bar)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: _buildFeaturedVibeCard(context),
            ),

            const SizedBox(height: 16),

            // e) ALTERNATING QUOTE CARDS (Night / White alternating)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Column(
                children: _quoteCards.map((q) => _buildQuoteCard(context, q)).toList(),
              ),
            ),

            const SizedBox(height: 24),

            // f) "YOUR CIRCLE KEEPS GOING BACK" (Horizontal photo row of places)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Text('Your circle keeps going back', style: HeyLaneType.title2()),
            ),
            const SizedBox(height: 12),

            SizedBox(
              height: 196,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
                itemCount: _lovedPlaces.length,
                separatorBuilder: (_, __) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final place = _lovedPlaces[index];

                  return GestureDetector(
                    onTap: () {
                      Navigator.of(context).pushNamed('/place');
                    },
                    child: Container(
                      width: 150,
                      height: 196,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(22),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(22),
                        child: Stack(
                          children: [
                            Positioned.fill(
                              child: Image.network(
                                place['imageUrl']!,
                                fit: BoxFit.cover,
                              ),
                            ),
                            // Dark gradient overlay
                            Positioned.fill(
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  gradient: LinearGradient(
                                    begin: Alignment.topCenter,
                                    end: Alignment.bottomCenter,
                                    colors: [
                                      Colors.transparent,
                                      const Color(0xFF071E18).withValues(alpha: 0.92),
                                    ],
                                    stops: const [0.4, 1.0],
                                  ),
                                ),
                              ),
                            ),
                            // Friends badge on top left
                            Positioned(
                              left: 10,
                              top: 10,
                              child: Container(
                                height: 26,
                                padding: const EdgeInsets.symmetric(horizontal: 8),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.88),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const SizedBox(
                                      width: 24,
                                      height: 16,
                                      child: Stack(
                                        children: [
                                          Positioned(left: 0, child: HeyLaneAvatar(name: 'AR', size: 16)),
                                          Positioned(left: 8, child: HeyLaneAvatar(name: 'KS', size: 16)),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      place['friendsCount']!,
                                      style: const TextStyle(
                                        fontFamily: 'Geist',
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        color: HeyLaneColors.ink,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            // Place info bottom
                            Positioned(
                              left: 12,
                              right: 12,
                              bottom: 12,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    place['name']!,
                                    style: const TextStyle(
                                      fontFamily: 'Geist',
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w600,
                                      color: HeyLaneColors.white,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  Text(
                                    place['meta']!,
                                    style: TextStyle(
                                      fontFamily: 'Geist',
                                      fontSize: 12,
                                      color: Colors.white.withValues(alpha: 0.8),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 24),

            // g) TRUST LINE
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 18, color: HeyLaneColors.emerald),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Community reviews stay open to everyone, and rewards never depend on a positive review.',
                      style: HeyLaneType.bodyS(color: HeyLaneColors.ink3),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // FEATURED PHOTO VIBE CARD
  Widget _buildFeaturedVibeCard(BuildContext context) {
    return Container(
      height: 430,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.night.withValues(alpha: 0.22),
            blurRadius: 40,
            offset: const Offset(0, 18),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(28),
        child: Stack(
          children: [
            // Full photo
            Positioned.fill(
              child: Image.network(
                'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
                fit: BoxFit.cover,
              ),
            ),
            // Gradient overlay
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.42),
                      Colors.transparent,
                      Colors.black.withValues(alpha: 0.05),
                      const Color(0xFF071E18).withValues(alpha: 0.92),
                    ],
                    stops: const [0.0, 0.28, 0.40, 1.0],
                  ),
                ),
              ),
            ),
            // Top author bar
            Positioned(
              left: 16,
              right: 16,
              top: 16,
              child: Row(
                children: [
                  const HeyLaneAvatar(name: 'Priya Mishra', size: 36),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Priya', style: HeyLaneType.label(color: HeyLaneColors.white)),
                        Text('your contact · yesterday', style: HeyLaneType.caption(color: Colors.white.withValues(alpha: 0.8))),
                      ],
                    ),
                  ),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.2),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                    ),
                    child: const Center(
                      child: HeyLaneIcon(HeyLaneIconName.uiBookmark, size: 18, color: HeyLaneColors.white),
                    ),
                  ),
                ],
              ),
            ),

            // Bottom quote & place pill
            Positioned(
              left: 20,
              right: 20,
              bottom: 18,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '“',
                    style: TextStyle(
                      fontFamily: 'Bricolage Grotesque',
                      fontWeight: FontWeight.w700,
                      fontSize: 56,
                      height: 0.5,
                      color: HeyLaneColors.gold,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Order the thali and ask for extra rasam. Everyone in the family left happy.',
                    style: HeyLaneType.quote(color: HeyLaneColors.white).copyWith(fontSize: 22, height: 1.25),
                  ),
                  const SizedBox(height: 14),

                  // Glass Place Bar at bottom
                  GestureDetector(
                    onTap: () {
                      Navigator.of(context).pushNamed('/place');
                    },
                    child: Container(
                      height: 56,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: HeyLaneColors.white,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Center(
                              child: HeyLaneIcon(HeyLaneIconName.catRestaurant, size: 22, color: HeyLaneColors.night),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Example Restaurant', style: HeyLaneType.label(color: HeyLaneColors.white)),
                                Text(
                                  '900 m · Open · 2 others in your circle went',
                                  style: HeyLaneType.caption(color: Colors.white.withValues(alpha: 0.82)),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: HeyLaneColors.gold,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Center(
                              child: HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.night),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // QUOTE CARD (Alternating Night & White)
  Widget _buildQuoteCard(BuildContext context, Map<String, dynamic> q) {
    final isDark = q['isDark'] as bool;
    final bgColor = isDark ? HeyLaneColors.night : HeyLaneColors.white;
    final textColor = isDark ? HeyLaneColors.textOnDark : HeyLaneColors.ink;
    final subColor = isDark ? HeyLaneColors.textSoftOnDark : HeyLaneColors.ink3;
    final chipBg = isDark ? Colors.white.withValues(alpha: 0.08) : HeyLaneColors.paper;

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(
          color: isDark ? Colors.transparent : HeyLaneColors.hairline,
        ),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.night.withValues(alpha: isDark ? 0.25 : 0.08),
            blurRadius: 30,
            offset: const Offset(0, 14),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Author row + gold closing quote
          Row(
            children: [
              HeyLaneAvatar(name: q['author'] as String, size: 34),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(q['author'] as String, style: HeyLaneType.label(color: textColor)),
                    Text('your contact · ${q['time']}', style: HeyLaneType.caption(color: subColor)),
                  ],
                ),
              ),
              Text(
                '”',
                style: TextStyle(
                  fontFamily: 'Bricolage Grotesque',
                  fontWeight: FontWeight.w700,
                  fontSize: 44,
                  height: 0.6,
                  color: HeyLaneColors.gold,
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          // Quote Text (Bricolage 20/27)
          Text(
            q['text'] as String,
            style: GoogleFonts.bricolageGrotesque(
              fontSize: 20,
              height: 27 / 20,
              fontWeight: FontWeight.w500,
              letterSpacing: -0.2,
              color: textColor,
            ),
          ),

          const SizedBox(height: 14),

          // Place Strip link at bottom
          GestureDetector(
            onTap: () {
              Navigator.of(context).pushNamed('/place');
            },
            child: Container(
              height: 52,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: chipBg,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(
                      q['imageUrl'] as String,
                      width: 40,
                      height: 40,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(q['placeName'] as String, style: HeyLaneType.label(color: textColor)),
                        Text(q['placeMeta'] as String, style: HeyLaneType.caption(color: subColor), maxLines: 1, overflow: TextOverflow.ellipsis),
                      ],
                    ),
                  ),
                  HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 14, color: subColor),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
