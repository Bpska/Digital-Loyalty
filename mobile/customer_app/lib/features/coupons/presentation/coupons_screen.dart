import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/coupons/domain/coupon_models.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_controller.dart';

final class CouponsScreen extends ConsumerWidget {
  const CouponsScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(couponsControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.coupons)),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: FilledButton(
            onPressed: () =>
                ref.read(couponsControllerProvider.notifier).refresh(),
            child: Text(l10n.retry),
          ),
        ),
        data: (data) => RefreshIndicator(
          onRefresh: () =>
              ref.read(couponsControllerProvider.notifier).refresh(),
          child: data.coupons.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [
                    SizedBox(
                      height: 300,
                      child: Center(child: Text(l10n.noCoupons)),
                    ),
                  ],
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: data.coupons.length,
                  itemBuilder: (context, index) =>
                      _CouponCard(coupon: data.coupons[index]),
                ),
        ),
      ),
    );
  }
}

final class _CouponCard extends ConsumerWidget {
  const _CouponCard({required this.coupon});
  final Coupon coupon;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final claimed = coupon.status == CouponStatus.claimed;
    final ended = coupon.eventEndsAt?.isBefore(DateTime.now()) ?? false;
    final startsLater = coupon.eventStartsAt?.isAfter(DateTime.now()) ?? false;
    final value = coupon.discountValue.toString();
    final discount = coupon.discountType == CouponDiscountType.percentage
        ? l10n.percentOff(value)
        : l10n.amountOff(value);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    coupon.title,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                Chip(label: Text(discount)),
              ],
            ),
            Text(coupon.businessName),
            const SizedBox(height: 8),
            Text(coupon.description),
            if (coupon.validTo != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  l10n.validUntil(DateFormat.yMMMd().format(coupon.validTo!)),
                ),
              ),
            if (startsLater)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  l10n.eventStarts(
                    DateFormat.yMMMd().add_jm().format(coupon.eventStartsAt!),
                  ),
                ),
              ),
            if (ended)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(l10n.eventEnded),
              ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: claimed
                  ? FilledButton(
                      onPressed: () => context.push('/coupons/${coupon.id}'),
                      child: Text(l10n.showCode),
                    )
                  : FilledButton(
                      onPressed: ended || startsLater
                          ? null
                          : () async {
                              try {
                                final claimed = await ref
                                    .read(couponsControllerProvider.notifier)
                                    .claim(coupon.id);
                                if (context.mounted && claimed != null) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(content: Text(l10n.couponClaimed)),
                                  );
                                  context.push('/coupons/${claimed.id}');
                                }
                              } on DioException catch (error) {
                                if (context.mounted) {
                                  final offline =
                                      error.type ==
                                          DioExceptionType.connectionError ||
                                      error.type ==
                                          DioExceptionType.connectionTimeout;
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        offline
                                            ? l10n.couponClaimOffline
                                            : l10n.couponClaimFailed,
                                      ),
                                    ),
                                  );
                                }
                              } catch (_) {
                                if (context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(l10n.couponClaimFailed),
                                    ),
                                  );
                                }
                              }
                            },
                      child: Text(l10n.claimCoupon),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
