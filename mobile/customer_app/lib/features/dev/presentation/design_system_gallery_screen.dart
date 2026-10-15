import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/custom_theme_extension.dart';
import 'package:scanloyal_customer/core/widgets/app_bottom_nav.dart';
import 'package:scanloyal_customer/core/widgets/app_bottom_sheet.dart';
import 'package:scanloyal_customer/core/widgets/business_card.dart';
import 'package:scanloyal_customer/core/widgets/empty_state.dart';
import 'package:scanloyal_customer/core/widgets/error_state.dart';
import 'package:scanloyal_customer/core/widgets/filter_chips_bar.dart';
import 'package:scanloyal_customer/core/widgets/hotel_card.dart';
import 'package:scanloyal_customer/core/widgets/money_text.dart';
import 'package:scanloyal_customer/core/widgets/offer_badge.dart';
import 'package:scanloyal_customer/core/widgets/offer_card.dart';
import 'package:scanloyal_customer/core/widgets/otp_input.dart';
import 'package:scanloyal_customer/core/widgets/points_badge.dart';
import 'package:scanloyal_customer/core/widgets/price_breakdown.dart';
import 'package:scanloyal_customer/core/widgets/qr_panel.dart';
import 'package:scanloyal_customer/core/widgets/rate_option_tile.dart';
import 'package:scanloyal_customer/core/widgets/reward_card.dart';
import 'package:scanloyal_customer/core/widgets/search_field.dart';
import 'package:scanloyal_customer/core/widgets/section_header.dart';
import 'package:scanloyal_customer/core/widgets/skeleton_loader.dart';
import 'package:scanloyal_customer/core/widgets/stamp_grid.dart';
import 'package:scanloyal_customer/core/widgets/timeline_tile.dart';

class DesignSystemGalleryScreen extends StatefulWidget {
  const DesignSystemGalleryScreen({super.key});

  @override
  State<DesignSystemGalleryScreen> createState() =>
      _DesignSystemGalleryScreenState();
}

class _DesignSystemGalleryScreenState extends State<DesignSystemGalleryScreen> {
  int _selectedFilterIndex = 0;
  int _selectedNavIndex = 0;
  int _selectedRateOption = 0;
  final List<String> _filters = ['All Deals', 'Cafés', 'Dining', 'Hotels', 'Fashion'];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final customColors = context.customColors;

    return Scaffold(
      appBar: AppBar(
        title: const Text('BharatPerks Component Gallery'),
      ),
      bottomNavigationBar: AppBottomNav(
        currentIndex: _selectedNavIndex,
        onTap: (index) {
          setState(() {
            _selectedNavIndex = index;
          });
        },
        activeVouchersCount: 3,
      ),
      body: ListView(
        padding: AppSpacing.page,
        children: [
          _buildSectionHeader('1. Colors & Tokens'),
          const SizedBox(height: AppSpacing.sm),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: [
              _buildColorTile('Primary (Teal)', AppColors.primary, Colors.white),
              _buildColorTile('Primary Container', AppColors.primaryContainer, AppColors.onPrimaryContainer),
              _buildColorTile('Loyalty (Saffron)', customColors.loyalty, Colors.white),
              _buildColorTile('Loyalty Container', customColors.loyaltyContainer, customColors.onLoyaltyContainer),
              _buildColorTile('Offer (Coral)', customColors.offer, Colors.white),
              _buildColorTile('Offer Container', customColors.offerContainer, customColors.onOfferContainer),
              _buildColorTile('Success', customColors.success, Colors.white),
              _buildColorTile('Warning', customColors.warning, Colors.white),
              _buildColorTile('Error', AppColors.error, Colors.white),
              _buildColorTile('Background', AppColors.background, AppColors.textPrimary, hasBorder: true),
              _buildColorTile('Surface', AppColors.surface, AppColors.textPrimary, hasBorder: true),
            ],
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('2. Typography & Tabular Currency'),
          const SizedBox(height: AppSpacing.sm),
          Card(
            child: Padding(
              padding: AppSpacing.card,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Display Large', style: theme.textTheme.displayLarge),
                  Text('Headline Medium', style: theme.textTheme.headlineMedium),
                  Text('Title Large', style: theme.textTheme.titleLarge),
                  Text('Body Medium (Standard reading)', style: theme.textTheme.bodyMedium),
                  const Divider(height: 24),
                  const MoneyText(amount: 14850.50, fontSize: 24, color: AppColors.primary),
                  const SizedBox(height: 4),
                  const MoneyText(amount: 350, fontSize: 16, suffix: 'PTS', color: AppColors.loyalty),
                ],
              ),
            ),
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('3. Section Header & Search Field'),
          const SizedBox(height: AppSpacing.sm),
          SectionHeader(
            title: 'Featured Nearby Stores',
            subtitle: 'Earn 2x stamps today',
            actionLabel: 'View All',
            onAction: () {},
            padding: EdgeInsets.zero,
          ),
          const SizedBox(height: AppSpacing.sm),
          const SearchField(
            hintText: 'Scan or search cafés, stays & deals...',
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('4. Filter Chips Bar & Badges'),
          const SizedBox(height: AppSpacing.sm),
          FilterChipsBar(
            options: _filters,
            selectedIndex: _selectedFilterIndex,
            onSelected: (idx) => setState(() => _selectedFilterIndex = idx),
            padding: EdgeInsets.zero,
          ),
          const SizedBox(height: AppSpacing.sm),
          const Wrap(
            spacing: 8,
            children: [
              OfferBadge(text: 'FLAT 50% OFF'),
              OfferBadge(text: 'BOGO FREE', backgroundColor: AppColors.primary),
              PointsBadge(points: 750),
            ],
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('5. OTP Input (6 digits)'),
          const SizedBox(height: AppSpacing.sm),
          OtpInput(
            onCompleted: (code) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('OTP Entered: $code')),
              );
            },
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('6. Stamp Card Grid'),
          const SizedBox(height: AppSpacing.sm),
          const StampGrid(
            totalStamps: 8,
            earnedStamps: 5,
            rewardDescription: 'Free Handcrafted Cappuccino on 8th visit',
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('7. Business Card (Masala Brew Café)'),
          const SizedBox(height: AppSpacing.sm),
          BusinessCard(
            name: 'Masala Brew Café',
            category: 'Artisanal Coffee & Bakes',
            distance: '0.4 km away',
            rating: 4.8,
            activeOffer: 'FLAT 20% OFF',
            stampsSummary: '5 / 8 Stamps Collected',
            onTap: () {},
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('8. Offer Card & Reward Card'),
          const SizedBox(height: AppSpacing.sm),
          const OfferCard(
            merchantName: 'The Belgian Waffle Co.',
            title: 'Buy 1 Waffle Get 1 Free on all Classic Waffles',
            badgeText: 'BOGO FREE',
            validUntil: 'Valid till 31 Oct',
          ),
          const SizedBox(height: AppSpacing.md),
          const RewardCard(
            merchantName: 'Blue Tokai Coffee',
            title: 'Free Artisan Croissant Box',
            pointsRequired: 500,
            userPoints: 420,
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('9. Hotel Stays Card & Rate Options'),
          const SizedBox(height: AppSpacing.sm),
          HotelCard(
            name: 'Hotel Kalinga Residency',
            location: 'MG Road, Bengaluru',
            rating: 4.6,
            reviewsCount: 320,
            pricePerNight: 3499,
            originalPrice: 4999,
            offerTag: '30% OFF',
            amenities: const ['Free WiFi', 'Swimming Pool', 'Breakfast Included'],
            onTap: () {},
          ),
          const SizedBox(height: AppSpacing.sm),
          RateOptionTile(
            planName: 'Continental Plan (CP)',
            description: 'Includes Deluxe King Room + Complimentary Breakfast Buffet',
            price: 3499,
            isSelected: _selectedRateOption == 0,
            onSelect: () => setState(() => _selectedRateOption = 0),
          ),
          const SizedBox(height: AppSpacing.xs),
          RateOptionTile(
            planName: 'European Plan (EP)',
            description: 'Room Only (Breakfast not included)',
            price: 2899,
            isSelected: _selectedRateOption == 1,
            onSelect: () => setState(() => _selectedRateOption = 1),
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('10. Price Breakdown'),
          const SizedBox(height: AppSpacing.sm),
          const PriceBreakdown(
            baseAmount: 3499,
            taxesAmount: 420,
            discountAmount: 500,
            loyaltyPointsDeduction: 250,
            grandTotal: 3169,
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('11. QR Code Panel'),
          const SizedBox(height: AppSpacing.sm),
          const QrPanel(
            data: 'BHARATPERKS:CLAIM:VOUCHER-94821',
            codeString: 'VCH-94821',
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('12. Order Tracking Timeline'),
          const SizedBox(height: AppSpacing.sm),
          const Column(
            children: [
              AppTimelineTile(
                title: 'Order Placed',
                subtitle: 'Order #9482 received by kitchen',
                timestamp: '7:30 PM',
                isFirst: true,
                isLast: false,
                isCompleted: true,
                isActive: false,
              ),
              AppTimelineTile(
                title: 'Preparing in Kitchen',
                subtitle: 'Chef is preparing your order',
                timestamp: '7:35 PM',
                isFirst: false,
                isLast: false,
                isCompleted: false,
                isActive: true,
              ),
              AppTimelineTile(
                title: 'Served at Table 4',
                subtitle: 'Food will be delivered to your table',
                isFirst: false,
                isLast: true,
                isCompleted: false,
                isActive: false,
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('13. Bottom Sheet Trigger'),
          const SizedBox(height: AppSpacing.sm),
          FilledButton(
            onPressed: () {
              AppBottomSheet.show(
                context: context,
                title: 'Cancel Booking',
                subtitle: 'Booking #KAL-49281 at Hotel Kalinga',
                child: Column(
                  children: [
                    const Text(
                      'Are you sure you want to cancel? Full refund of ₹3,169 will be credited to your original payment method.',
                      style: TextStyle(fontSize: 14, color: AppColors.textMuted),
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    FilledButton(
                      onPressed: () => Navigator.pop(context),
                      style: FilledButton.styleFrom(backgroundColor: AppColors.error),
                      child: const Text('Confirm Cancellation'),
                    ),
                  ],
                ),
              );
            },
            child: const Text('Open Sample AppBottomSheet'),
          ),

          const SizedBox(height: AppSpacing.xl),
          _buildSectionHeader('14. States & Skeletons'),
          const SizedBox(height: AppSpacing.sm),
          const SkeletonCard(),
          const SizedBox(height: AppSpacing.md),
          const EmptyState(
            title: 'No Active Vouchers',
            description: 'Visit your favorite neighborhood café to earn stamps and unlock exciting rewards.',
            actionLabel: 'Explore Stores',
          ),
          const SizedBox(height: AppSpacing.md),
          ErrorState(
            onRetry: () {},
            onOfflineMode: () {},
          ),

          const SizedBox(height: AppSpacing.xxl),
        ],
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Text(
      title,
      style: const TextStyle(
        fontSize: 16,
        fontWeight: FontWeight.w700,
        color: AppColors.primary,
        letterSpacing: -0.2,
      ),
    );
  }

  Widget _buildColorTile(String name, Color color, Color textColor, {bool hasBorder = false}) {
    final hex = '#${color.toARGB32().toRadixString(16).padLeft(8, '0').substring(2).toUpperCase()}';
    return Container(
      width: 155,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: color,
        borderRadius: AppRadius.mdBorder,
        border: hasBorder ? Border.all(color: AppColors.divider) : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            name,
            style: TextStyle(
              color: textColor,
              fontWeight: FontWeight.w600,
              fontSize: 12,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            hex,
            style: TextStyle(
              color: textColor.withValues(alpha: 0.8),
              fontSize: 10,
              fontFamily: 'monospace',
            ),
          ),
        ],
      ),
    );
  }
}
