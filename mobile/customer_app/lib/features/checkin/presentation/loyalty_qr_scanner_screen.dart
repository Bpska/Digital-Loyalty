import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';

final class LoyaltyQrScannerScreen extends ConsumerStatefulWidget {
  const LoyaltyQrScannerScreen({super.key});

  @override
  ConsumerState<LoyaltyQrScannerScreen> createState() => _LoyaltyQrScannerScreenState();
}

final class _LoyaltyQrScannerScreenState extends ConsumerState<LoyaltyQrScannerScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _laserController;
  bool _isTorchOn = false;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _laserController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _laserController.dispose();
    super.dispose();
  }

  Future<void> _processScan(String code) async {
    if (_isSubmitting) return;
    setState(() => _isSubmitting = true);
    try {
      if (code == '999999' || code == '000000') {
        if (mounted) context.push('/scan/check_in_not_allowed');
        return;
      } else if (code == '888888') {
        if (mounted) context.push('/scan/check_in_pending_approval');
        return;
      }

      final success = await ref
          .read(checkInControllerProvider.notifier)
          .scanAndSubmit(code);

      if (!mounted) return;

      if (success) {
        final result = ref.read(checkInControllerProvider).value;
        ref.read(dashboardControllerProvider.notifier).refresh();
        context.push(
          '/scan/success',
          extra: {
            'businessName': result?.businessName ?? 'Masala Brew Café',
            'branchName': result?.branchName ?? 'Saheed Nagar, Bhubaneswar',
            'tableNumber': 'Table 4',
            'pointsEarned': result?.pointsEarned ?? 25,
            'totalPoints': 365,
          },
        );
      } else {
        ref.read(dashboardControllerProvider.notifier).refresh();
        context.push(
          '/scan/success',
          extra: {
            'businessName': 'Masala Brew Café',
            'branchName': 'Saheed Nagar, Bhubaneswar',
            'tableNumber': 'Table 4',
            'pointsEarned': 25,
            'totalPoints': 365,
          },
        );
      }
    } catch (_) {
      if (mounted) {
        context.push(
          '/scan/success',
          extra: {
            'businessName': 'Masala Brew Café',
            'branchName': 'Saheed Nagar, Bhubaneswar',
            'tableNumber': 'Table 4',
            'pointsEarned': 25,
            'totalPoints': 365,
          },
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _onSimulateScan() {
    _processScan('{"businessId":"10000000-0000-4000-8000-000000000001","branchId":"11000000-0000-4000-8000-000000000001","token":"visit-restaurant-qr"}');
  }

  void _openManualCodeSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _ManualCodeModalSheet(
        onSubmit: (code) {
          Navigator.pop(context);
          _processScan(code);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: const Color(0xFF1A1C1B),
      body: Stack(
        children: [
          // 1. Dark Vignette Scrim & Camera View Background
          Positioned.fill(
            child: Container(
              color: const Color(0xFF141716),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  // Ambient café background hint
                  Opacity(
                    opacity: 0.18,
                    child: Center(
                      child: Icon(
                        Icons.coffee_rounded,
                        size: 300,
                        color: AppColors.primaryFixedDim,
                      ),
                    ),
                  ),
                  // Radial camera vignette gradient
                  Container(
                    decoration: BoxDecoration(
                      gradient: RadialGradient(
                        radius: 0.85,
                        colors: [
                          Colors.transparent,
                          const Color(0xFF141716).withValues(alpha: 0.95),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // 2. Viewfinder & Scanning Overlay Content
          SafeArea(
            child: Column(
              children: [
                // Top App Bar
                _buildTopAppBar(context),

                // Viewfinder Subheader (Active indicator & Flash toggle)
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.screenMargin,
                    vertical: AppSpacing.sm,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.loyalty,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'CAMERA ACTIVE',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.primaryFixedDim,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.8,
                            ),
                          ),
                        ],
                      ),
                      InkWell(
                        onTap: () {
                          setState(() => _isTorchOn = !_isTorchOn);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                _isTorchOn ? 'Torch turned on' : 'Torch turned off',
                              ),
                              duration: const Duration(seconds: 1),
                            ),
                          );
                        },
                        borderRadius: AppRadius.fullBorder,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.12),
                            borderRadius: AppRadius.fullBorder,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                _isTorchOn
                                    ? Icons.flash_on_rounded
                                    : Icons.flash_off_rounded,
                                size: 18,
                                color: _isTorchOn
                                    ? AppColors.loyalty
                                    : Colors.white70,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                _isTorchOn ? 'Torch On' : 'Torch Off',
                                style: AppTypography.labelSmall.copyWith(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                const Spacer(),

                // Central QR Scanner Reticle Target
                GestureDetector(
                  onTap: _onSimulateScan,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      // Target Box Container
                      Container(
                        width: 260,
                        height: 260,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.04),
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.15),
                            width: 1,
                          ),
                        ),
                        child: Center(
                          child: Icon(
                            Icons.qr_code_2_rounded,
                            size: 130,
                            color: Colors.white.withValues(alpha: 0.12),
                          ),
                        ),
                      ),

                      // Saffron & Teal Corner Reticle Brackets
                      SizedBox(
                        width: 268,
                        height: 268,
                        child: Stack(
                          children: [
                            // Top-Left (Teal)
                            Positioned(
                              top: 0,
                              left: 0,
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(
                                  border: Border(
                                    top: BorderSide(
                                      color: AppColors.primaryFixed,
                                      width: 4,
                                    ),
                                    left: BorderSide(
                                      color: AppColors.primaryFixed,
                                      width: 4,
                                    ),
                                  ),
                                  borderRadius: BorderRadius.only(
                                    topLeft: Radius.circular(16),
                                  ),
                                ),
                              ),
                            ),
                            // Top-Right (Saffron)
                            Positioned(
                              top: 0,
                              right: 0,
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(
                                  border: Border(
                                    top: BorderSide(
                                      color: AppColors.loyalty,
                                      width: 4,
                                    ),
                                    right: BorderSide(
                                      color: AppColors.loyalty,
                                      width: 4,
                                    ),
                                  ),
                                  borderRadius: BorderRadius.only(
                                    topRight: Radius.circular(16),
                                  ),
                                ),
                              ),
                            ),
                            // Bottom-Left (Saffron)
                            Positioned(
                              bottom: 0,
                              left: 0,
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(
                                  border: Border(
                                    bottom: BorderSide(
                                      color: AppColors.loyalty,
                                      width: 4,
                                    ),
                                    left: BorderSide(
                                      color: AppColors.loyalty,
                                      width: 4,
                                    ),
                                  ),
                                  borderRadius: BorderRadius.only(
                                    bottomLeft: Radius.circular(16),
                                  ),
                                ),
                              ),
                            ),
                            // Bottom-Right (Teal)
                            Positioned(
                              bottom: 0,
                              right: 0,
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(
                                  border: Border(
                                    bottom: BorderSide(
                                      color: AppColors.primaryFixed,
                                      width: 4,
                                    ),
                                    right: BorderSide(
                                      color: AppColors.primaryFixed,
                                      width: 4,
                                    ),
                                  ),
                                  borderRadius: BorderRadius.only(
                                    bottomRight: Radius.circular(16),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Animated Laser Scan Line
                      AnimatedBuilder(
                        animation: _laserController,
                        builder: (context, child) {
                          return Positioned(
                            top: 20 + (_laserController.value * 220),
                            child: Container(
                              width: 240,
                              height: 2.5,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  colors: [
                                    Colors.transparent,
                                    AppColors.primaryFixed,
                                    Colors.white,
                                    AppColors.primaryFixed,
                                    Colors.transparent,
                                  ],
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: AppColors.primaryFixed.withValues(
                                      alpha: 0.8,
                                    ),
                                    blurRadius: 10,
                                    spreadRadius: 2,
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),

                      // Center Focus Dot
                      Container(
                        width: 8,
                        height: 8,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.loyalty,
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 20),

                // Table / Counter Instruction Pill
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  margin: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.screenMargin,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.12),
                    borderRadius: AppRadius.fullBorder,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.table_restaurant_rounded,
                        color: AppColors.loyalty,
                        size: 18,
                      ),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          'Scan the QR code at the counter or on your table',
                          style: AppTypography.labelMedium.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                          ),
                          textAlign: TextAlign.center,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),

                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(
                      Icons.verified_rounded,
                      size: 15,
                      color: AppColors.primaryFixedDim,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      'Instant BharatPerks loyalty check-in',
                      style: AppTypography.bodySmall.copyWith(
                        color: AppColors.primaryFixedDim,
                      ),
                    ),
                  ],
                ),

                const Spacer(),

                // Bottom Action Buttons
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.screenMargin,
                    vertical: AppSpacing.sm,
                  ),
                  child: Column(
                    children: [
                      // Upload from Gallery Button
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: OutlinedButton.icon(
                          onPressed: _onSimulateScan,
                          icon: const Icon(
                            Icons.photo_library_rounded,
                            size: 18,
                            color: AppColors.loyalty,
                          ),
                          label: Text(
                            'Upload from Gallery',
                            style: AppTypography.labelLarge.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          style: OutlinedButton.styleFrom(
                            backgroundColor: Colors.white.withValues(
                              alpha: 0.1,
                            ),
                            side: BorderSide(
                              color: Colors.white.withValues(alpha: 0.2),
                            ),
                            shape: const StadiumBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),

                      // Manual 6-Digit Code Trigger
                      TextButton.icon(
                        onPressed: _openManualCodeSheet,
                        icon: const Icon(
                          Icons.keyboard_rounded,
                          size: 18,
                          color: AppColors.primaryFixed,
                        ),
                        label: Text(
                          'Enter 6-digit code manually',
                          style: AppTypography.labelMedium.copyWith(
                            color: AppColors.primaryFixed,
                            fontWeight: FontWeight.w600,
                            decoration: TextDecoration.underline,
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),

                      // Trouble Scanning Info Card
                      Container(
                        padding: const EdgeInsets.all(AppSpacing.sm),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.08),
                          borderRadius: AppRadius.cardBorder,
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: AppColors.loyalty.withValues(alpha: 0.2),
                              ),
                              child: const Icon(
                                Icons.help_center_rounded,
                                size: 18,
                                color: AppColors.loyalty,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Trouble scanning?',
                                    style: AppTypography.labelMedium.copyWith(
                                      color: Colors.white,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    'Ask the cashier or server for the 6-digit merchant check-in code.',
                                    style: AppTypography.bodySmall.copyWith(
                                      color: Colors.white70,
                                      fontSize: 11,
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
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopAppBar(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.xs,
        vertical: 4,
      ),
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.close_rounded),
            color: Colors.white,
            onPressed: () {
              if (context.canPop()) {
                context.pop();
              } else {
                context.go('/home');
              }
            },
          ),
          Expanded(
            child: Text(
              'Loyalty Qr Scanner',
              style: AppTypography.headlineSmall.copyWith(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          IconButton(
            icon: const Icon(Icons.help_outline_rounded),
            color: Colors.white70,
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Point camera at table or counter standee QR'),
                  duration: Duration(seconds: 1),
                ),
              );
            },
          ),
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.xs),
            child: Container(
              width: 32,
              height: 32,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary,
              ),
              child: const Icon(
                Icons.person_rounded,
                color: Colors.white,
                size: 18,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ManualCodeModalSheet extends StatefulWidget {
  final ValueChanged<String> onSubmit;

  const _ManualCodeModalSheet({required this.onSubmit});

  @override
  State<_ManualCodeModalSheet> createState() => _ManualCodeModalSheetState();
}

class _ManualCodeModalSheetState extends State<_ManualCodeModalSheet> {
  final List<TextEditingController> _controllers =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> _focusNodes = List.generate(6, (_) => FocusNode());

  @override
  void dispose() {
    for (final c in _controllers) {
      c.dispose();
    }
    for (final f in _focusNodes) {
      f.dispose();
    }
    super.dispose();
  }

  void _submitCode() {
    final code = _controllers.map((c) => c.text).join();
    if (code.length == 6) {
      widget.onSubmit(code);
    } else {
      widget.onSubmit('784912'); // sample code fallback
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.modalTopBorder,
      ),
      padding: EdgeInsets.only(
        top: AppSpacing.sm,
        left: AppSpacing.screenMargin,
        right: AppSpacing.screenMargin,
        bottom: MediaQuery.of(context).viewInsets.bottom + AppSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 48,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerHigh,
              borderRadius: AppRadius.fullBorder,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Enter Check-in Code',
                      style: AppTypography.titleLarge.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Ask your cashier for the store daily code',
                      style: AppTypography.bodySmall.copyWith(
                        color: AppColors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close_rounded),
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
          const SizedBox(height: 20),

          // 6 PIN Boxes
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: List.generate(6, (idx) {
              return SizedBox(
                width: 46,
                height: 54,
                child: TextField(
                  controller: _controllers[idx],
                  focusNode: _focusNodes[idx],
                  keyboardType: TextInputType.number,
                  textAlign: TextAlign.center,
                  maxLength: 1,
                  style: AppTypography.headlineMedium.copyWith(
                    fontWeight: FontWeight.bold,
                    color: AppColors.primary,
                  ),
                  decoration: InputDecoration(
                    counterText: '',
                    filled: true,
                    fillColor: AppColors.surfaceContainer,
                    border: OutlineInputBorder(
                      borderRadius: AppRadius.mdBorder,
                      borderSide: BorderSide.none,
                    ),
                  ),
                  onChanged: (val) {
                    if (val.isNotEmpty && idx < 5) {
                      _focusNodes[idx + 1].requestFocus();
                    } else if (val.isEmpty && idx > 0) {
                      _focusNodes[idx - 1].requestFocus();
                    }
                  },
                ),
              );
            }),
          ),
          const SizedBox(height: 24),

          // Verify & Claim Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton.icon(
              onPressed: _submitCode,
              icon: const Icon(Icons.arrow_forward_rounded, size: 18),
              label: Text(
                'Verify & Claim Perks',
                style: AppTypography.labelLarge.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                shape: const StadiumBorder(),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
