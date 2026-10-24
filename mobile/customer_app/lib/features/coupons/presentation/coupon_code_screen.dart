import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:screen_brightness/screen_brightness.dart';
import 'package:wakelock_plus/wakelock_plus.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_controller.dart';

final class CouponCodeScreen extends ConsumerStatefulWidget {
  const CouponCodeScreen({required this.couponId, super.key});
  final String couponId;
  @override
  ConsumerState<CouponCodeScreen> createState() => _CouponCodeScreenState();
}

final class _CouponCodeScreenState extends ConsumerState<CouponCodeScreen> {
  @override
  void initState() {
    super.initState();
    _enableScreenTorch();
  }

  Future<void> _enableScreenTorch() async {
    try {
      await WakelockPlus.enable();
      await ScreenBrightness().setApplicationScreenBrightness(1);
    } catch (_) {}
  }

  @override
  void dispose() {
    _disableScreenTorch();
    super.dispose();
  }

  Future<void> _disableScreenTorch() async {
    try {
      await WakelockPlus.disable();
      await ScreenBrightness().resetApplicationScreenBrightness();
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return ref
        .watch(couponByIdProvider(widget.couponId))
        .when(
          loading: () =>
              const Scaffold(body: Center(child: CircularProgressIndicator())),
          error: (_, __) => Scaffold(
            body: Center(child: Text(l10n.couponCodeUnavailableOffline)),
          ),
          data: (coupon) {
            final code = coupon?.redemptionCode;
            if (coupon == null || code == null) {
              return Scaffold(
                body: Center(child: Text(l10n.couponCodeUnavailableOffline)),
              );
            }
            return Scaffold(
              appBar: AppBar(title: Text(l10n.showAtCounter)),
              body: SafeArea(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      const Spacer(),
                      Text(
                        coupon.title,
                        style: Theme.of(context).textTheme.headlineSmall,
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 8),
                      Text(coupon.businessName),
                      const SizedBox(height: 32),
                      Semantics(
                        label: l10n.couponQrSemantics(code),
                        child: QrImageView(data: code, size: 260),
                      ),
                      const SizedBox(height: 24),
                      SelectableText(
                        code,
                        style: const TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 3,
                        ),
                      ),
                      OutlinedButton.icon(
                        onPressed: () =>
                            Clipboard.setData(ClipboardData(text: code)),
                        icon: const Icon(Icons.copy),
                        label: Text(l10n.copyCode),
                      ),
                      const Spacer(),
                      Text(l10n.counterScanInstruction),
                    ],
                  ),
                ),
              ),
            );
          },
        );
  }
}
