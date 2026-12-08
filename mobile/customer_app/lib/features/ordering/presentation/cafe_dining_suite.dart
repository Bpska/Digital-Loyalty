import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/screens/visiting_history_screen.dart';

/// CafeDiningSuite: Full interactive Cafe & Dining experience
/// - Table QR Scanner & Dine-in seat detection
/// - Opens the dedicated table menu and checkout after table selection
/// - Visiting & order history with one-tap official PDF bill download
class CafeDiningSuite extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final String? branchName;
  final String? address;
  final String? phone;
  final Widget? reviewSection;

  const CafeDiningSuite({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    this.branchName,
    this.address,
    this.phone,
    this.reviewSection,
  });

  @override
  ConsumerState<CafeDiningSuite> createState() => _CafeDiningSuiteState();
}

class _CafeDiningSuiteState extends ConsumerState<CafeDiningSuite> {
  Future<Map<String, dynamic>>? _menuFuture;
  CancelToken? _cancelToken;

  @override
  void initState() {
    super.initState();
    _loadMenu();
  }

  @override
  void didUpdateWidget(covariant CafeDiningSuite oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.businessId != widget.businessId ||
        oldWidget.branchId != widget.branchId) {
      _loadMenu();
    }
  }

  @override
  void dispose() {
    _cancelToken?.cancel();
    super.dispose();
  }

  void _loadMenu() {
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    final api = ref.read(diningApiProvider);

    _menuFuture = api.dio
        .get<Map<String, dynamic>>(
          '/customer/dining/businesses/${widget.businessId}/menu',
          queryParameters: {
            if (widget.branchId != null) 'branchId': widget.branchId,
          },
          cancelToken: _cancelToken,
        )
        .then((res) => res.data ?? <String, dynamic>{});
  }

  Future<void> _downloadBillPdf(
    BuildContext context,
    Map<String, dynamic> cafeData,
    Map<String, dynamic> bill,
  ) async {
    try {
      final pdf = pw.Document();
      final items = (bill['items'] as List?)?.cast<Map<String, dynamic>>() ?? [];
      final businessName = (cafeData['businessName'] as String? ?? widget.businessName).toUpperCase();
      final branchName = cafeData['branchName'] as String? ?? widget.branchName ?? '';
      final address = cafeData['address'] as String? ?? widget.address ?? '';
      final phone = cafeData['phone'] as String? ?? widget.phone ?? '';
      final invoiceNo = bill['invoiceNo'] as String? ?? 'INV-CAFE';
      final date = bill['date'] as String? ?? '';
      final time = bill['time'] as String? ?? '';
      final tableName = bill['tableName'] as String? ?? 'Dine-In Table';
      final customerName = bill['customerName'] as String? ?? 'Valued Customer';
      final customerPhone = bill['customerPhone'] as String? ?? '';
      final grandTotal = (bill['grandTotal'] as num?)?.toDouble() ?? 0.0;
      final subtotal = (bill['subtotal'] as num?)?.toDouble() ?? grandTotal;
      final tax = (bill['tax'] as num?)?.toDouble() ?? 0.0;

      pdf.addPage(
        pw.Page(
          pageFormat: PdfPageFormat.roll80,
          margin: const pw.EdgeInsets.all(12),
          build: (pw.Context ctx) {
            return pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.center,
              children: [
                pw.Text(businessName, style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 13)),
                pw.SizedBox(height: 2),
                pw.Text('OFFICIAL TAX INVOICE', style: const pw.TextStyle(fontSize: 8)),
                if (branchName.isNotEmpty) pw.Text(branchName, style: const pw.TextStyle(fontSize: 7)),
                if (address.isNotEmpty)
                  pw.Text(address, style: const pw.TextStyle(fontSize: 7), textAlign: pw.TextAlign.center),
                if (phone.isNotEmpty) pw.Text('Phone: $phone', style: const pw.TextStyle(fontSize: 7)),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Text('Invoice: $invoiceNo', style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold)),
                    pw.Text(tableName, style: const pw.TextStyle(fontSize: 8)),
                  ],
                ),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Text('Date: $date $time', style: const pw.TextStyle(fontSize: 7)),
                    pw.Text('PAID (SUCCESS)', style: pw.TextStyle(fontSize: 7, fontWeight: pw.FontWeight.bold)),
                  ],
                ),
                if (customerName.isNotEmpty && customerName != 'Walk-in Guest') ...[
                  pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Text('Customer: $customerName', style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold)),
                      if (customerPhone.isNotEmpty) pw.Text(customerPhone, style: const pw.TextStyle(fontSize: 7)),
                    ],
                  ),
                ],
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Expanded(flex: 3, child: pw.Text('Item', style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold))),
                    pw.Expanded(flex: 1, child: pw.Text('Qty', textAlign: pw.TextAlign.center, style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold))),
                    pw.Expanded(flex: 2, child: pw.Text('Price', textAlign: pw.TextAlign.right, style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold))),
                  ],
                ),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed),
                ...items.map((it) {
                  final name = it['name'] as String? ?? 'Item';
                  final qty = it['qty'] ?? it['quantity'] ?? 1;
                  final price = (it['lineTotal'] ?? it['price'] as num?)?.toDouble() ?? 0.0;
                  return pw.Padding(
                    padding: const pw.EdgeInsets.symmetric(vertical: 1.5),
                    child: pw.Row(
                      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                      children: [
                        pw.Expanded(flex: 3, child: pw.Text(name, style: const pw.TextStyle(fontSize: 7.5))),
                        pw.Expanded(flex: 1, child: pw.Text('$qty', textAlign: pw.TextAlign.center, style: const pw.TextStyle(fontSize: 7.5))),
                        pw.Expanded(flex: 2, child: pw.Text('Rs. ${price.toStringAsFixed(2)}', textAlign: pw.TextAlign.right, style: const pw.TextStyle(fontSize: 7.5))),
                      ],
                    ),
                  );
                }),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed),
                pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [
                  pw.Text('Subtotal:', style: const pw.TextStyle(fontSize: 7.5)),
                  pw.Text('Rs. ${subtotal.toStringAsFixed(2)}', style: const pw.TextStyle(fontSize: 7.5)),
                ]),
                if (tax > 0)
                  pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [
                    pw.Text('GST Tax:', style: const pw.TextStyle(fontSize: 7.5)),
                    pw.Text('Rs. ${tax.toStringAsFixed(2)}', style: const pw.TextStyle(fontSize: 7.5)),
                  ]),
                pw.SizedBox(height: 2),
                pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [
                  pw.Text('GRAND TOTAL:', style: pw.TextStyle(fontSize: 9.5, fontWeight: pw.FontWeight.bold)),
                  pw.Text('Rs. ${grandTotal.toStringAsFixed(2)}', style: pw.TextStyle(fontSize: 9.5, fontWeight: pw.FontWeight.bold)),
                ]),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed),
                pw.SizedBox(height: 3),
                pw.Text('Thank you for visiting ${widget.businessName}!', style: const pw.TextStyle(fontSize: 7)),
                pw.Text('Please visit again', style: const pw.TextStyle(fontSize: 7)),
              ],
            );
          },
        ),
      );

      await Printing.layoutPdf(
        onLayout: (PdfPageFormat format) async => pdf.save(),
        name: 'Bill_$invoiceNo.pdf',
      );
    } catch (e) {
      if (!mounted || !context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not generate bill PDF: $e')),
      );
    }
  }

  void _openMenu({required bool order, String? branchId}) {
    TableMenuOrderingScreen.open(
      context,
      ref,
      businessId: widget.businessId,
      branchId: widget.branchId ?? branchId,
      businessName: widget.businessName,
      order: order,
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: _menuFuture,
      builder: (context, snapshot) {
        final data = snapshot.data ?? <String, dynamic>{};
        final items =
            ((data['items'] as List?)?.whereType<Map>() ?? const <Map>[])
                .toList();
        final branchId = data['branchId']?.toString();
        final recommendedItems = items.take(20).toList();
        final menuPreviewItems = items.take(5).toList();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (snapshot.connectionState == ConnectionState.waiting)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (snapshot.hasError)
              const Text('Could not load the menu. Try opening it again.')
            else if (items.isEmpty)
              const Text('No menu items available yet.')
            else ...[
              // 1. Recommended Items (up to 20 side-scrolling photos)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Recommended',
                    style: HeyLaneType.title2(color: context.heyLane.text),
                  ),
                  Text(
                    '${recommendedItems.length} items',
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 168,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: recommendedItems.length,
                  itemBuilder: (context, idx) {
                    final item = recommendedItems[idx];
                    final imgUrl =
                        (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                            .toString()
                            .trim();
                    final name = item['name']?.toString() ?? '';
                    final price = item['price'];
                    return GestureDetector(
                      onTap: () => _openMenu(order: false, branchId: branchId),
                      child: Container(
                        width: 132,
                        margin: EdgeInsets.only(
                          right: idx == recommendedItems.length - 1 ? 0 : 12,
                        ),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: imgUrl.isNotEmpty
                                  ? HeyLaneNetworkImage(
                                      url: imgUrl,
                                      width: double.infinity,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      width: double.infinity,
                                      color: context.heyLane.surfaceMuted,
                                      alignment: Alignment.center,
                                      child: Icon(
                                        Icons.restaurant_menu_rounded,
                                        size: 26,
                                        color: context.heyLane.muted,
                                      ),
                                    ),
                            ),
                            Padding(
                              padding: const EdgeInsets.fromLTRB(9, 7, 9, 8),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.caption(color: context.heyLane.text)
                                        .copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  if (price is num) ...[
                                    const SizedBox(height: 2),
                                    Text(
                                      '₹${price.toStringAsFixed(0)}',
                                      style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                          .copyWith(fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 24),

              // 2. Menu (5 items side-by-side + 2 bottom buttons)
              Text('Menu', style: HeyLaneType.title2(color: context.heyLane.text)),
              const SizedBox(height: 12),
              SizedBox(
                height: 158,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: menuPreviewItems.length,
                  itemBuilder: (context, idx) {
                    final item = menuPreviewItems[idx];
                    final imgUrl =
                        (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                            .toString()
                            .trim();
                    final name = item['name']?.toString() ?? '';
                    final cat = item['categoryName']?.toString() ?? '';
                    final price = item['price'];
                    return GestureDetector(
                      onTap: () => _openMenu(order: false, branchId: branchId),
                      child: Container(
                        width: 146,
                        margin: EdgeInsets.only(
                          right: idx == menuPreviewItems.length - 1 ? 0 : 12,
                        ),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: imgUrl.isNotEmpty
                                  ? HeyLaneNetworkImage(
                                      url: imgUrl,
                                      width: double.infinity,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      width: double.infinity,
                                      color: context.heyLane.surfaceMuted,
                                      alignment: Alignment.center,
                                      child: Icon(
                                        Icons.restaurant_menu_rounded,
                                        size: 26,
                                        color: context.heyLane.muted,
                                      ),
                                    ),
                            ),
                            Padding(
                              padding: const EdgeInsets.fromLTRB(10, 7, 10, 9),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.label(color: context.heyLane.text),
                                  ),
                                  const SizedBox(height: 2),
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          cat,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: HeyLaneType.caption(color: context.heyLane.muted),
                                        ),
                                      ),
                                      if (price is num)
                                        Text(
                                          '₹${price.toStringAsFixed(0)}',
                                          style: HeyLaneType.label(color: HeyLaneColors.emerald),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 50,
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: context.heyLane.text,
                          side: BorderSide(color: context.heyLane.border),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => _openMenu(order: false, branchId: branchId),
                        child: const Text(
                          'View All Menu',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: SizedBox(
                      height: 50,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: HeyLaneColors.emerald,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => _openMenu(order: true, branchId: branchId),
                        child: const Text(
                          'Order',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 24),
            if (widget.reviewSection != null) widget.reviewSection!,
            const SizedBox(height: 24),
          ],
        );
      },
    );
  }

  Widget _buildVisitingHistorySection(
    BuildContext context, Map<String, dynamic> cafeData,
    List<Map<String, dynamic>> visits, int totalVisits,
  ) => Material(
    color: context.heyLane.surface,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18),
      side: BorderSide(color: context.heyLane.border)),
    child: InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: () => showModalBottomSheet<void>(
        context: context,
        useRootNavigator: true,
        isScrollControlled: true,
        useSafeArea: true,
        backgroundColor: context.heyLane.background,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
        builder: (sheetContext) => FractionallySizedBox(heightFactor: 0.85,
          child: Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(20, 12, 8, 0), child: Row(children: [
              Expanded(child: Text('Visiting History', style: HeyLaneType.title2(color: context.heyLane.text))),
              IconButton(tooltip: 'Close', onPressed: () => Navigator.pop(sheetContext), icon: const Icon(Icons.close)),
            ])),
            Expanded(child: SingleChildScrollView(padding: const EdgeInsets.all(16),
              child: _buildBillHistoryContent(sheetContext, cafeData, visits, totalVisits))),
          ])),
      ),
      child: Padding(padding: const EdgeInsets.all(18), child: Row(children: [
        Container(padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: const Color(0xFFF3E8FF),
            borderRadius: BorderRadius.circular(12)),
          child: const Icon(Icons.receipt_long_outlined, color: Color(0xFF7E22CE))),
        const SizedBox(width: 14),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Visiting History', style: HeyLaneType.title3(color: context.heyLane.text)),
          const SizedBox(height: 4),
          Text('View your visits and bills', style: HeyLaneType.caption(color: context.heyLane.muted)),
        ])),
        const Icon(Icons.chevron_right_rounded, color: HeyLaneColors.emerald),
      ])),
    ),
  );

  Widget _buildBillHistoryContent(
    BuildContext context,
    Map<String, dynamic> cafeData,
    List<Map<String, dynamic>> visits,
    int totalVisits,
  ) {
    return Container(
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Header
          Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3E8FF),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Center(
                    child: Icon(Icons.receipt_long, color: Color(0xFF7E22CE), size: 20),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              'Visiting History',
                              style: HeyLaneType.title3(color: context.heyLane.text),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xFF7E22CE),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '$totalVisits Visit${totalVisits == 1 ? '' : 's'}',
                              style: const TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        totalVisits > 0
                            ? 'You have visited this café $totalVisits time${totalVisits == 1 ? '' : 's'}'
                            : 'Past visits and settled bills appear here',
                        style: HeyLaneType.caption(color: context.heyLane.muted),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                GestureDetector(
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => VisitingHistoryScreen(
                          title: '${widget.businessName} · Visits',
                          subtitle: totalVisits > 0
                              ? 'You have visited ${widget.businessName} $totalVisits time${totalVisits == 1 ? '' : 's'}'
                              : 'Your past visits and bills at ${widget.businessName}',
                          totalVisits: totalVisits,
                          businessVisits: visits,
                        ),
                      ),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF3E8FF),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'View (${visits.length})',
                          style: const TextStyle(
                            color: Color(0xFF7E22CE),
                            fontWeight: FontWeight.bold,
                            fontSize: 11,
                          ),
                        ),
                        const SizedBox(width: 2),
                        const Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: Color(0xFF7E22CE),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          ...[
            Divider(height: 1, thickness: 1, color: context.heyLane.border),
            if (visits.isEmpty)
              Padding(
                padding: const EdgeInsets.all(20),
                child: Center(
                  child: Text(
                    'No past bills found for this café yet.\nWhen you place an order, your official tax receipt will appear here for one-click PDF download.',
                    textAlign: TextAlign.center,
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  ),
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: const EdgeInsets.all(12),
                itemCount: visits.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (context, index) {
                  final v = visits[index];
                  final items = (v['items'] as List?)?.cast<Map<String, dynamic>>() ?? [];
                  final grandTotal = (v['grandTotal'] as num?)?.toDouble() ?? 0.0;
                  final invoiceNo = v['invoiceNo'] as String? ?? 'INV';
                  final date = v['date'] as String? ?? '';
                  final time = v['time'] as String? ?? '';
                  final tableName = v['tableName'] as String? ?? 'Dine-In';

                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Visit #${v['visitNumber'] ?? (visits.length - index)} • $date $time',
                              style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 13),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                              decoration: BoxDecoration(
                                color: const Color(0xFFDCFCE7),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: const Color(0xFF86EFAC)),
                              ),
                              child: const Text(
                                'PAID',
                                style: TextStyle(color: Color(0xFF15803D), fontSize: 9.5, fontWeight: FontWeight.bold),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Table: $tableName · Bill: $invoiceNo',
                          style: HeyLaneType.caption(color: context.heyLane.muted),
                        ),
                        if (items.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Text(
                            items.map((i) => '${i['name']} × ${i['qty'] ?? i['quantity'] ?? 1}').join(', '),
                            style: HeyLaneType.caption(color: context.heyLane.secondaryText),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total: ₹${grandTotal.toStringAsFixed(2)}',
                              style: HeyLaneType.label(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w800, fontSize: 14),
                            ),
                            GestureDetector(
                              onTap: () => _downloadBillPdf(context, cafeData, v),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(
                                  color: context.heyLane.surface,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: const Color(0xFF7E22CE)),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: const [
                                    Icon(Icons.download, color: Color(0xFF7E22CE), size: 14),
                                    SizedBox(width: 4),
                                    Text(
                                      'Download Bill (PDF)',
                                      style: TextStyle(
                                        color: Color(0xFF7E22CE),
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              ),
          ],
        ],
      ),
    );
  }

  // 3. Menu Header & Category filter pills
}
