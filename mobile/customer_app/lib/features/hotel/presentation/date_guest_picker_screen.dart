import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';

final class DateGuestPickerScreen extends StatefulWidget {
  const DateGuestPickerScreen({super.key});

  @override
  State<DateGuestPickerScreen> createState() => _DateGuestPickerScreenState();
}

final class _DateGuestPickerScreenState extends State<DateGuestPickerScreen> {
  int _selectedPreset = 1; // 0: This weekend, 1: Next weekend, 2: Flexible
  int _startDay = 18;
  int _endDay = 20;

  int _rooms = 1;
  int _adults = 2;
  int _children = 1;
  String _childAge = '7 years old';

  void _reset() {
    setState(() {
      _selectedPreset = 1;
      _startDay = 18;
      _endDay = 20;
      _rooms = 1;
      _adults = 2;
      _children = 1;
      _childAge = '7 years old';
    });
  }

  void _onDaySelected(int day) {
    setState(() {
      if (_startDay == day) {
        return;
      }
      if (day > _startDay) {
        _endDay = day;
      } else {
        _startDay = day;
        _endDay = day + 2;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final nights = (_endDay - _startDay).clamp(1, 14);
    final totalGuests = _adults + _children;
    final summaryString =
        'Wed $_startDay – Fri $_endDay Oct · $totalGuests guests, $_rooms room${_rooms > 1 ? 's' : ''}';

    return AppScaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            // Header Bar
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.screenMargin,
                vertical: AppSpacing.xs,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        color: AppColors.onSurface,
                        onPressed: () {
                          if (context.canPop()) {
                            context.pop();
                          } else {
                            context.go('/hotel/search');
                          }
                        },
                      ),
                      Text(
                        'Date & Guest Picker',
                        style: AppTypography.titleLarge.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: _reset,
                    child: const Text(
                      'Reset',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Pull Handle indicator
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.outlineVariant,
                  borderRadius: AppRadius.fullBorder,
                ),
              ),
            ),
            const SizedBox(height: 10),

            // Scrollable Content
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.screenMargin,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Banner Context
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Stay Duration & Party',
                                style: AppTypography.titleMedium.copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Best perks applied automatically',
                                style: AppTypography.bodySmall.copyWith(
                                  color: AppColors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppColors.saffronLight,
                            borderRadius: AppRadius.fullBorder,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: const [
                              Icon(Icons.stars_rounded,
                                  size: 14, color: AppColors.saffronDark),
                              SizedBox(width: 4),
                              Text(
                                '2X Coins Active',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.saffronDark,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Quick Shortcut Preset Chips
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          _buildPresetChip('This weekend', 0),
                          const SizedBox(width: 8),
                          _buildPresetChip('Next weekend', 1, hasCheck: true),
                          const SizedBox(width: 8),
                          _buildPresetChip('Flexible (±2d)', 2, hasTune: true),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Calendar Module
                    _buildCalendarModule(nights),
                    const SizedBox(height: 16),

                    // Coins Booster Milestone Promo
                    _buildCoinsBoosterPromo(),
                    const SizedBox(height: 16),

                    // Rooms & Guests Section
                    _buildRoomsAndGuestsSection(),
                    const SizedBox(height: 16),

                    // Free Cancellation Notice Tile
                    _buildCancellationTile(),
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ),

            // Sticky Bottom Summary & Primary Action Bar
            _buildStickyBottomBar(context, summaryString, nights),
          ],
        ),
      ),
    );
  }

  Widget _buildPresetChip(String label, int index,
      {bool hasCheck = false, bool hasTune = false}) {
    final isSelected = _selectedPreset == index;
    return InkWell(
      onTap: () {
        setState(() {
          _selectedPreset = index;
          if (index == 0) {
            _startDay = 11;
            _endDay = 13;
          } else if (index == 1) {
            _startDay = 18;
            _endDay = 20;
          }
        });
      },
      borderRadius: AppRadius.fullBorder,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected
              ? AppColors.primaryContainer
              : AppColors.surfaceContainer,
          borderRadius: AppRadius.fullBorder,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (hasCheck && isSelected) ...[
              const Icon(Icons.check_rounded, size: 14, color: Colors.white),
              const SizedBox(width: 4),
            ],
            if (hasTune) ...[
              Icon(Icons.tune_rounded,
                  size: 14,
                  color: isSelected ? Colors.white : AppColors.onSurfaceVariant),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCalendarModule(int nights) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          // Month Navigation
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: const [
                  Icon(Icons.calendar_month_rounded,
                      color: AppColors.primary, size: 20),
                  SizedBox(width: 8),
                  Text(
                    'October 2026',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.chevron_left_rounded),
                    color: AppColors.outline,
                    onPressed: () {},
                  ),
                  IconButton(
                    icon: const Icon(Icons.chevron_right_rounded),
                    color: AppColors.outline,
                    onPressed: () {},
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 6),

          // Day of week labels
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: const [
              Text('S',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('M',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('T',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('W',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('T',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('F',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
              Text('S',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.onSurfaceVariant)),
            ],
          ),
          const SizedBox(height: 8),

          // Month Grid (Simplified 5 weeks representation)
          _buildCalendarGrid(),
          const SizedBox(height: 12),

          // Active Selection Pill Status Badge
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Flexible(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.night_shelter_rounded,
                          size: 16, color: AppColors.primary),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          '$nights nights selected',
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  'Wed $_startDay – Fri $_endDay Oct',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.onSurfaceVariant,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCalendarGrid() {
    return Column(
      children: [
        _buildWeekRow([1, 2, 3, 4, 5, 6, 7], isPast: true),
        _buildWeekRow([8, 9, 10, 11, 12, 13, 14], isPast: true),
        _buildWeekRow([15, 16, 17, 18, 19, 20, 21]),
        _buildWeekRow([22, 23, 24, 25, 26, 27, 28]),
        _buildWeekRow([29, 30, 31, 0, 0, 0, 0]),
      ],
    );
  }

  Widget _buildWeekRow(List<int> days, {bool isPast = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceAround,
      children: days.map((day) {
        if (day == 0) {
          return const SizedBox(width: 38, height: 38);
        }
        final isSelected = day >= _startDay && day <= _endDay;
        final isEndpoint = day == _startDay || day == _endDay;

        Color? bgColor;
        Color textColor = isPast ? AppColors.outlineVariant : AppColors.onSurface;

        if (isSelected) {
          if (isEndpoint) {
            bgColor = AppColors.primaryContainer;
            textColor = Colors.white;
          } else {
            bgColor = AppColors.primaryContainer.withValues(alpha: 0.15);
            textColor = AppColors.primary;
          }
        }

        return InkWell(
          onTap: isPast ? null : () => _onDaySelected(day),
          borderRadius: BorderRadius.circular(19),
          child: Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: bgColor,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                '$day',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  color: textColor,
                ),
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildCoinsBoosterPromo() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.saffronLight,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(
              color: AppColors.saffronDark,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.monetization_on_rounded,
                size: 20, color: Colors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Text(
                      'Extra BharatPerks Coins',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.saffronDark,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: const Text(
                        '+250 pts',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  'Unlocked for booking 2+ consecutive nights at neighborhood verified stays.',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRoomsAndGuestsSection() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: const [
              Text(
                'Rooms & Guests',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
              Text(
                'Max 4 guests / room',
                style: TextStyle(
                  fontSize: 11,
                  color: AppColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Row 1: Rooms
          _buildCounterRow(
            title: 'Rooms',
            subtitle: 'Minimum 1 room',
            count: _rooms,
            canDecrease: _rooms > 1,
            onDecrease: () => setState(() => _rooms--),
            onIncrease: () => setState(() => _rooms = (_rooms + 1).clamp(1, 5)),
          ),
          const Divider(height: 16),

          // Row 2: Adults
          _buildCounterRow(
            title: 'Adults',
            subtitle: 'Ages 18 or above',
            count: _adults,
            canDecrease: _adults > 1,
            onDecrease: () => setState(() => _adults--),
            onIncrease: () =>
                setState(() => _adults = (_adults + 1).clamp(1, 10)),
          ),
          const Divider(height: 16),

          // Row 3: Children
          _buildCounterRow(
            title: 'Children',
            subtitle: 'Ages 0–17',
            count: _children,
            canDecrease: _children > 0,
            onDecrease: () => setState(() => _children--),
            onIncrease: () =>
                setState(() => _children = (_children + 1).clamp(0, 6)),
          ),

          // Child Age Capsule Box (shown if children > 0)
          if (_children > 0) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: AppRadius.mdBorder,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: const [
                      Text(
                        'Child 1 age at check-out',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        'Primary Bed',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLowest,
                      borderRadius: AppRadius.mdBorder,
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          _childAge,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const Icon(Icons.expand_more_rounded,
                            size: 18, color: AppColors.outline),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: const [
                      Icon(Icons.info_outline_rounded,
                          size: 13, color: AppColors.onSurfaceVariant),
                      SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          'Required for accurate bed allotment & local tax tiers',
                          style: TextStyle(
                            fontSize: 10,
                            color: AppColors.onSurfaceVariant,
                          ),
                        ),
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
  }

  Widget _buildCounterRow({
    required String title,
    required String subtitle,
    required int count,
    required bool canDecrease,
    required VoidCallback onDecrease,
    required VoidCallback onIncrease,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 13,
              ),
            ),
            Text(
              subtitle,
              style: const TextStyle(
                fontSize: 11,
                color: AppColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
        Row(
          children: [
            IconButton.filledTonal(
              onPressed: canDecrease ? onDecrease : null,
              icon: const Icon(Icons.remove_rounded, size: 16),
              style: IconButton.styleFrom(
                backgroundColor: canDecrease
                    ? AppColors.surfaceContainerHigh
                    : AppColors.surfaceContainer,
                foregroundColor:
                    canDecrease ? AppColors.onSurface : AppColors.outlineVariant,
              ),
            ),
            SizedBox(
              width: 32,
              child: Text(
                '$count',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
              ),
            ),
            IconButton.filledTonal(
              onPressed: onIncrease,
              icon: const Icon(Icons.add_rounded, size: 16),
              style: IconButton.styleFrom(
                backgroundColor: AppColors.surfaceContainerHigh,
                foregroundColor: AppColors.onSurface,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildCancellationTile() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: const BoxDecoration(
              color: AppColors.surfaceContainer,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.event_available_rounded,
                size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                Text(
                  'Free cancellation available',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                  ),
                ),
                Text(
                  'Until 17 Oct, 11:59 PM IST',
                  style: TextStyle(
                    fontSize: 11,
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const Icon(Icons.verified_rounded, size: 20, color: AppColors.outline),
        ],
      ),
    );
  }

  Widget _buildStickyBottomBar(
      BuildContext context, String summaryString, int nights) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.screenMargin,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'TOTAL SELECTION',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: AppColors.onSurfaceVariant,
                        letterSpacing: 0.5,
                      ),
                    ),
                    Text(
                      summaryString,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.saffronLight,
                  borderRadius: AppRadius.fullBorder,
                ),
                child: Text(
                  '$nights Nights',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.saffronDark,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton.icon(
              onPressed: () {
                if (context.canPop()) {
                  context.pop(summaryString);
                } else {
                  context.go('/hotel/results');
                }
              },
              icon: const Icon(Icons.done_all_rounded, size: 20),
              label: const Text('Apply Dates & Guests'),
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
