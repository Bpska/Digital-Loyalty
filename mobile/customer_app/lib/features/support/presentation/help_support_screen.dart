import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/support/domain/support_models.dart';
import 'package:scanloyal_customer/features/support/presentation/support_controller.dart';

/// Screen 16 — Help & Support
/// Customer care hub featuring help desk greeting, live quick resolution
/// widget for recent visits/orders, category browsing, searchable FAQ accordions
/// with feedback micro-interactions, 24/7 hotline, WhatsApp, and contact form CTA.
final class HelpSupportScreen extends ConsumerStatefulWidget {
  const HelpSupportScreen({super.key});

  @override
  ConsumerState<HelpSupportScreen> createState() => _HelpSupportScreenState();
}

final class _HelpSupportScreenState extends ConsumerState<HelpSupportScreen> {
  final TextEditingController _searchController = TextEditingController();
  final Map<int, bool> _faqExpanded = {};
  final Map<int, String?> _faqFeedback = {};
  String _searchQuery = '';

  final List<({String question, String answer, String category})> _faqs = const [
    (
      question: 'How do I redeem my HeyLane points at checkout?',
      answer:
          'You can apply HeyLane Points directly on the checkout/payment screen by enabling the "Use Points" toggle. Points can be exchanged for member passes or bill discounts across verified dining and hotel merchants.',
      category: 'Points & Passes',
    ),
    (
      question: "My recent restaurant order points haven't reflected yet.",
      answer:
          'Points usually credit instantaneously when the bill is settled via QR or UPI. In rare cases, merchant POS reconciliation takes up to 30 minutes. If points are missing after 30 mins, submit a ticket with your bill photo.',
      category: 'Orders & Bills',
    ),
    (
      question: 'Can I reschedule or cancel my hotel booking?',
      answer:
          'Free cancellations are supported up to 24 hours prior to standard check-in time (12:00 PM) for all verified partner stays. Go to Trips > Hotel Booking > Manage Booking to initiate a date change or full refund.',
      category: 'Hotel Stays',
    ),
    (
      question: 'How does the Digital Stamp Pass work?',
      answer:
          'Every qualifying order above ₹150 at participating cafés and dining outlets automatically stamps 1 slot on your digital card. When you collect 5 or 10 stamps, the mystery milestone voucher unlocks instantly in your wallet.',
      category: 'Coins & Rewards',
    ),
    (
      question: 'What if the merchant QR scan fails at counter?',
      answer:
          'If the physical QR standee does not scan, tap "Enter Merchant Code" at the bottom of the scanner screen, or request the cashier for their 4-digit terminal number to verify your visit manually.',
      category: 'Account & Security',
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _giveFeedback(int index, bool isPositive) {
    setState(() {
      _faqFeedback[index] = isPositive
          ? 'Thanks for letting us know!'
          : 'We will improve this answer.';
    });
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(profileControllerProvider).value;
    final firstName = profile?.name.trim().isNotEmpty == true
        ? profile!.name.trim().split(' ').first
        : 'there';

    final faqsAsync = ref.watch(supportFaqsProvider);
    final faqsList = faqsAsync.value ??
        _faqs
            .asMap()
            .entries
            .map((entry) => SupportFaqItem(
                  id: 'faq-${entry.key}',
                  question: entry.value.question,
                  answer: entry.value.answer,
                  category: entry.value.category,
                ))
            .toList();

    final filteredFaqs = faqsList.where((faq) {
      if (_searchQuery.isEmpty) return true;
      return faq.question.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          faq.category.toLowerCase().contains(_searchQuery.toLowerCase());
    }).toList();

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.95),
        elevation: 0,
        scrolledUnderElevation: 1,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: AppColors.onSurface),
          onPressed: () => context.pop(),
        ),
        title: Text(
          'Help & Support',
          style: AppTypography.headlineMedium.copyWith(
            color: AppColors.onSurface,
            fontWeight: FontWeight.bold,
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.screenMargin),
            child: CircleAvatar(
              radius: 16,
              backgroundColor: AppColors.primary,
              child: const Icon(
                Icons.person,
                color: AppColors.onPrimary,
                size: 18,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.screenMargin,
          vertical: AppSpacing.md,
        ),
        children: [
          // 1. Greeting & Search Header Section
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'HELP DESK',
                      style: AppTypography.labelMedium.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1.1,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.xxs),
                    Text(
                      'How can we help you today, $firstName?',
                      style: AppTypography.headlineSmall.copyWith(
                        color: AppColors.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.loyaltyContainer,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.support_agent_rounded,
                  color: AppColors.onLoyaltyContainer,
                  size: 24,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),

          // Search Field
          Container(
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(AppRadius.md),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: TextField(
              controller: _searchController,
              onChanged: (val) => setState(() => _searchQuery = val.trim()),
              decoration: InputDecoration(
                hintText: 'Search help articles, orders, bookings...',
                hintStyle: AppTypography.bodyMedium.copyWith(color: AppColors.outline),
                prefixIcon: const Icon(Icons.search, color: AppColors.outline),
                suffixIcon: _searchQuery.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear, color: AppColors.outline),
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _searchQuery = '');
                        },
                      )
                    : const Icon(Icons.mic_none_rounded, color: AppColors.primary),
                border: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.md,
                  vertical: 14,
                ),
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.lg),

          // 2. Quick Transaction Assistance Widget (connected to dynamic history)
          Builder(
            builder: (context) {
              final latestVisit = ref.watch(historyControllerProvider).value?.visits.firstOrNull;
              if (latestVisit == null) {
                return const SizedBox.shrink();
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'QUICK RESOLUTION',
                        style: AppTypography.labelMedium.copyWith(
                          color: AppColors.onSurfaceVariant,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.8,
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            width: 7,
                            height: 7,
                            decoration: const BoxDecoration(
                              color: AppColors.loyalty,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: AppSpacing.xxs),
                          Text(
                            'Recent check-in',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.onLoyaltyContainer,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLowest,
                      borderRadius: BorderRadius.circular(AppRadius.md),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: AppColors.primaryContainer,
                            borderRadius: BorderRadius.circular(AppRadius.sm),
                          ),
                          child: const Icon(
                            Icons.storefront_rounded,
                            color: AppColors.primary,
                            size: 22,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.sm),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      latestVisit.businessName,
                                      style: AppTypography.titleMedium.copyWith(
                                        color: AppColors.onSurface,
                                        fontWeight: FontWeight.bold,
                                      ),
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                  const SizedBox(width: AppSpacing.xs),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 6,
                                      vertical: 2,
                                    ),
                                    decoration: BoxDecoration(
                                      color: AppColors.loyaltyContainer,
                                      borderRadius: BorderRadius.circular(AppRadius.pill),
                                    ),
                                    child: Text(
                                      latestVisit.branchName,
                                      style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.onLoyaltyContainer,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(
                                latestVisit.summary.isNotEmpty ? latestVisit.summary : 'Visit Verified',
                                style: AppTypography.bodySmall.copyWith(
                                  color: AppColors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        FilledButton.tonal(
                          style: FilledButton.styleFrom(
                            backgroundColor: AppColors.surfaceContainerHigh,
                            foregroundColor: AppColors.primary,
                            padding: const EdgeInsets.symmetric(
                              horizontal: AppSpacing.sm,
                              vertical: AppSpacing.xs,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(AppRadius.pill),
                            ),
                          ),
                          onPressed: () => context.push('/support/contact'),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'Get Help',
                                style: AppTypography.labelMedium.copyWith(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const Icon(Icons.chevron_right, size: 16),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                ],
              );
            },
          ),

          // 3. Quick Support Channels / Topics Grid
          Text(
            'Browse by Category',
            style: AppTypography.titleLarge.copyWith(
              color: AppColors.onSurface,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: AppSpacing.sm,
            mainAxisSpacing: AppSpacing.sm,
            childAspectRatio: 1.4,
            children: [
              _buildCategoryCard(
                icon: Icons.restaurant_menu_rounded,
                iconBg: AppColors.primary.withValues(alpha: 0.12),
                iconColor: AppColors.primary,
                title: 'Orders & Bills',
                subtitle: 'Refunds, receipt errors',
                onTap: () => setState(() => _searchQuery = 'Orders'),
              ),
              _buildCategoryCard(
                icon: Icons.monetization_on_rounded,
                iconBg: AppColors.loyaltyContainer,
                iconColor: AppColors.loyalty,
                title: 'Coins & Rewards',
                subtitle: 'Balance, stamp passes',
                onTap: () => setState(() => _searchQuery = 'Coins'),
              ),
              _buildCategoryCard(
                icon: Icons.hotel_rounded,
                iconBg: AppColors.primary.withValues(alpha: 0.12),
                iconColor: AppColors.primary,
                title: 'Hotel Stays',
                subtitle: 'Check-ins, date changes',
                onTap: () => setState(() => _searchQuery = 'Hotel'),
              ),
              _buildCategoryCard(
                icon: Icons.admin_panel_settings_rounded,
                iconBg: AppColors.surfaceContainerHigh,
                iconColor: AppColors.onSurfaceVariant,
                title: 'Account & Security',
                subtitle: 'KYC, linked UPI, phone',
                onTap: () => setState(() => _searchQuery = 'Account'),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),

          // 4. Frequently Asked Questions Section
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Frequently Asked Questions',
                style: AppTypography.titleLarge.copyWith(
                  color: AppColors.onSurface,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                '${filteredFaqs.length} Articles',
                style: AppTypography.labelMedium.copyWith(
                  color: AppColors.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          if (filteredFaqs.isEmpty)
            Container(
              padding: const EdgeInsets.all(AppSpacing.lg),
              alignment: Alignment.center,
              child: Text(
                'No FAQ matching "$_searchQuery"',
                style: AppTypography.bodyMedium.copyWith(color: AppColors.outline),
              ),
            )
          else
            ...List.generate(filteredFaqs.length, (index) {
              final faq = filteredFaqs[index];
              final isExpanded = _faqExpanded[index] ?? false;
              final feedback = _faqFeedback[index];

              return Container(
                margin: const EdgeInsets.only(bottom: AppSpacing.xs),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.03),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    InkWell(
                      borderRadius: BorderRadius.circular(AppRadius.md),
                      onTap: () {
                        setState(() {
                          _faqExpanded[index] = !isExpanded;
                        });
                      },
                      child: Padding(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                faq.question,
                                style: AppTypography.titleSmall.copyWith(
                                  color: AppColors.onSurface,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            Icon(
                              isExpanded
                                  ? Icons.keyboard_arrow_up_rounded
                                  : Icons.keyboard_arrow_down_rounded,
                              color: AppColors.outline,
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (isExpanded) ...[
                      Padding(
                        padding: const EdgeInsets.fromLTRB(
                          AppSpacing.md,
                          0,
                          AppSpacing.md,
                          AppSpacing.md,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Divider(height: 1, color: AppColors.surfaceContainer),
                            const SizedBox(height: AppSpacing.sm),
                            Text(
                              faq.answer,
                              style: AppTypography.bodyMedium.copyWith(
                                color: AppColors.onSurfaceVariant,
                                height: 1.45,
                              ),
                            ),
                            const SizedBox(height: AppSpacing.md),
                            if (feedback != null)
                              Row(
                                children: [
                                  const Icon(
                                    Icons.check_circle,
                                    color: AppColors.primary,
                                    size: 16,
                                  ),
                                  const SizedBox(width: AppSpacing.xxs),
                                  Text(
                                    feedback,
                                    style: AppTypography.labelMedium.copyWith(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              )
                            else
                              Row(
                                children: [
                                  Text(
                                    'Was this helpful?',
                                    style: AppTypography.bodySmall.copyWith(
                                      color: AppColors.outline,
                                    ),
                                  ),
                                  const Spacer(),
                                  TextButton.icon(
                                    icon: const Icon(Icons.thumb_up_alt_outlined, size: 14),
                                    label: const Text('Yes'),
                                    onPressed: () => _giveFeedback(index, true),
                                  ),
                                  TextButton.icon(
                                    icon: const Icon(Icons.thumb_down_alt_outlined, size: 14),
                                    label: const Text('No'),
                                    onPressed: () => _giveFeedback(index, false),
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              );
            }),
          const SizedBox(height: AppSpacing.lg),

          // 5. Direct Support Channels & Contact Form Link
          Text(
            'Direct Support Channels',
            style: AppTypography.titleLarge.copyWith(
              color: AppColors.onSurface,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          _buildChannelTile(
            icon: Icons.headset_mic_rounded,
            iconBg: AppColors.primaryContainer,
            iconColor: AppColors.primary,
            title: '24/7 Hotline Support',
            subtitle: '1800-419-LANE (Toll-Free)',
            actionLabel: 'Call Now',
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Dialing HeyLane 24/7 Toll-Free Hotline...'),
                  behavior: SnackBarBehavior.floating,
                ),
              );
            },
          ),
          const SizedBox(height: AppSpacing.xs),
          _buildChannelTile(
            icon: Icons.chat_bubble_outline_rounded,
            iconBg: AppColors.loyaltyContainer,
            iconColor: AppColors.onLoyaltyContainer,
            title: 'WhatsApp Priority Chat',
            subtitle: 'Instant response under 2 mins',
            actionLabel: 'Start Chat',
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Connecting to WhatsApp Priority Desk...'),
                  behavior: SnackBarBehavior.floating,
                ),
              );
            },
          ),
          const SizedBox(height: AppSpacing.xs),
          _buildChannelTile(
            icon: Icons.email_outlined,
            iconBg: AppColors.surfaceContainerHigh,
            iconColor: AppColors.onSurfaceVariant,
            title: 'Email Us',
            subtitle: 'support@heylane.in',
            actionLabel: 'Write',
            onTap: () => context.push('/support/contact'),
          ),
          const SizedBox(height: AppSpacing.md),

          // Submit Ticket Button
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: AppColors.onPrimary,
              minimumSize: const Size.fromHeight(52),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadius.md),
              ),
            ),
            icon: const Icon(Icons.assignment_outlined),
            label: Text(
              'Submit a Support Request',
              style: AppTypography.labelLarge.copyWith(
                color: AppColors.onPrimary,
                fontWeight: FontWeight.bold,
              ),
            ),
            onPressed: () => context.push('/support/contact'),
          ),
          const SizedBox(height: AppSpacing.xl),

          // 6. Trust & Assurance Footer
          Center(
            child: Column(
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.verified_user_rounded,
                      color: AppColors.primary,
                      size: 16,
                    ),
                    const SizedBox(width: AppSpacing.xxs),
                    Text(
                      'Secured via HeyLane Grievance Redressal Mechanism',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.onSurfaceVariant,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Registered under National Consumer Protection Framework',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.outline,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
        ],
      ),
    );
  }

  Widget _buildCategoryCard({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.md),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerLowest,
            borderRadius: BorderRadius.circular(AppRadius.md),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 4,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: iconBg,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: Icon(icon, color: iconColor, size: 22),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTypography.titleSmall.copyWith(
                      color: AppColors.onSurface,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.onSurfaceVariant,
                      fontSize: 11,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildChannelTile({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    required String subtitle,
    required String actionLabel,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.md),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.md,
            vertical: AppSpacing.sm,
          ),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerLowest,
            borderRadius: BorderRadius.circular(AppRadius.md),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 4,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: iconBg,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: iconColor, size: 20),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: AppTypography.titleSmall.copyWith(
                        color: AppColors.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      subtitle,
                      style: AppTypography.bodySmall.copyWith(
                        color: AppColors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              Row(
                children: [
                  Text(
                    actionLabel,
                    style: AppTypography.labelMedium.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const Icon(Icons.arrow_forward, size: 16, color: AppColors.primary),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
