import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

/// Dedicated full-screen Digital Bills & Visiting History page.
/// Supports both:
/// - Overall user digital bills + visiting history (opened from ProfileScreen with `loadAllDigitalBills: true`)
/// - Business-specific visits & past bills (opened from a business Place Profile / CafeDiningSuite)
class VisitingHistoryScreen extends ConsumerStatefulWidget {
  final String title;
  final String? subtitle;
  final int totalVisits;
  final List<Map<String, dynamic>> businessVisits;
  final List<RecentVisit> recentVisits;
  final bool loadAllDigitalBills;

  const VisitingHistoryScreen({
    super.key,
    this.title = 'Visiting History & Digital Bills',
    this.subtitle,
    this.totalVisits = 0,
    this.businessVisits = const [],
    this.recentVisits = const [],
    this.loadAllDigitalBills = false,
  });

  @override
  ConsumerState<VisitingHistoryScreen> createState() => _VisitingHistoryScreenState();
}

class _VisitingHistoryScreenState extends ConsumerState<VisitingHistoryScreen> {
  bool _loading = false;
  List<Map<String, dynamic>> _apiBills = const [];
  List<Map<String, dynamic>> _apiVisits = const [];
  int _activeTab = 0; // 0 = Digital Bills, 1 = Visiting History

  @override
  void initState() {
    super.initState();
    if (widget.loadAllDigitalBills) {
      _fetchDigitalBills();
    }
  }

  Future<void> _fetchDigitalBills() async {
    final token = ref.read(sessionControllerProvider).asData?.value?.tokens.accessToken;
    if (token == null || token.isEmpty) return;

    setState(() => _loading = true);
    final dio = Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 2),
        receiveTimeout: const Duration(seconds: 5),
        headers: {
          'Authorization': 'Bearer $token',
          'Accept': 'application/json',
        },
      ),
    );

    final candidates = <String>[
      if (ApiClient.workingBaseUrl != null && ApiClient.workingBaseUrl!.isNotEmpty)
        ApiClient.workingBaseUrl!,
      ...AppEnvironment.candidateBaseUrls,
    ];
    final seen = <String>{};

    for (final base in candidates.where((u) => u.isNotEmpty && seen.add(u))) {
      try {
        final res = await dio.get<Map<String, dynamic>>('$base/customer/digital-bills');
        final data = res.data;
        if (data != null && mounted) {
          final bills = (data['bills'] as List? ?? const [])
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
          final visits = (data['visits'] as List? ?? const [])
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
          setState(() {
            _apiBills = bills;
            _apiVisits = visits;
            _loading = false;
          });
          return;
        }
      } catch (_) {}
    }

    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bgColor = isDark ? HeyLaneColors.night : HeyLaneColors.paper;
    final cardColor = isDark ? HeyLaneColors.nightSurface : HeyLaneColors.white;
    final borderColor = isDark ? const Color(0xFF1F3830) : HeyLaneColors.hairline;
    final textColor = isDark ? HeyLaneColors.paper : HeyLaneColors.ink;
    final mutedColor = isDark ? const Color(0xFF9EB3AA) : HeyLaneColors.ink3;

    final allBills = _apiBills.isNotEmpty ? _apiBills : widget.businessVisits;
    final allVisits = _apiVisits.isNotEmpty ? _apiVisits : widget.businessVisits;
    final effectiveVisitsCount = widget.totalVisits > 0
        ? widget.totalVisits
        : (allVisits.isNotEmpty ? allVisits.length : widget.recentVisits.length);

    return Scaffold(
      backgroundColor: bgColor,
      appBar: AppBar(
        backgroundColor: bgColor,
        elevation: 0,
        title: Text(widget.title, style: HeyLaneType.title2(color: textColor)),
        iconTheme: IconThemeData(color: textColor),
      ),
      body: RefreshIndicator(
        onRefresh: widget.loadAllDigitalBills ? _fetchDigitalBills : () async {},
        color: HeyLaneColors.emerald,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(
            HeyLaneSpacing.screenMargin,
            12,
            HeyLaneSpacing.screenMargin,
            40,
          ),
          children: [
            // Summary Banner
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF0F2C24), Color(0xFF173D32)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: HeyLaneRadius.borderL,
              ),
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: HeyLaneColors.gold.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.receipt_long_rounded, color: HeyLaneColors.gold, size: 24),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.tr("{0} Digital Bill{1} · {2} Visit{3}", {'0': allBills.length, '1': allBills.length == 1 ? '' : 's', '2': effectiveVisitsCount, '3': effectiveVisitsCount == 1 ? '' : 's'}),
                          style: HeyLaneType.title3(color: HeyLaneColors.white),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          widget.subtitle ??
                              context.tr('All your digital receipts, past bills, and store visits in one place.'),
                          style: HeyLaneType.caption(color: Colors.white.withValues(alpha: 0.8)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // Toggle tabs when loaded from Profile
            if (widget.loadAllDigitalBills) ...[
              Row(
                children: [
                  Expanded(
                    child: _buildTabChip(
                      label: context.tr("Digital Bills ({0})", {'0': allBills.length}),
                      selected: _activeTab == 0,
                      cardColor: cardColor,
                      borderColor: borderColor,
                      textColor: textColor,
                      onTap: () => setState(() => _activeTab = 0),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _buildTabChip(
                      label: context.tr("Visiting History ({0})", {'0': effectiveVisitsCount}),
                      selected: _activeTab == 1,
                      cardColor: cardColor,
                      borderColor: borderColor,
                      textColor: textColor,
                      onTap: () => setState(() => _activeTab = 1),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
            ],

            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 48),
                child: Center(
                  child: CircularProgressIndicator(color: HeyLaneColors.emerald),
                ),
              )
            else if (_activeTab == 0) ...[
              if (allBills.isEmpty)
                _buildEmptyCard(
                  icon: Icons.receipt_long_rounded,
                  title: context.tr('No digital bills yet'),
                  subtitle: context.tr('Your digital receipts from cafes, hotels, and stores will appear here automatically.'),
                  cardColor: cardColor,
                  borderColor: borderColor,
                  textColor: textColor,
                  mutedColor: mutedColor,
                )
              else
                ...allBills.map((b) => _buildBillCard(b, isDark, cardColor, borderColor, textColor, mutedColor)),
            ] else ...[
              if (allVisits.isEmpty && widget.recentVisits.isEmpty)
                _buildEmptyCard(
                  icon: Icons.history_rounded,
                  title: context.tr('No visits recorded yet'),
                  subtitle: context.tr('Place an order or scan the counter QR at any HeyLane partner to record your visits.'),
                  cardColor: cardColor,
                  borderColor: borderColor,
                  textColor: textColor,
                  mutedColor: mutedColor,
                )
              else if (allVisits.isNotEmpty)
                ...allVisits.map((v) => _buildBillCard(v, isDark, cardColor, borderColor, textColor, mutedColor))
              else
                ...widget.recentVisits.map((v) {
                  final dateStr = DateFormat('d MMM yyyy · h:mm a').format(v.occurredAt.toLocal());
                  return Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: cardColor,
                      borderRadius: HeyLaneRadius.borderM,
                      border: Border.all(color: borderColor),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 38,
                          height: 38,
                          decoration: const BoxDecoration(
                            color: HeyLaneColors.emeraldTint,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.storefront_rounded, size: 18, color: HeyLaneColors.emerald),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(v.businessName, style: HeyLaneType.label(color: textColor)),
                              const SizedBox(height: 2),
                              Text(v.summary, style: HeyLaneType.caption(color: mutedColor)),
                            ],
                          ),
                        ),
                        Text(dateStr, style: HeyLaneType.caption(color: mutedColor)),
                      ],
                    ),
                  );
                }),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildTabChip({
    required String label,
    required bool selected,
    required Color cardColor,
    required Color borderColor,
    required Color textColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 12),
        decoration: BoxDecoration(
          color: selected ? HeyLaneColors.emerald : cardColor,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: selected ? HeyLaneColors.emerald : borderColor),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: HeyLaneType.caption(color: selected ? Colors.white : textColor)
              .copyWith(fontWeight: FontWeight.w700),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ),
    );
  }

  Widget _buildEmptyCard({
    required IconData icon,
    required String title,
    required String subtitle,
    required Color cardColor,
    required Color borderColor,
    required Color textColor,
    required Color mutedColor,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 20),
      decoration: BoxDecoration(
        color: cardColor,
        borderRadius: HeyLaneRadius.borderL,
        border: Border.all(color: borderColor),
      ),
      child: Column(
        children: [
          Icon(icon, size: 42, color: mutedColor),
          const SizedBox(height: 12),
          Text(title, style: HeyLaneType.title3(color: textColor)),
          const SizedBox(height: 6),
          Text(subtitle, textAlign: TextAlign.center, style: HeyLaneType.bodyS(color: mutedColor)),
        ],
      ),
    );
  }

  Widget _buildBillCard(
    Map<String, dynamic> v,
    bool isDark,
    Color cardColor,
    Color borderColor,
    Color textColor,
    Color mutedColor,
  ) {
    final businessName = (v['businessName'] ?? '').toString().trim();
    final docNo = (v['docNo'] ?? v['billNo'] ?? context.tr('Digital Bill')).toString();
    final total = v['grandTotal'] ?? v['total'] ?? v['amount'] ?? 0;
    final taxTotal = v['taxTotal'];
    final status = (v['status'] ?? context.tr('PAID')).toString();
    final tableLabel = (v['tableLabel'] ?? v['tableCode'] ?? '').toString();
    final createdAtRaw = (v['createdAt'] ?? v['occurredAt'] ?? '').toString();
    final dt = DateTime.tryParse(createdAtRaw);
    final dateStr = dt != null
        ? DateFormat('d MMM yyyy · h:mm a').format(dt.toLocal())
        : createdAtRaw;
    final items = (v['items'] is List) ? (v['items'] as List) : const [];

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: cardColor,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: borderColor),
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
                    if (businessName.isNotEmpty)
                      Text(
                        businessName,
                        style: HeyLaneType.label(color: textColor).copyWith(fontWeight: FontWeight.w800),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    Row(
                      children: [
                        const Icon(Icons.check_circle_rounded, size: 14, color: HeyLaneColors.emerald),
                        const SizedBox(width: 5),
                        Text(docNo, style: HeyLaneType.caption(color: mutedColor).copyWith(fontWeight: FontWeight.w600)),
                        if (tableLabel.isNotEmpty) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emeraldTint,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              tableLabel,
                              style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '₹${total is num ? total.toStringAsFixed(0) : total}',
                    style: HeyLaneType.title3(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w800),
                  ),
                  Text(
                    status,
                    style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontSize: 10, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ],
          ),
          if (dateStr.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(dateStr, style: HeyLaneType.caption(color: mutedColor)),
          ],
          if (items.isNotEmpty) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 4,
              children: items.take(8).map((item) {
                final m = item is Map ? item : const {};
                final label = '${m['qty'] ?? m['quantity'] ?? 1}× ${m['name'] ?? m['itemName'] ?? context.tr('Item')}';
                return Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: isDark ? HeyLaneColors.night : HeyLaneColors.paper2,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(label, style: HeyLaneType.caption(color: textColor)),
                );
              }).toList(),
            ),
          ],
          if (taxTotal is num && taxTotal > 0) ...[
            const SizedBox(height: 6),
            Text(
              context.tr("Includes GST / Tax: ₹{0}", {'0': taxTotal.toStringAsFixed(2)}),
              style: HeyLaneType.caption(color: mutedColor).copyWith(fontSize: 11),
            ),
          ],
        ],
      ),
    );
  }
}
