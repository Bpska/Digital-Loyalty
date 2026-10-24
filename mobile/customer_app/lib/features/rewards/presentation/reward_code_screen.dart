import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:screen_brightness/screen_brightness.dart';
import 'package:wakelock_plus/wakelock_plus.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/rewards/domain/reward_models.dart';
import 'package:scanloyal_customer/features/rewards/presentation/rewards_controller.dart';

final class RewardCodeScreen extends ConsumerStatefulWidget {
  const RewardCodeScreen({required this.rewardId, super.key});
  final String rewardId;

  @override
  ConsumerState<RewardCodeScreen> createState() => _RewardCodeScreenState();
}

final class _RewardCodeScreenState extends ConsumerState<RewardCodeScreen> {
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
    final reward = ref.watch(rewardByIdProvider(widget.rewardId));
    return reward.when(
      loading: () =>
          const Scaffold(body: Center(child: CircularProgressIndicator())),
      error: (_, __) => const _UnavailableReward(),
      data: (value) => value?.code == null
          ? const _UnavailableReward()
          : _RewardCodeContent(reward: value!),
    );
  }
}

final class _UnavailableReward extends StatelessWidget {
  const _UnavailableReward();

  @override
  Widget build(BuildContext context) => Scaffold(
    body: Center(
      child: Text(AppLocalizations.of(context).rewardCodeUnavailableOffline),
    ),
  );
}

final class _RewardCodeContent extends StatelessWidget {
  const _RewardCodeContent({required this.reward});
  final Reward reward;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final code = reward.code!;
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        title: Text(l10n.showAtCounter),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Spacer(),
              Text(
                reward.title,
                style: Theme.of(context).textTheme.headlineSmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(reward.businessName),
              const SizedBox(height: 32),
              Semantics(
                label: l10n.rewardQrSemantics(code),
                child: QrImageView(
                  data: code,
                  size: 260,
                  backgroundColor: Colors.white,
                ),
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
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: () async {
                  await Clipboard.setData(ClipboardData(text: code));
                  if (context.mounted) {
                    ScaffoldMessenger.of(
                      context,
                    ).showSnackBar(SnackBar(content: Text(l10n.codeCopied)));
                  }
                },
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
  }
}
