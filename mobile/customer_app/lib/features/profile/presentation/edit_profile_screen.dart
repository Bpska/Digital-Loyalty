import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';

/// Screen 44 — Edit Profile
/// Interactive form for user personal details, profile completion meter,
/// editable photo avatar, verified locked phone field, email verification,
/// birthday selection, gender radio chips, and encrypted save action.
final class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

final class _EditProfileScreenState extends State<EditProfileScreen> {
  final _nameController = TextEditingController(text: 'Rajesh Mohanty');
  final _phoneController = TextEditingController(text: '+91 98765 43210');
  final _emailController = TextEditingController(text: 'rajesh.mohanty@example.com');
  final _dobController = TextEditingController(text: '15 August 1994');
  final _cityController = TextEditingController(text: 'Bhubaneswar, Odisha');

  String _selectedGender = 'Male';
  bool _isSaving = false;

  final List<String> _genderOptions = const [
    'Male',
    'Female',
    'Other',
    'Prefer not to say',
  ];

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _dobController.dispose();
    _cityController.dispose();
    super.dispose();
  }

  void _saveChanges() async {
    setState(() => _isSaving = true);
    await Future.delayed(const Duration(milliseconds: 600));
    if (mounted) {
      setState(() => _isSaving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppColors.onBackground,
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
          content: const Row(
            children: [
              Icon(Icons.check_circle, color: AppColors.success, size: 18),
              SizedBox(width: 8),
              Text('Profile saved successfully!', style: TextStyle(color: Colors.white)),
            ],
          ),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  // ── Top Avatar Editor ─────────────────────────────────────────────────────

  Widget _buildAvatarEditor() {
    return Column(
      children: [
        Stack(
          children: [
            Container(
              width: 96,
              height: 96,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.surfaceContainerHigh,
                border: Border.all(color: AppColors.primaryContainer, width: 2),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: AppNetworkImage(
                imageUrl:
                    'https://lh3.googleusercontent.com/aida-public/AB6AXuDrgg-ix3LR33MB0elRy-JUb31eTdErmLg0Gmw1r_HCsOY1S4YAkq2WdSuuiqAN_tRL0lk0DEYtZk_oiXBpcmHaOfH1AzjR25Y-7_OIVrYS4HRTYzyFpWOgS1fqt50arGmlxViJYf3cbHYvMfAR1fNUTs8MP7krln83rO8BRRxninWB4kn9La8nUG5Xd8kVwcVX4APb4QEMWcLGqSN8S8pgau6nMiKpBuuSNz0IdSCwsylm8vXgFASRAg',
                fit: BoxFit.cover,
                category: ImageCategory.logo,
                placeholder: (_) => Center(
                  child: Text(
                    'RM',
                    style: AppTypography.headlineMedium.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                errorWidget: (_) => Center(
                  child: Text(
                    'RM',
                    style: AppTypography.headlineMedium.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ),
            Positioned(
              right: 0,
              bottom: 0,
              child: Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.primary,
                  border: Border.all(
                    color: AppColors.surfaceContainerLowest,
                    width: 2,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.12),
                      blurRadius: 4,
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.photo_camera,
                  size: 16,
                  color: AppColors.onPrimary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        TextButton.icon(
          onPressed: () {},
          icon: const Icon(Icons.edit, size: 16, color: AppColors.primary),
          label: Text(
            'Change photo',
            style: AppTypography.labelLarge.copyWith(color: AppColors.primary),
          ),
        ),
        Text(
          'JPG, PNG up to 5MB',
          style: AppTypography.bodySmall.copyWith(
            color: AppColors.onSurfaceVariant,
          ),
        ),
      ],
    );
  }

  // ── Completion Meter ──────────────────────────────────────────────────────

  Widget _buildCompletionMeter() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.primaryFixed,
                    ),
                    child: const Icon(Icons.stars, size: 18, color: AppColors.primary),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    'Profile 85% Complete',
                    style: AppTypography.titleLarge.copyWith(fontWeight: FontWeight.bold),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.primaryFixed.withValues(alpha: 0.35),
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Text(
                  'Almost there!',
                  style: AppTypography.labelSmall.copyWith(
                    color: AppColors.primary,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: AppRadius.pillBorder,
            child: LinearProgressIndicator(
              value: 0.85,
              minHeight: 8,
              backgroundColor: AppColors.surfaceContainerHighest,
              valueColor: const AlwaysStoppedAnimation<Color>(AppColors.primary),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.cake_outlined, size: 18, color: AppColors.loyalty),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  'Add birthday to get special birthday reward stamps & surprise dining perks! 🎂',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Input Field Helper ────────────────────────────────────────────────────

  Widget _buildField({
    required String label,
    required TextEditingController controller,
    required IconData prefixIcon,
    String? hintText,
    Widget? trailingWidget,
    Widget? topTrailing,
    bool readOnly = false,
    String? helperText,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Padding(
              padding: const EdgeInsets.only(left: 4, bottom: 6),
              child: Text(
                label,
                style: AppTypography.labelMedium.copyWith(
                  color: AppColors.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            if (topTrailing != null) topTrailing,
          ],
        ),
        Container(
          height: 52,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: readOnly ? AppColors.surfaceContainer : AppColors.surfaceContainerLowest,
            borderRadius: AppRadius.cardBorder,
            boxShadow: readOnly
                ? null
                : [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.03),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ],
          ),
          child: Row(
            children: [
              Icon(prefixIcon, size: 20, color: AppColors.outline),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: controller,
                  readOnly: readOnly,
                  style: AppTypography.bodyLarge,
                  decoration: InputDecoration(
                    hintText: hintText,
                    hintStyle: AppTypography.bodyLarge.copyWith(color: AppColors.outline),
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: EdgeInsets.zero,
                  ),
                ),
              ),
              if (trailingWidget != null) trailingWidget,
            ],
          ),
        ),
        if (helperText != null) ...[
          const SizedBox(height: 4),
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Text(
              helperText,
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ),
        ],
      ],
    );
  }

  // ── Build ─────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withValues(alpha: 0.92),
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          color: AppColors.onSurface,
          onPressed: () => context.canPop() ? context.pop() : context.go('/profile'),
        ),
        title: Text('Edit Profile', style: AppTypography.headlineMedium),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.screenMargin),
            child: Container(
              width: 32,
              height: 32,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary,
              ),
              child: const Icon(Icons.person, color: AppColors.onPrimary, size: 18),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.screenMargin),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Avatar Editor
            _buildAvatarEditor(),
            const SizedBox(height: AppSpacing.md),
            // Completion meter
            _buildCompletionMeter(),
            const SizedBox(height: AppSpacing.md),
            // Form fields
            _buildField(
              label: 'Full Name',
              controller: _nameController,
              prefixIcon: Icons.person_outline,
              hintText: 'Enter your full name',
            ),
            const SizedBox(height: AppSpacing.md),
            _buildField(
              label: 'Phone Number',
              controller: _phoneController,
              prefixIcon: Icons.phone_outlined,
              readOnly: true,
              topTrailing: Row(
                children: [
                  const Icon(Icons.lock_outline, size: 13, color: AppColors.outline),
                  const SizedBox(width: 4),
                  Text(
                    'Linked to OTP login',
                    style: AppTypography.labelSmall.copyWith(color: AppColors.outline),
                  ),
                ],
              ),
              trailingWidget: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: const BoxDecoration(
                  color: AppColors.primaryFixed,
                  borderRadius: AppRadius.pillBorder,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.verified, size: 13, color: AppColors.onPrimaryContainer),
                    const SizedBox(width: 4),
                    Text(
                      'Verified',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.onPrimaryContainer,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            _buildField(
              label: 'Email Address',
              controller: _emailController,
              prefixIcon: Icons.mail_outline,
              hintText: 'name@domain.com',
              trailingWidget: TextButton(
                onPressed: () {},
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.primary,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text('Verify', style: AppTypography.labelLarge.copyWith(color: AppColors.primary)),
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            _buildField(
              label: 'Date of Birth',
              controller: _dobController,
              prefixIcon: Icons.cake_outlined,
              hintText: 'DD Month YYYY',
              trailingWidget: const Icon(Icons.calendar_month_outlined, size: 20, color: AppColors.outline),
              helperText: 'Used for annual birthday rewards and cake perks',
            ),
            const SizedBox(height: AppSpacing.md),
            // Gender radio chips
            Padding(
              padding: const EdgeInsets.only(left: 4, bottom: 8),
              child: Text(
                'Gender',
                style: AppTypography.labelMedium.copyWith(
                  color: AppColors.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _genderOptions.map((gender) {
                final isSelected = _selectedGender == gender;
                return ChoiceChip(
                  label: Text(gender),
                  selected: isSelected,
                  onSelected: (val) {
                    if (val) setState(() => _selectedGender = gender);
                  },
                  selectedColor: AppColors.primary,
                  backgroundColor: AppColors.surfaceContainer,
                  labelStyle: AppTypography.labelLarge.copyWith(
                    color: isSelected ? AppColors.onPrimary : AppColors.onSurfaceVariant,
                    fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  ),
                  avatar: isSelected
                      ? const Icon(Icons.check, size: 16, color: AppColors.onPrimary)
                      : null,
                  shape: const RoundedRectangleBorder(borderRadius: AppRadius.pillBorder),
                  side: BorderSide.none,
                  showCheckmark: false,
                );
              }).toList(),
            ),
            const SizedBox(height: AppSpacing.md),
            _buildField(
              label: 'Neighborhood & City',
              controller: _cityController,
              prefixIcon: Icons.location_on_outlined,
              hintText: 'City, State',
              topTrailing: Row(
                children: [
                  const Icon(Icons.my_location, size: 13, color: AppColors.primary),
                  const SizedBox(width: 4),
                  Text(
                    'Local perks active',
                    style: AppTypography.labelSmall.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
              trailingWidget: const Icon(Icons.keyboard_arrow_down, size: 20, color: AppColors.outline),
            ),
            const SizedBox(height: AppSpacing.xl),
            // Save Changes CTA
            SizedBox(
              width: double.infinity,
              height: 50,
              child: FilledButton.icon(
                onPressed: _isSaving ? null : _saveChanges,
                icon: _isSaving
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Icon(Icons.save_outlined, size: 20),
                label: Text(
                  _isSaving ? 'Saving...' : 'Save Changes',
                  style: AppTypography.labelLarge.copyWith(color: AppColors.onPrimary),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  shape: const RoundedRectangleBorder(
                    borderRadius: AppRadius.cardBorder,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.verified_user_outlined, size: 15, color: AppColors.outline),
                const SizedBox(width: 6),
                Text(
                  'Your personal details are encrypted and never sold.',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.xl),
          ],
        ),
      ),
    );
  }
}
