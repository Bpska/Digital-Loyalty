import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class FlashDealBar extends ConsumerWidget {
  final VoidCallback? onTap;

  const FlashDealBar({super.key, this.onTap});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final timerString = ref.watch(formattedFlashTimerProvider);

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap ??
            () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('⚡ Flash Deals unlocked! 25% Off + 100 Bonus Coins applied.'),
                  duration: Duration(seconds: 2),
                  backgroundColor: SuperAppTheme.vibrantOrangeDeal,
                ),
              );
            },
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          decoration: const BoxDecoration(
            color: SuperAppTheme.vibrantOrangeDeal,
            boxShadow: [
              BoxShadow(
                color: Color(0x33FF5722),
                blurRadius: 8,
                offset: Offset(0, -2),
              ),
            ],
          ),
          child: Row(
            children: [
              // Icon with subtle glow
              Container(
                padding: const EdgeInsets.all(5),
                decoration: const BoxDecoration(
                  color: Color(0x33FFFFFF),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.bolt_rounded,
                  color: Colors.white,
                  size: 18,
                ),
              ),
              const SizedBox(width: 8),

              // Title Text
              Expanded(
                child: Row(
                  children: [
                    Flexible(
                      child: Text(
                        '25% off flash deals & extra coins',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SuperAppTheme.titleMedium.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              // Live Ticking Timer Capsule
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: const Color(0xFFD84315),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: Colors.white.withOpacity(0.35),
                    width: 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.flash_on_rounded,
                      color: SuperAppTheme.warmYellowDeal,
                      size: 14,
                    ),
                    const SizedBox(width: 3),
                    Text(
                      timerString,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        color: Colors.white,
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                        letterSpacing: 1.1,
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
  }
}
