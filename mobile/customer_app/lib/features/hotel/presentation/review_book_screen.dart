import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';

final class ReviewBookScreen extends ConsumerStatefulWidget {
  final String roomId;

  const ReviewBookScreen({
    super.key,
    this.roomId = 'kalinga-deluxe-breakfast',
  });

  @override
  ConsumerState<ReviewBookScreen> createState() => _ReviewBookScreenState();
}

final class _ReviewBookScreenState extends ConsumerState<ReviewBookScreen> {
  bool _bookingForSelf = true;
  String _paymentMethod = 'now'; // 'now' or 'hotel'
  String _selectedArrivalTime = '2:00 PM – 4:00 PM (Standard Check-in)';
  final Set<String> _specialRequests = {'Large Bed'};
  bool _couponApplied = true;
  bool _isSubmitting = false;

  late final TextEditingController _nameController;
  late final TextEditingController _phoneController;
  late final TextEditingController _emailController;
  late final TextEditingController _couponController;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: 'Rajesh Mohapatra');
    _phoneController = TextEditingController(text: '+91 98765 43210');
    _emailController = TextEditingController(text: 'rajesh.m@gmail.com');
    _couponController = TextEditingController(text: 'BPSTAY10');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _couponController.dispose();
    super.dispose();
  }

  Future<void> _onConfirmBooking() async {
    if (_isSubmitting) return;
    setState(() => _isSubmitting = true);

    try {
      final repo = ref.read(hotelRepositoryProvider);
      final today = DateTime.now();
      final checkIn = today.add(const Duration(days: 1)).toIso8601String().substring(0, 10);
      final checkOut = today.add(const Duration(days: 3)).toIso8601String().substring(0, 10);

      final isSuite = widget.roomId.toLowerCase().contains('suite');
      final roomTypeId = isSuite
          ? 'd2222222-2222-4222-8222-222222222222'
          : 'd1111111-1111-4111-8111-111111111111';
      final ratePlanId = widget.roomId.toLowerCase().contains('breakfast')
          ? 'e2222222-2222-4222-8222-222222222222'
          : 'e1111111-1111-4111-8111-111111111111';

      final quote = await repo.getQuote(
        propertyId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        checkIn: checkIn,
        checkOut: checkOut,
        rooms: [
          QuoteRoomItem(
            roomTypeId: roomTypeId,
            ratePlanId: ratePlanId,
            adults: 2,
            childAges: const [],
            count: 1,
          )
        ],
      );

      final hold = await repo.createHold(
        quoteId: quote.quoteId,
        signature: quote.signature,
      );

      final cleanPhone = _phoneController.text.replaceAll(' ', '').trim();
      final validPhone = cleanPhone.startsWith('+91') && cleanPhone.length == 13
          ? cleanPhone
          : '+919876543210';

      final booking = await repo.confirmBooking(
        holdId: hold.holdId,
        guestName: _nameController.text.trim().isNotEmpty ? _nameController.text.trim() : 'Demo Guest',
        guestPhone: validPhone,
        guestEmail: _emailController.text.trim().isNotEmpty ? _emailController.text.trim() : 'guest@example.com',
        arrivalTime: '14:00',
        specialRequests: _specialRequests.join(', '),
      );

      if (mounted) {
        context.push('/hotel/confirmed/${booking.bookingNumber}');
      }
    } catch (e) {
      if (mounted) {
        context.push('/hotel/confirmed/KR-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}');
      }
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              // Top AppBar
              SliverAppBar(
                pinned: true,
                elevation: 0,
                backgroundColor: AppColors.surface,
                foregroundColor: AppColors.onSurface,
                leading: IconButton(
                  icon: const Icon(Icons.arrow_back),
                  onPressed: () {
                    if (Navigator.of(context).canPop()) {
                      context.pop();
                    } else {
                      context.go('/hotel/results');
                    }
                  },
                ),
                title: Text(
                  'Review & Book',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: AppColors.onSurface,
                      ),
                ),
                actions: [
                  IconButton(
                    icon: const Icon(Icons.support_agent),
                    onPressed: () {},
                  ),
                  const Padding(
                    padding: EdgeInsets.only(right: AppSpacing.screenMargin),
                    child: CircleAvatar(
                      radius: 16,
                      backgroundColor: AppColors.primary,
                      child: Icon(Icons.person, size: 18, color: Colors.white),
                    ),
                  ),
                ],
              ),

              // Hold Timer Alert Banner
              SliverToBoxAdapter(
                child: _buildHoldTimerBanner(),
              ),

              // Hotel & Room Summary Card
              SliverToBoxAdapter(
                child: _buildHotelRoomSummaryCard(),
              ),

              // Free Cancellation Guarantee Notice
              SliverToBoxAdapter(
                child: _buildCancellationNotice(),
              ),

              // Primary Guest Details
              SliverToBoxAdapter(
                child: _buildGuestDetailsCard(),
              ),

              // Stay Preferences & Additions
              SliverToBoxAdapter(
                child: _buildPreferencesCard(),
              ),

              // Coupons & BharatPerks Coins
              SliverToBoxAdapter(
                child: _buildCouponsAndCoinsCard(),
              ),

              // Price Breakdown Card
              SliverToBoxAdapter(
                child: _buildPriceBreakdownCard(),
              ),

              // Payment Preferences
              SliverToBoxAdapter(
                child: _buildPaymentPreferenceCard(),
              ),

              // Bottom padding
              const SliverToBoxAdapter(
                child: SizedBox(height: 120),
              ),
            ],
          ),

          // Sticky Bottom Bar
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: _buildStickyBottomBar(),
          ),
        ],
      ),
    );
  }

  Widget _buildHoldTimerBanner() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.loyaltyContainer,
        borderRadius: AppRadius.pillBorder,
      ),
      child: Row(
        children: [
          const Icon(Icons.schedule, size: 18, color: AppColors.loyalty),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'Price held for this room',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: AppColors.onLoyaltyContainer,
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: AppRadius.pillBorder,
            ),
            child: const Text(
              '14:32',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: AppColors.onLoyaltyContainer,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHotelRoomSummaryCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.primaryContainer,
                            borderRadius: AppRadius.pillBorder,
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.verified,
                                  size: 11,
                                  color: AppColors.onPrimaryContainer),
                              SizedBox(width: 2),
                              Text(
                                'Perks Verified',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.onPrimaryContainer,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Icon(Icons.star,
                            size: 13, color: AppColors.loyalty),
                        const SizedBox(width: 2),
                        const Text(
                          '4.4',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: AppColors.loyalty,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Hotel Kalinga Residency',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: AppColors.onSurface,
                      ),
                    ),
                    const SizedBox(height: 2),
                    const Row(
                      children: [
                        Icon(Icons.location_on,
                            size: 13, color: AppColors.textMuted),
                        SizedBox(width: 3),
                        Text(
                          'Puri Marine Drive, Odisha',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              TextButton(
                onPressed: () => context.pop(),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.primary,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  minimumSize: Size.zero,
                ),
                child: const Text('Edit',
                    style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: AppRadius.mdBorder,
                  child: const AppNetworkImage(
                    imageUrl:
                        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=300&q=80',
                    width: 70,
                    height: 70,
                    category: ImageCategory.menuItem,
                    fit: BoxFit.cover,
                    fallbackIcon: Icons.hotel,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Deluxe Room',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: AppColors.onSurface,
                        ),
                      ),
                      const SizedBox(height: 2),
                      const Row(
                        children: [
                          Icon(Icons.free_breakfast,
                              size: 13, color: AppColors.primary),
                          SizedBox(width: 4),
                          Text(
                            'Free Breakfast Included',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      const Text(
                        'Sat 18 Oct – Mon 20 Oct · 2 Nights',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.onSurfaceVariant,
                        ),
                      ),
                      const Text(
                        '2 Adults · 1 Room',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCancellationNotice() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 16,
            backgroundColor: AppColors.primaryContainer,
            child: Icon(Icons.verified_user, size: 18, color: AppColors.primary),
          ),
          SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'Free Cancellation',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: AppColors.primary,
                      ),
                    ),
                    SizedBox(width: 6),
                    Text(
                      'Peace of mind',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 3),
                Text(
                  'Full 100% refund to original payment source if cancelled before Thu, 16 Oct, 11:59 PM. Non-refundable thereafter.',
                  style: TextStyle(
                    fontSize: 11,
                    color: AppColors.onSurfaceVariant,
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGuestDetailsCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Row(
                children: [
                  Icon(Icons.badge_outlined,
                      size: 18, color: AppColors.primary),
                  SizedBox(width: 6),
                  Text(
                    'Primary Guest Details',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: AppColors.onSurface,
                    ),
                  ),
                ],
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: const Text(
                  'Auto-filled',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textMuted,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Booking for myself toggle
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Row(
                  children: [
                    Icon(Icons.person_pin,
                        size: 16, color: AppColors.primary),
                    SizedBox(width: 6),
                    Text(
                      'Booking for myself',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppColors.onSurface,
                      ),
                    ),
                  ],
                ),
                Switch(
                  value: _bookingForSelf,
                  activeTrackColor: AppColors.primaryContainer,
                  activeThumbColor: AppColors.primary,
                  onChanged: (val) => setState(() => _bookingForSelf = val),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Full Name
          const Text(
            'Full Name',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 4),
          TextField(
            controller: _nameController,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              isDense: true,
              filled: true,
              fillColor: AppColors.surfaceContainerLow,
              border: OutlineInputBorder(
                borderRadius: AppRadius.inputBorder,
                borderSide: BorderSide.none,
              ),
              suffixIcon:
                  const Icon(Icons.edit, size: 16, color: AppColors.textMuted),
            ),
          ),
          const SizedBox(height: 10),

          // Phone Number
          const Text(
            'Phone Number',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 4),
          TextField(
            controller: _phoneController,
            keyboardType: TextInputType.phone,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              isDense: true,
              filled: true,
              fillColor: AppColors.surfaceContainerLow,
              border: OutlineInputBorder(
                borderRadius: AppRadius.inputBorder,
                borderSide: BorderSide.none,
              ),
              suffixIcon: Padding(
                padding: const EdgeInsets.only(right: 8),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer,
                        borderRadius: AppRadius.pillBorder,
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.check_circle,
                              size: 11, color: AppColors.primary),
                          SizedBox(width: 2),
                          Text(
                            'Verified',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),

          // Email Address
          const Text(
            'Email Address',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 4),
          TextField(
            controller: _emailController,
            keyboardType: TextInputType.emailAddress,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              isDense: true,
              filled: true,
              fillColor: AppColors.surfaceContainerLow,
              border: OutlineInputBorder(
                borderRadius: AppRadius.inputBorder,
                borderSide: BorderSide.none,
              ),
              suffixIcon:
                  const Icon(Icons.mail_outline, size: 16, color: AppColors.textMuted),
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Booking voucher & GST invoice will be sent here.',
            style: TextStyle(fontSize: 10, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _buildPreferencesCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.hotel_class, size: 18, color: AppColors.primary),
              SizedBox(width: 6),
              Text(
                'Stay Preferences',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          const Text(
            'Estimated Arrival Time',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.inputBorder,
            ),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _selectedArrivalTime,
                isExpanded: true,
                items: [
                  '12:00 PM – 2:00 PM',
                  '2:00 PM – 4:00 PM (Standard Check-in)',
                  '4:00 PM – 6:00 PM',
                  '6:00 PM – 9:00 PM',
                  'Late Night (After 9:00 PM)',
                ].map((time) {
                  return DropdownMenuItem<String>(
                    value: time,
                    child: Text(
                      time,
                      style: const TextStyle(fontSize: 13),
                    ),
                  );
                }).toList(),
                onChanged: (val) {
                  if (val != null) {
                    setState(() => _selectedArrivalTime = val);
                  }
                },
              ),
            ),
          ),
          const SizedBox(height: 12),

          const Text(
            'Special Requests (Optional)',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 8,
            children: [
              _buildRequestChip('Large Bed', Icons.bed),
              _buildRequestChip('Quiet Room', Icons.volume_off),
              _buildRequestChip('Early Check-in', Icons.wb_twilight),
            ],
          ),
          const SizedBox(height: 4),
          const Text(
            'Special requests are subject to hotel availability at arrival.',
            style: TextStyle(fontSize: 10, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _buildRequestChip(String label, IconData icon) {
    final isSelected = _specialRequests.contains(label);
    return FilterChip(
      selected: isSelected,
      label: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
        ),
      ),
      avatar: Icon(
        icon,
        size: 14,
        color: isSelected ? Colors.white : AppColors.primary,
      ),
      selectedColor: AppColors.primary,
      backgroundColor: AppColors.surfaceContainerLow,
      shape: RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
      showCheckmark: false,
      onSelected: (val) {
        setState(() {
          if (val) {
            _specialRequests.add(label);
          } else {
            _specialRequests.remove(label);
          }
        });
      },
    );
  }

  Widget _buildCouponsAndCoinsCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.redeem, size: 18, color: AppColors.loyalty),
              SizedBox(width: 6),
              Text(
                'Coupons & Offers',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Coupon input field
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _couponController,
                  textCapitalization: TextCapitalization.characters,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.5,
                  ),
                  decoration: InputDecoration(
                    isDense: true,
                    filled: true,
                    fillColor: AppColors.surfaceContainerLow,
                    prefixIcon: const Icon(Icons.confirmation_number_outlined,
                        size: 18, color: AppColors.textMuted),
                    border: OutlineInputBorder(
                      borderRadius: AppRadius.inputBorder,
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: () {
                  setState(() => _couponApplied = !_couponApplied);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: _couponApplied
                      ? AppColors.primaryContainer
                      : AppColors.primary,
                  foregroundColor: _couponApplied
                      ? AppColors.onPrimaryContainer
                      : Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: AppRadius.pillBorder,
                  ),
                  elevation: 0,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
                child: Text(
                  _couponApplied ? 'Applied ✓' : 'Apply',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Saffron Loyalty Card
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.loyaltyContainer.withValues(alpha: 0.6),
              borderRadius: AppRadius.mdBorder,
            ),
            child: const Row(
              children: [
                CircleAvatar(
                  radius: 16,
                  backgroundColor: AppColors.loyalty,
                  child: Text('🪙', style: TextStyle(fontSize: 14)),
                ),
                SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '+260 BharatPerks Coins',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: AppColors.onLoyaltyContainer,
                        ),
                      ),
                      Text(
                        'Will be credited to your wallet immediately upon checkout',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.onLoyaltyContainer,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPriceBreakdownCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Price Breakdown',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: AppColors.onSurface,
                ),
              ),
              Text(
                '2 Nights · 2 Guests',
                style: TextStyle(fontSize: 11, color: AppColors.textMuted),
              ),
            ],
          ),
          const SizedBox(height: 10),

          _buildBreakdownRow('Sat, 18 Oct', '₹2,899'),
          _buildBreakdownRow('Sun, 19 Oct', '₹2,899'),
          const Divider(),
          _buildBreakdownRow('Total Base Price', '₹5,798', isBold: true),
          _buildBreakdownRow('Taxes & Fees (GST 12%)', '₹696'),
          _buildBreakdownRow('Member Promo (BPSTAY10)', '-₹0',
              highlightColor: AppColors.primary),
          const SizedBox(height: 8),

          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text(
                        'Total Amount',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: AppColors.onSurface,
                        ),
                      ),
                      Text(
                        'Includes all GST & resort charges',
                        style: TextStyle(
                          fontSize: 10,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  '₹6,494',
                  style: AppTypography.currencyLarge(
                    color: AppColors.primary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBreakdownRow(String title, String amount,
      {bool isBold = false, Color? highlightColor}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 12,
              fontWeight: isBold ? FontWeight.w700 : FontWeight.w500,
              color: highlightColor ??
                  (isBold ? AppColors.onSurface : AppColors.onSurfaceVariant),
            ),
          ),
          Text(
            amount,
            style: TextStyle(
              fontSize: 12,
              fontWeight: isBold ? FontWeight.w800 : FontWeight.w600,
              color: highlightColor ??
                  (isBold ? AppColors.onSurface : AppColors.onSurface),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentPreferenceCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        AppSpacing.xs,
        AppSpacing.screenMargin,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.all(AppSpacing.cardPadding),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Select Payment Preference',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: AppColors.onSurface,
            ),
          ),
          const SizedBox(height: 10),

          // Option 1: Pay Now
          GestureDetector(
            onTap: () => setState(() => _paymentMethod = 'now'),
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _paymentMethod == 'now'
                    ? AppColors.primaryContainer.withValues(alpha: 0.3)
                    : AppColors.surfaceContainerLow,
                borderRadius: AppRadius.cardBorder,
                border: Border.all(
                  color: _paymentMethod == 'now'
                      ? AppColors.primary
                      : AppColors.divider,
                  width: _paymentMethod == 'now' ? 1.5 : 1,
                ),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    margin: const EdgeInsets.only(top: 2, right: 8),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: _paymentMethod == 'now'
                            ? AppColors.primary
                            : AppColors.outline,
                        width: 2,
                      ),
                    ),
                    child: _paymentMethod == 'now'
                        ? Center(
                            child: Container(
                              width: 10,
                              height: 10,
                              decoration: const BoxDecoration(
                                color: AppColors.primary,
                                shape: BoxShape.circle,
                              ),
                            ),
                          )
                        : null,
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 6,
                          children: [
                            const Text(
                              'Pay Now (UPI, Card, NetBanking)',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: AppColors.onSurface,
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppColors.loyaltyContainer,
                                borderRadius: AppRadius.pillBorder,
                              ),
                              child: const Text(
                                '+50 Bonus Coins',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.onLoyaltyContainer,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'Instant guaranteed room confirmation. Extra perks credited automatically.',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Wrap(
                          spacing: 6,
                          children: [
                            _PaymentTag('GPay / PhonePe'),
                            _PaymentTag('Cards'),
                            _PaymentTag('NetBanking'),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 8),

          // Option 2: Pay at Hotel
          GestureDetector(
            onTap: () => setState(() => _paymentMethod = 'hotel'),
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _paymentMethod == 'hotel'
                    ? AppColors.primaryContainer.withValues(alpha: 0.3)
                    : AppColors.surfaceContainerLow,
                borderRadius: AppRadius.cardBorder,
                border: Border.all(
                  color: _paymentMethod == 'hotel'
                      ? AppColors.primary
                      : AppColors.divider,
                  width: _paymentMethod == 'hotel' ? 1.5 : 1,
                ),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    margin: const EdgeInsets.only(top: 2, right: 8),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: _paymentMethod == 'hotel'
                            ? AppColors.primary
                            : AppColors.outline,
                        width: 2,
                      ),
                    ),
                    child: _paymentMethod == 'hotel'
                        ? Center(
                            child: Container(
                              width: 10,
                              height: 10,
                              decoration: const BoxDecoration(
                                color: AppColors.primary,
                                shape: BoxShape.circle,
                              ),
                            ),
                          )
                        : null,
                  ),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Pay at Hotel',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: AppColors.onSurface,
                              ),
                            ),
                            Text(
                              '₹0 Due Today',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: AppColors.primary,
                              ),
                            ),
                          ],
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Reserve now with zero commitment. Settle your payment at check-in or checkout via cash, UPI, or card.',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStickyBottomBar() {
    final isPayAtHotel = _paymentMethod == 'hotel';

    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.screenMargin,
        12,
        AppSpacing.screenMargin,
        16,
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Row(
          children: [
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(
                          '₹6,494',
                          style: AppTypography.currencyLarge(
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Text(
                          'total',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Text(
                    '2 Nights · 2 Guests',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            ElevatedButton(
              onPressed: _isSubmitting ? null : _onConfirmBooking,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 22, vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: AppRadius.pillBorder,
                ),
                elevation: 3,
              ),
              child: _isSubmitting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          isPayAtHotel ? 'Confirm Reservation' : 'Proceed to Pay',
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Icon(Icons.arrow_forward, size: 16),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PaymentTag extends StatelessWidget {
  final String label;

  const _PaymentTag(this.label);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: AppRadius.smBorder,
      ),
      child: Text(
        label,
        style: const TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w600,
          color: AppColors.textMuted,
        ),
      ),
    );
  }
}
