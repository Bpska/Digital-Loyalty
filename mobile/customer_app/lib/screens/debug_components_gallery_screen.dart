import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_segmented_control.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/heylane_input.dart';
import 'package:scanloyal_customer/widgets/heylane_list.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_sheet.dart';
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';

/// Phase 2 Component Gallery & Testing Screen.
class DebugComponentsGalleryScreen extends StatefulWidget {
  const DebugComponentsGalleryScreen({super.key});

  @override
  State<DebugComponentsGalleryScreen> createState() =>
      _DebugComponentsGalleryScreenState();
}

class _DebugComponentsGalleryScreenState
    extends State<DebugComponentsGalleryScreen> {
  String _selectedSegment = 'All';
  bool _filter1Active = true;
  bool _filter2Active = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        title: Text('HeyLane Component Gallery', style: HeyLaneType.title3()),
        actions: [
          IconButton(
            icon: const HeyLaneIcon(HeyLaneIconName.uiClose, size: 20),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: HeyLaneSpacing.screenMargin,
          vertical: HeyLaneSpacing.s4,
        ),
        children: [
          // 1. BUTTONS
          _buildHeader('1. BUTTONS (VERB-FIRST & 0.97 SCALE)'),
          HeyLaneButton.primary(
            label: 'Send verification code',
            onPressed: () {},
          ),
          const SizedBox(height: HeyLaneSpacing.s2),
          HeyLaneButton.emerald(
            label: 'Start exploring lane',
            onPressed: () {},
          ),
          const SizedBox(height: HeyLaneSpacing.s2),
          HeyLaneButton.secondary(
            label: 'Choose my area instead',
            onPressed: () {},
          ),
          const SizedBox(height: HeyLaneSpacing.s2),
          Container(
            padding: const EdgeInsets.all(HeyLaneSpacing.s3),
            decoration: BoxDecoration(
              color: HeyLaneColors.night,
              borderRadius: HeyLaneRadius.borderM,
            ),
            child: Column(
              children: [
                HeyLaneButton.primaryDark(
                  label: 'Join early list',
                  onPressed: () {},
                ),
                const SizedBox(height: HeyLaneSpacing.s2),
                HeyLaneButton.onDarkSecondary(
                  label: 'Get directions',
                  onPressed: () {},
                ),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.s2),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              HeyLaneButton.text(
                label: 'Skip step',
                onPressed: () {},
              ),
              HeyLaneButton.destructive(
                label: 'Log out of account',
                onPressed: () {},
              ),
              HeyLaneIconButton(
                icon: HeyLaneIconName.uiShare,
                onPressed: () {},
              ),
              HeyLaneIconButton(
                icon: HeyLaneIconName.uiBookmark,
                isGlass: true,
                onPressed: () {},
              ),
            ],
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 2. CHIPS & SEGMENTED CONTROL
          _buildHeader('2. CHIPS & SEGMENTED CONTROL'),
          Row(
            children: [
              HeyLaneFilterChip(
                label: 'Kirana',
                icon: HeyLaneIconName.catGrocery,
                isSelected: _filter1Active,
                onTap: () => setState(() => _filter1Active = !_filter1Active),
              ),
              const SizedBox(width: HeyLaneSpacing.s2),
              HeyLaneFilterChip(
                label: 'Cafes & Dining',
                icon: HeyLaneIconName.catCafe,
                isSelected: _filter2Active,
                onTap: () => setState(() => _filter2Active = !_filter2Active),
              ),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s2),
          const Row(
            children: [
              HeyLaneStatusChip.booking(label: 'Table #4'),
              SizedBox(width: HeyLaneSpacing.s2),
              HeyLaneStatusChip.preorder(label: 'Preorder #91'),
              SizedBox(width: HeyLaneSpacing.s2),
              HeyLaneStatusChip.member(label: 'Gold Member'),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          HeyLaneSegmentedControl<String>(
            items: const ['All', 'Passes', 'Vibes', 'History'],
            selectedValue: _selectedSegment,
            labelBuilder: (s) => s,
            onValueChanged: (val) => setState(() => _selectedSegment = val),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 3. CARDS
          _buildHeader('3. CARDS & PANELS'),
          HeyLaneContentCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('ContentCard Spec', style: HeyLaneType.title3()),
                const SizedBox(height: 4),
                Text('White surface, radius 22, hairline border, padding 18.', style: HeyLaneType.body()),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          HeyLaneBrandPanel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('BrandPanel Spec', style: HeyLaneType.title3(color: HeyLaneColors.textOnDark)),
                const SizedBox(height: 4),
                Text('Night #0B3328, radius 24, onDark text colors.', style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark)),
              ],
            ),
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLaneQuoteCard(
            quote: 'Best filter coffee and fresh paneer in Saheed Nagar.',
            author: 'Priya M.',
            placeName: 'Blueberry Cafe',
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLanePhotoCard(
            name: 'Saheed Mandi Store',
            category: 'GROCERY',
            meta: '350m · Open until 10 PM',
            pointsStatus: '180 / 300 pts to next pass',
            pointsProgress: 0.6,
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLaneOfferTicket(
            title: 'FLAT ₹50 OFF',
            subtitle: 'On your morning grocery cart above ₹399',
            code: 'LANE50',
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLaneQuickFactsStrip(
            col1Title: '4.8 ★',
            col1Subtitle: '240 ratings',
            col2Title: '₹120',
            col2Subtitle: 'avg order',
            col3Title: '15m',
            col3Subtitle: 'prep time',
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 4. INPUTS
          _buildHeader('4. INPUTS (VISIBLE LABELS & 16PT+)'),
          const HeyLaneTextInput(
            label: 'Customer Full Name',
            hint: 'e.g. Rahul Patnaik',
            prefixIcon: HeyLaneIconName.uiBookmark,
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLanePhoneInput(),
          const SizedBox(height: HeyLaneSpacing.s3),
          Text('6-Digit Verification Code', style: HeyLaneType.label(color: HeyLaneColors.ink2)),
          const SizedBox(height: 6),
          const HeyLaneCodeInput(length: 6),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 5. LISTS & SETTINGS GROUP
          _buildHeader('5. LISTS & SETTINGS GROUP'),
          HeyLaneSettingsGroup(
            header: 'COMMUNITY & ACCOUNT',
            children: [
              HeyLaneListRow(
                title: 'Loyalty Pass Summary',
                subtitle: '4 active neighborhood passes',
                leading: Container(
                  width: 36,
                  height: 36,
                  decoration: const BoxDecoration(color: HeyLaneColors.emeraldTint, shape: BoxShape.circle),
                  child: const Center(child: HeyLaneIcon(HeyLaneIconName.tabPasses, size: 20, color: HeyLaneColors.emerald)),
                ),
                onTap: () {},
              ),
              HeyLaneListRow(
                title: 'Help & Merchant Support',
                subtitle: 'Saheed Nagar local desk',
                leading: Container(
                  width: 36,
                  height: 36,
                  decoration: const BoxDecoration(color: HeyLaneColors.paper, shape: BoxShape.circle),
                  child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiHelp, size: 20, color: HeyLaneColors.ink3)),
                ),
                onTap: () {},
              ),
            ],
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 6. AVATARS & RINGS
          _buildHeader('6. AVATARS & PROGRESS RINGS'),
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              HeyLaneAvatar(name: 'Rahul Patnaik', size: 48),
              HeyLaneAvatar(
                name: 'Saheed Cafe',
                size: 48,
                ring: HeyLaneAvatarRing.pointsProgress,
                progress: 0.75,
              ),
              HeyLaneAvatar(
                name: 'Biju Mandi',
                size: 48,
                ring: HeyLaneAvatarRing.pointsProgress,
                isPassActive: true,
              ),
              HeyLaneAvatar(
                name: 'Lane Vibe',
                size: 48,
                ring: HeyLaneAvatarRing.newVibe,
              ),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const Center(
            child: HeyLaneStackedAvatars(
              names: ['Aman Rao', 'Bijay Nayak', 'Chitra Sahu', 'Deepak'],
              size: 32,
            ),
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 7. PROGRESS & BADGES
          _buildHeader('7. PROGRESS & BADGES'),
          const HeyLaneProgressBar(value: 0.65),
          const SizedBox(height: HeyLaneSpacing.s3),
          const Row(
            children: [
              HeyLaneCountBadge(count: 3),
              SizedBox(width: HeyLaneSpacing.s2),
              HeyLaneSoonBadge(),
              SizedBox(width: HeyLaneSpacing.s2),
              HeyLaneSampleBadge(),
            ],
          ),

          const SizedBox(height: HeyLaneSpacing.sectionGap),
          // 8. STATES & SHEETS
          _buildHeader('8. SKELETONS, EMPTY & ERROR STATES'),
          HeyLaneButton.secondary(
            label: 'Preview Modal Sheet',
            onPressed: () {
              HeyLaneSheet.show(
                context: context,
                builder: (ctx) => Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('HeyLane Sheet Detent', style: HeyLaneType.title2()),
                    const SizedBox(height: 8),
                    Text('Radius 28 top, 36×5 pill handle, 20 padding.', style: HeyLaneType.body()),
                    const SizedBox(height: 20),
                    HeyLaneButton.primary(
                      label: 'Confirm and close',
                      onPressed: () => Navigator.of(ctx).pop(),
                    ),
                  ],
                ),
              );
            },
          ),
          const SizedBox(height: HeyLaneSpacing.s3),
          const HeyLaneOfflineBanner(),
          const SizedBox(height: HeyLaneSpacing.s3),
          const Row(
            children: [
              HeyLaneSkeletonLoader(width: 80, height: 80),
              SizedBox(width: HeyLaneSpacing.s3),
              Expanded(
                child: Column(
                  children: [
                    HeyLaneSkeletonLoader(width: double.infinity, height: 20),
                    SizedBox(height: 8),
                    HeyLaneSkeletonLoader(width: double.infinity, height: 16),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: HeyLaneSpacing.s4),
          const HeyLaneEmptyState(
            icon: HeyLaneIconName.tabPasses,
            heading: 'No Active Passes Yet',
            body: 'Shop at nearby neighborhood stores in your lane to unlock automatic passes.',
            buttonLabel: 'Find nearby stores',
          ),
          const SizedBox(height: HeyLaneSpacing.s4),
          HeyLaneErrorState(
            message: 'Unable to connect to the lane service network.',
            onRetry: () {},
          ),

          const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
        ],
      ),
    );
  }

  Widget _buildHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: HeyLaneSpacing.s2),
      child: Text(
        title,
        style: HeyLaneType.overline(color: HeyLaneColors.ink3),
      ),
    );
  }
}
