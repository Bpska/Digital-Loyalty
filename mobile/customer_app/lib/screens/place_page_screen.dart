import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/pass_card.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/cafe_dining_suite.dart';

/// PlacePageScreen: Full detailed place profile view (09-place-page.png / V4Place.dc.html).
/// Tab bar remains visible.
class PlacePageScreen extends StatefulWidget {
  final String? businessId;
  final String? branchId;
  final String? businessType;
  final String? category;
  final String? phone;
  final String placeName;
  final String categoryEyebrow;
  final String subtitle;
  final String heroImageUrl;
  final List<String> coverPhotos;
  final String? description;
  final String? featuredQuote;
  final String? offerPrice;
  final String? offerText;
  final String? openingHours;
  final String? address;
  final int points;
  final int pointsNeeded;
  final bool showMenuFlag; // Feature flag for "People order" section (default: false per spec)

  const PlacePageScreen({
    super.key,
    this.businessId,
    this.branchId,
    this.businessType,
    this.category,
    this.phone,
    this.placeName = 'Example Café',
    this.categoryEyebrow = 'CAFÉ · PATIA',
    this.subtitle = 'South Indian coffee and tiffin',
    this.heroImageUrl = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80',
    this.coverPhotos = const [],
    this.description,
    this.featuredQuote,
    this.offerPrice,
    this.offerText,
    this.openingHours,
    this.address,
    this.points = 640,
    this.pointsNeeded = 1000,
    this.showMenuFlag = false, // Proposed feature behind flag
  });

  @override
  State<PlacePageScreen> createState() => _PlacePageScreenState();
}

class _PlacePageScreenState extends State<PlacePageScreen> {
  bool get isCafeOrDining {
    final bType = (widget.businessType ?? '').toUpperCase();
    final cat = '${widget.categoryEyebrow} ${widget.category ?? ''} ${widget.placeName}'.toLowerCase();
    return bType == 'CAFE' ||
        bType == 'RESTAURANT' ||
        cat.contains('caf') ||
        cat.contains('coffee') ||
        cat.contains('restaurant') ||
        cat.contains('food') ||
        cat.contains('dining') ||
        cat.contains('bakery') ||
        cat.contains('eatery') ||
        cat.contains('roastery');
  }
  bool _isSaved = true;
  late final PageController _photoPageController;
  int _currentPhotoIndex = 0;

  List<String> get _resolvedPhotos {
    if (widget.coverPhotos.isNotEmpty) {
      return widget.coverPhotos;
    }
    if (widget.heroImageUrl.isNotEmpty) {
      return [widget.heroImageUrl];
    }
    return [
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80',
    ];
  }

  @override
  void initState() {
    super.initState();
    _photoPageController = PageController();
  }

  @override
  void dispose() {
    _photoPageController.dispose();
    super.dispose();
  }

  final List<Map<String, String>> _menuItems = [
    {'name': 'Filter coffee', 'price': '₹60', 'tag': 'Most ordered'},
    {'name': 'Masala dosa', 'price': '₹140', 'tag': ''},
    {'name': 'Cold coffee', 'price': '₹180', 'tag': ''},
    {'name': 'Paneer sandwich', 'price': '₹240', 'tag': ''},
  ];

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: Stack(
        children: [
          // Main Scrollable Content
          SingleChildScrollView(
            // Bottom padding to clear: Dock (64) + gap (12) + TabBar (64) + safe area + margin
            padding: EdgeInsets.only(bottom: bottomInset + 180),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // a) HERO SECTION (500pt photo with glass buttons, eyebrow, title, photo dots)
                _buildHero(context),

                // b) QUICK-FACTS STRIP (Raised card, 76 tall, overlaps hero by 36px)
                _buildQuickFactsStrip(),

                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: HeyLaneSpacing.screenMargin,
                    vertical: HeyLaneSpacing.sectionGap,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // c) FRIEND PULL-QUOTE & CIRCLE VISITS
                      _buildFriendQuoteSection(context),

                      const SizedBox(height: HeyLaneSpacing.sectionGapLarge),

                      // d) YOUR PASS HERE
                      _buildYourPassSection(context),

                      // CAFÉ & DINING SUITE: Live Menu, Table QR Scanner, In-App Ordering & Visiting History with PDF Bills
                      if (isCafeOrDining) ...[
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                        CafeDiningSuite(
                          businessId: widget.businessId ?? 'b0000000-0000-4000-8000-000000000001',
                          branchId: widget.branchId,
                          businessName: widget.placeName,
                          branchName: widget.subtitle,
                          address: widget.address,
                          phone: widget.phone,
                        ),
                      ] else if (widget.showMenuFlag) ...[
                        const SizedBox(height: HeyLaneSpacing.sectionGapLarge),
                        _buildMenuSection(),
                      ],

                      const SizedBox(height: HeyLaneSpacing.sectionGapLarge),

                      // f) OFFER TICKET (Gold fill with perforation pattern)
                      _buildOfferTicket(),

                      const SizedBox(height: HeyLaneSpacing.sectionGapLarge),

                      // g) GETTING THERE (Small map preview, route, hours table, address)
                      _buildGettingThereSection(context),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // h) FLOATING ACTION DOCK
          // Positioned 12px above floating tab bar:
          // Tab bar sits at bottom: 20px + bottomInset; height: 64px.
          // Total dock bottom = bottomInset + 20 + 64 + 12 = bottomInset + 96px.
          Positioned(
            left: 16,
            right: 16,
            bottom: bottomInset + 96,
            child: _buildActionDock(context),
          ),
        ],
      ),
    );
  }

  // HERO SECTION
  Widget _buildHero(BuildContext context) {
    final photos = _resolvedPhotos;
    final totalPhotos = photos.length;

    return SizedBox(
      height: 500,
      child: Stack(
        children: [
          // Background Photo PageView (Horizontal swipeable carousel)
          Positioned.fill(
            child: PageView.builder(
              controller: _photoPageController,
              itemCount: totalPhotos,
              onPageChanged: (index) {
                setState(() {
                  _currentPhotoIndex = index;
                });
              },
              itemBuilder: (context, index) {
                final photoUrl = photos[index];
                return HeyLaneNetworkImage(
                  url: photoUrl,
                  fit: BoxFit.cover,
                  fallbackIcon: HeyLaneIconName.catCafe,
                );
              },
            ),
          ),

          // Gradient scrim
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black.withValues(alpha: 0.38),
                    Colors.transparent,
                    Colors.transparent,
                    const Color(0xFF081C16).withValues(alpha: 0.88),
                  ],
                  stops: const [0.0, 0.26, 0.45, 1.0],
                ),
              ),
            ),
          ),

          // Glass Action Buttons: Back, Share, Save
          Positioned(
            top: 59,
            left: 16,
            right: 16,
            child: Row(
              children: [
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiBack,
                  onTap: () => Navigator.of(context).maybePop(),
                ),
                const Spacer(),
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiShare,
                  onTap: () {},
                ),
                const SizedBox(width: 8),
                _buildGlassCircleButton(
                  icon: HeyLaneIconName.uiBookmark,
                  iconColor: _isSaved ? HeyLaneColors.gold : HeyLaneColors.white,
                  onTap: () {
                    setState(() {
                      _isSaved = !_isSaved;
                    });
                  },
                ),
              ],
            ),
          ),

          // Hero bottom text info & photo dots
          Positioned(
            left: 20,
            right: 20,
            bottom: 60,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Category eyebrow badge
                Container(
                  height: 28,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.18),
                    borderRadius: HeyLaneRadius.borderFull,
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.catCafe, size: 16, color: HeyLaneColors.gold),
                      const SizedBox(width: 6),
                      Text(
                        widget.categoryEyebrow,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.7,
                          color: HeyLaneColors.white,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),

                // Name (displayXl Bricolage 44pt)
                Text(
                  widget.placeName,
                  style: HeyLaneType.displayXl(color: HeyLaneColors.white),
                ),

                const SizedBox(height: 6),

                // Subtitle & Photo dots
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        widget.subtitle,
                        style: HeyLaneType.bodyS(color: Colors.white.withValues(alpha: 0.88)),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (totalPhotos > 1) ...[
                      const SizedBox(width: 8),
                      // Photo dots
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: List.generate(totalPhotos, (index) {
                          final isSelected = index == _currentPhotoIndex;
                          return GestureDetector(
                            onTap: () {
                              _photoPageController.animateToPage(
                                index,
                                duration: const Duration(milliseconds: 300),
                                curve: Curves.easeInOut,
                              );
                            },
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 250),
                              margin: const EdgeInsets.only(left: 4),
                              width: isSelected ? 18 : 6,
                              height: 4,
                              decoration: BoxDecoration(
                                color: isSelected ? HeyLaneColors.white : Colors.white.withValues(alpha: 0.45),
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                          );
                        }),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGlassCircleButton({
    required HeyLaneIconName icon,
    required VoidCallback onTap,
    Color? iconColor,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: Colors.white.withValues(alpha: 0.22),
          border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.1),
              blurRadius: 10,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Center(
          child: HeyLaneIcon(icon, size: 20, color: iconColor ?? HeyLaneColors.white),
        ),
      ),
    );
  }

  // QUICK-FACTS STRIP
  Widget _buildQuickFactsStrip() {
    return Transform.translate(
      offset: const Offset(0, -36),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 20),
        height: 76,
        decoration: BoxDecoration(
          color: HeyLaneColors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: HeyLaneColors.hairline),
          boxShadow: [
            BoxShadow(
              color: HeyLaneColors.night.withValues(alpha: 0.14),
              blurRadius: 32,
              offset: const Offset(0, 14),
            ),
          ],
        ),
        child: Row(
        children: [
          // Column 1: Walk time
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.catRide, size: 16, color: HeyLaneColors.ink),
                    const SizedBox(width: 4),
                    Text('8 min', style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 2),
                Text('650 m walk', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
              ],
            ),
          ),
          Container(width: 1, height: 40, color: HeyLaneColors.hairline),

          // Column 2: Open status
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(
                        color: HeyLaneColors.openGreen,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text('Open', style: HeyLaneType.label(color: HeyLaneColors.openGreen).copyWith(fontSize: 16, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 2),
                Text('till 11 pm', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
              ],
            ),
          ),
          Container(width: 1, height: 40, color: HeyLaneColors.hairline),

          // Column 3: Your points
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.tabPasses, size: 16, color: HeyLaneColors.gold),
                    const SizedBox(width: 4),
                    Text('${widget.points}', style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 16, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 2),
                Text('your points', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
              ],
            ),
          ),
        ],
      ),
    ),
    );
  }

  // FRIEND PULL-QUOTE & VISITS
  Widget _buildFriendQuoteSection(BuildContext context) {
    final quote = (widget.featuredQuote != null && widget.featuredQuote!.trim().isNotEmpty)
        ? widget.featuredQuote!
        : 'Quiet before 10, and the filter coffee is the reason I go.';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.description != null && widget.description!.trim().isNotEmpty) ...[
          Text(
            widget.description!,
            style: HeyLaneType.body(color: HeyLaneColors.ink2),
          ),
          const SizedBox(height: 20),
        ],

        // Giant quotation mark
        Text(
          '“',
          style: TextStyle(
            fontFamily: 'Bricolage Grotesque',
            fontWeight: FontWeight.w700,
            fontSize: 64,
            height: 0.6,
            color: HeyLaneColors.gold,
          ),
        ),
        const SizedBox(height: 8),

        // Friend pull quote
        Text(
          quote,
          style: HeyLaneType.quote(color: HeyLaneColors.ink),
        ),

        const SizedBox(height: 14),

        // Friend contact attribution row
        Row(
          children: [
            const HeyLaneAvatar(
              name: 'Ananya Ray',
              size: 36,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Ananya', style: HeyLaneType.label(color: HeyLaneColors.ink)),
                  Text('your contact · 2 weeks ago', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                ],
              ),
            ),
            // Pagination dots indicator
            Row(
              children: [
                Container(width: 16, height: 4, decoration: BoxDecoration(color: HeyLaneColors.ink, borderRadius: BorderRadius.circular(999))),
                const SizedBox(width: 4),
                Container(width: 6, height: 4, decoration: BoxDecoration(color: HeyLaneColors.segment, borderRadius: BorderRadius.circular(999))),
                const SizedBox(width: 4),
                Container(width: 6, height: 4, decoration: BoxDecoration(color: HeyLaneColors.segment, borderRadius: BorderRadius.circular(999))),
              ],
            ),
          ],
        ),

        const SizedBox(height: 16),

        // "3 people you know have been" card link
        GestureDetector(
          onTap: () {
            Navigator.of(context).pushNamed('/vibes');
          },
          child: Container(
            height: 48,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(
              color: HeyLaneColors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: HeyLaneColors.hairline),
            ),
            child: Row(
              children: [
                // Stacked avatars
                SizedBox(
                  width: 58,
                  height: 24,
                  child: Stack(
                    children: const [
                      Positioned(left: 0, child: HeyLaneAvatar(name: 'Ananya', size: 24)),
                      Positioned(left: 17, child: HeyLaneAvatar(name: 'Kunal', size: 24)),
                      Positioned(left: 34, child: HeyLaneAvatar(name: 'Priya', size: 24)),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: RichText(
                    text: TextSpan(
                      text: '3 people you know ',
                      style: HeyLaneType.bodyS(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w600),
                      children: [
                        TextSpan(
                          text: 'have been',
                          style: HeyLaneType.bodyS(color: HeyLaneColors.ink),
                        ),
                      ],
                    ),
                  ),
                ),
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.paper,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Center(
                    child: HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 14, color: HeyLaneColors.ink),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  // YOUR PASS HERE
  Widget _buildYourPassSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Your pass here', style: HeyLaneType.title2()),
            Text('Sample programme', style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontWeight: FontWeight.w600)),
          ],
        ),
        const SizedBox(height: 14),

        // Konark Wheel PassCard in progress state
        Center(
          child: PassCard(
            placeName: widget.placeName,
            kind: 'CAFÉ PASS',
            points: widget.points,
            pointsNeeded: widget.pointsNeeded,
            benefit: '10% off eligible bills',
            isActive: false, // Progress state
            onTap: () {
              AppShellController.selectTab(HeyLaneTab.passes);
            },
          ),
        ),

        const SizedBox(height: 12),
        Text(
          'Every bill here lights up more of the wheel. At 1,000 points, start the pass: 10% off eligible bills for 12 months, on bills over ₹300.',
          style: HeyLaneType.bodyS(color: HeyLaneColors.ink3),
        ),
      ],
    );
  }

  // PEOPLE ORDER (MENU) - FEATURE FLAGGED
  Widget _buildMenuSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('People order', style: HeyLaneType.title2()),
            Text('Sample menu', style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontWeight: FontWeight.w600)),
          ],
        ),
        const SizedBox(height: 10),

        ..._menuItems.map((item) {
          final hasTag = item['tag']!.isNotEmpty;

          return Container(
            height: 44,
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(
              children: [
                Text(item['name']!, style: HeyLaneType.bodyL(color: HeyLaneColors.ink)),
                if (hasTag) ...[
                  const SizedBox(width: 8),
                  Container(
                    height: 20,
                    padding: const EdgeInsets.symmetric(horizontal: 7),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emeraldTint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Center(
                      child: Text(
                        item['tag']!,
                        style: const TextStyle(
                          fontFamily: 'Geist',
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: HeyLaneColors.emerald,
                        ),
                      ),
                    ),
                  ),
                ],
                // Dotted leader line
                Expanded(
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 8),
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        return Flex(
                          direction: Axis.horizontal,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: List.generate(
                            (constraints.constrainWidth() / 8).floor(),
                            (_) => const SizedBox(
                              width: 2,
                              height: 1,
                              child: DecoratedBox(
                                decoration: BoxDecoration(color: HeyLaneColors.ink4),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
                Text(item['price']!, style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 15)),
              ],
            ),
          );
        }),
      ],
    );
  }

  // OFFER TICKET
  Widget _buildOfferTicket() {
    final price = (widget.offerPrice != null && widget.offerPrice!.trim().isNotEmpty)
        ? widget.offerPrice!
        : '₹99';
    final text = (widget.offerText != null && widget.offerText!.trim().isNotEmpty)
        ? widget.offerText!
        : '2 filter coffees before 10 am';

    return Container(
      height: 104,
      decoration: BoxDecoration(
        color: HeyLaneColors.gold,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Stack(
        children: [
          Row(
            children: [
              // Left stub (Price + OFFER)
              SizedBox(
                width: 104,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      price,
                      style: GoogleFonts.bricolageGrotesque(
                        fontSize: price.length > 5 ? 24 : 30,
                        height: 1.0,
                        fontWeight: FontWeight.w700,
                        color: HeyLaneColors.night,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'OFFER',
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                        color: HeyLaneColors.night,
                      ),
                    ),
                  ],
                ),
              ),

              // Dashed vertical separator
              CustomPaint(
                size: const Size(1, 76),
                painter: _DashedLinePainter(color: HeyLaneColors.night.withValues(alpha: 0.35)),
              ),

              // Right stub description
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        text,
                        style: HeyLaneType.label(color: HeyLaneColors.night).copyWith(fontSize: 16),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Weekdays · from this place · Special',
                        style: HeyLaneType.caption(color: HeyLaneColors.night.withValues(alpha: 0.8)),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Perforation cutouts (24pt paper circles at top and bottom of divider line)
          Positioned(
            left: 92,
            top: -12,
            child: Container(
              width: 24,
              height: 24,
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper,
                shape: BoxShape.circle,
              ),
            ),
          ),
          Positioned(
            left: 92,
            bottom: -12,
            child: Container(
              width: 24,
              height: 24,
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper,
                shape: BoxShape.circle,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // GETTING THERE
  Widget _buildGettingThereSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Getting there', style: HeyLaneType.title2()),
        const SizedBox(height: 14),

        // Small map preview container
        Container(
          height: 168,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Stack(
              children: [
                // Basemap background
                Positioned.fill(
                  child: HeyLaneNetworkImage(
                    url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=800&q=80',
                    fit: BoxFit.cover,
                    fallbackIcon: HeyLaneIconName.tabLaneMaps,
                  ),
                ),

                // Simulated walking route polyline
                CustomPaint(
                  size: const Size(double.infinity, 168),
                  painter: _RoutePreviewPainter(),
                ),

                // Walking badge
                Positioned(
                  right: 12,
                  bottom: 12,
                  child: Container(
                    height: 32,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.85),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: HeyLaneColors.hairline),
                    ),
                    child: Center(
                      child: Text(
                        '8 min walk',
                        style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),

        const SizedBox(height: 16),

        // Hours & Address Table
        _buildInfoRow(
          icon: HeyLaneIconName.uiClock,
          title: 'Today',
          value: (widget.openingHours != null && widget.openingHours!.trim().isNotEmpty)
              ? widget.openingHours!
              : '7:00 am – 11:00 pm',
          valueColor: HeyLaneColors.emerald,
        ),
        _buildInfoRow(
          icon: HeyLaneIconName.uiPlace,
          title: (widget.address != null && widget.address!.trim().isNotEmpty)
              ? widget.address!
              : 'Near KIIT Road, Patia, Bhubaneswar',
          trailingWidget: GestureDetector(
            onTap: () {
              final copyText = (widget.address != null && widget.address!.trim().isNotEmpty)
                  ? widget.address!
                  : 'Near KIIT Road, Patia, Bhubaneswar';
              Clipboard.setData(ClipboardData(text: copyText));
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Address copied to clipboard')),
              );
            },
            child: Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const HeyLaneIcon(HeyLaneIconName.uiDocument, size: 16, color: HeyLaneColors.ink3),
            ),
          ),
        ),
        _buildInfoRow(
          icon: HeyLaneIconName.tabChat,
          title: 'Replies in HeyLane Chat',
          value: 'Message',
          valueColor: HeyLaneColors.emerald,
          onTap: () {
            Navigator.of(context).pushNamed('/chat/thread');
          },
        ),
      ],
    );
  }

  Widget _buildInfoRow({
    required HeyLaneIconName icon,
    required String title,
    String? value,
    Color? valueColor,
    Widget? trailingWidget,
    VoidCallback? onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 52),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: HeyLaneColors.hairline)),
        ),
        child: Row(
          children: [
            HeyLaneIcon(icon, size: 20, color: HeyLaneColors.ink3),
            const SizedBox(width: 12),
            Expanded(
              child: Text(title, style: HeyLaneType.body(color: HeyLaneColors.ink)),
            ),
            if (value != null)
              Text(
                value,
                style: HeyLaneType.label(color: valueColor ?? HeyLaneColors.ink),
              ),
            if (trailingWidget != null) trailingWidget,
          ],
        ),
      ),
    );
  }

  // FLOATING ACTION DOCK
  Widget _buildActionDock(BuildContext context) {
    return Container(
      height: 64,
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.66),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: HeyLaneColors.hairline),
        boxShadow: [
          BoxShadow(
            color: HeyLaneColors.night.withValues(alpha: 0.20),
            blurRadius: 34,
            offset: const Offset(0, 14),
          ),
        ],
      ),
      child: Row(
        children: [
          // "Message <place>" emerald primary button
          Expanded(
            child: GestureDetector(
              onTap: () {
                Navigator.of(context).pushNamed('/chat/thread');
              },
              child: Container(
                height: 52,
                decoration: BoxDecoration(
                  color: HeyLaneColors.emerald,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const HeyLaneIcon(HeyLaneIconName.tabChat, size: 20, color: HeyLaneColors.white),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        'Message ${widget.placeName}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: HeyLaneType.label(color: HeyLaneColors.white).copyWith(fontSize: 15.5),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          const SizedBox(width: 6),

          // Directions: 52px night circle button with directions icon
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () {
              AppShellController.selectTab(HeyLaneTab.laneMaps);
            },
            child: Container(
              width: 52,
              height: 52,
              decoration: const BoxDecoration(
                color: HeyLaneColors.night,
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: HeyLaneIcon(HeyLaneIconName.uiDirections, size: 22, color: HeyLaneColors.gold),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// Custom Painter for dashed separator line
class _DashedLinePainter extends CustomPainter {
  final Color color;

  _DashedLinePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    const dashHeight = 5.0;
    const dashSpace = 4.0;
    double startY = 14.0;
    final endY = size.height - 14.0;

    while (startY < endY) {
      canvas.drawLine(Offset(0, startY), Offset(0, startY + dashHeight), paint);
      startY += dashHeight + dashSpace;
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// Custom Painter for miniature route line preview
class _RoutePreviewPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final whitePaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 7
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final emeraldPaint = Paint()
      ..color = HeyLaneColors.emerald
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final path = Path()
      ..moveTo(size.width * 0.30, size.height * 0.78)
      ..lineTo(size.width * 0.30, size.height * 0.58)
      ..lineTo(size.width * 0.58, size.height * 0.55)
      ..lineTo(size.width * 0.58, size.height * 0.38);

    canvas.drawPath(path, whitePaint);
    canvas.drawPath(path, emeraldPaint);

    // Origin puck
    final puckPaint = Paint()..color = HeyLaneColors.night;
    final puckBorder = Paint()
      ..color = HeyLaneColors.gold
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;

    final puckCenter = Offset(size.width * 0.30, size.height * 0.78);
    canvas.drawCircle(puckCenter, 8, puckPaint);
    canvas.drawCircle(puckCenter, 8, puckBorder);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
