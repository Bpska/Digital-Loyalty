import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/skeleton_loader.dart';

class HomeSkeletonScreen extends StatelessWidget {
  const HomeSkeletonScreen({super.key, this.asChild = false});

  final bool asChild;

  @override
  Widget build(BuildContext context) {
    final content = SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.gutter),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: AppSpacing.sm),

          // 1. Top Location Header Bar Skeleton
          Row(
            children: [
              Expanded(
                child: Container(
                  height: 44,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(AppRadius.full),
                  ),
                  child: const Row(
                    children: [
                      Icon(
                        Icons.location_on_rounded,
                        size: 18,
                        color: AppColors.outlineVariant,
                      ),
                      SizedBox(width: 8),
                      SkeletonLoader(width: 100, height: 12),
                      Spacer(),
                      Icon(
                        Icons.expand_more_rounded,
                        size: 18,
                        color: AppColors.outlineVariant,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),
              const SkeletonLoader(
                width: 40,
                height: 40,
                borderRadius: BorderRadius.all(Radius.circular(AppRadius.full)),
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.md),

          // 2. Search Field Skeleton
          const SkeletonLoader(
            width: double.infinity,
            height: 48,
            borderRadius: BorderRadius.all(Radius.circular(AppRadius.full)),
          ),

          const SizedBox(height: AppSpacing.md),

          // 3. Category Chips Skeleton
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: List.generate(5, (index) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: SkeletonLoader(
                    width: index == 0 ? 90 : 80,
                    height: 36,
                    borderRadius:
                        const BorderRadius.all(Radius.circular(AppRadius.full)),
                  ),
                );
              }),
            ),
          ),

          const SizedBox(height: AppSpacing.md),

          // 4. Loyalty Balance Card Skeleton
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.outlineVariant),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        SkeletonLoader(
                          width: 24,
                          height: 24,
                          borderRadius:
                              BorderRadius.all(Radius.circular(AppRadius.full)),
                        ),
                        SizedBox(width: 8),
                        SkeletonLoader(width: 80, height: 12),
                      ],
                    ),
                    SkeletonLoader(
                      width: 60,
                      height: 20,
                      borderRadius:
                          BorderRadius.all(Radius.circular(AppRadius.full)),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                const SkeletonLoader(width: 140, height: 28),
                const SizedBox(height: 6),
                const SkeletonLoader(width: 100, height: 12),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: SkeletonLoader(
                        width: double.infinity,
                        height: 44,
                        borderRadius:
                            BorderRadius.circular(AppRadius.full),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: SkeletonLoader(
                        width: double.infinity,
                        height: 44,
                        borderRadius:
                            BorderRadius.circular(AppRadius.full),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: AppSpacing.md),

          // 5. Active Stamps Carousel Skeleton
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.outlineVariant),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        SkeletonLoader(
                          width: 36,
                          height: 36,
                          borderRadius:
                              BorderRadius.all(Radius.circular(AppRadius.md)),
                        ),
                        SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SkeletonLoader(width: 110, height: 14),
                            SizedBox(height: 4),
                            SkeletonLoader(width: 70, height: 10),
                          ],
                        ),
                      ],
                    ),
                    SkeletonLoader(
                      width: 50,
                      height: 20,
                      borderRadius:
                          BorderRadius.all(Radius.circular(AppRadius.full)),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(AppRadius.md),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: List.generate(5, (_) {
                      return const SkeletonLoader(
                        width: 28,
                        height: 28,
                        borderRadius:
                            BorderRadius.all(Radius.circular(AppRadius.full)),
                      );
                    }),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: AppSpacing.lg),

          // 6. Offers Near You Skeleton Section
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              SkeletonLoader(width: 120, height: 18),
              SkeletonLoader(width: 50, height: 12),
            ],
          ),

          const SizedBox(height: AppSpacing.sm),

          ...List.generate(2, (_) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Container(
                padding: const EdgeInsets.all(AppSpacing.md),
                decoration: BoxDecoration(
                  color: AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                  border: Border.all(color: AppColors.outlineVariant),
                ),
                child: const Row(
                  children: [
                    SkeletonLoader(
                      width: 48,
                      height: 48,
                      borderRadius:
                          BorderRadius.all(Radius.circular(AppRadius.md)),
                    ),
                    SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SkeletonLoader(width: 80, height: 14),
                          SizedBox(height: 6),
                          SkeletonLoader(width: double.infinity, height: 12),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),

          const SizedBox(height: AppSpacing.xl),
        ],
      ),
    );

    if (asChild) return content;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: const Text('Home Skeleton Loading'),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: SafeArea(child: content),
    );
  }
}
