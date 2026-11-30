import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/screens/visiting_history_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_qr_scanner_dialog.dart';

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

  // Active Dining Table State
  String? _activeTableCode;



  @override
  void initState() {
    super.initState();
    _loadMenu();
  }

  @override
  void didUpdateWidget(covariant CafeDiningSuite oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.businessId != widget.businessId || oldWidget.branchId != widget.branchId) {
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
      final tableName = bill['tableName'] as String? ?? (_activeTableCode ?? 'Dine-In Table');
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

  // Format table code for safe UI display (prevents long URLs from overflowing)
  String _formatTableDisplay(String? code) {
    if (code == null || code.trim().isEmpty) return 'Dine-In Table';
    final trimmed = code.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('heylane://')) {
      final uri = Uri.tryParse(trimmed);
      if (uri != null) {
        final q = uri.queryParameters;
        final t = q['table'] ?? q['tableNumber'] ?? q['tableCode'] ?? q['tableName'];
        if (t != null && t.isNotEmpty) {
          return RegExp(r'^\d+$').hasMatch(t) ? 'Table $t' : t;
        }
        final id = q['tableId'] ?? q['id'];
        if (id != null && id.isNotEmpty) {
          final shortId = id.length > 4 ? id.substring(0, 4).toUpperCase() : id.toUpperCase();
          return 'Table $shortId';
        }
      }
      return 'Dine-In Table';
    }
    if (RegExp(r'^\d+$').hasMatch(trimmed)) {
      return 'Table $trimmed';
    }
    return trimmed;
  }

  // Open dedicated full-screen category-wise menu & ordering page for the active table
  Future<void> _openDedicatedTableMenu({
    required String tableCode,
    String? tableId,
    String? scannedBusinessId,
    String? scannedBranchId,
  }) async {
    await Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute<void>(
        builder: (_) => TableMenuOrderingScreen(
          businessId: (scannedBusinessId != null && scannedBusinessId.isNotEmpty) ? scannedBusinessId : widget.businessId,
          branchId: (scannedBranchId != null && scannedBranchId.isNotEmpty) ? scannedBranchId : widget.branchId,
          businessName: widget.businessName,
          tableCode: tableCode,
          tableId: (tableId != null && tableId.isNotEmpty) ? tableId : null,
        ),
      ),
    );
    if (mounted) _loadMenu();
  }

  // Open Table QR Scanner Dialog -> navigate to full dedicated category-wise Menu & Ordering screen
  Future<void> _openTableScanner() async {
    final result = await TableQrScannerDialog.show(
      context,
      initialTableCode: _activeTableCode,
      onTableSelected: (code, id) {
        if (mounted) {
          setState(() {
            _activeTableCode = code;
          });
        }
      },
    );
    if (result == null || !mounted) return;
    final code = result['tableCode']?.trim() ?? '';
    final id = result['tableId']?.trim();
    if (code.isEmpty) return;
    await _openDedicatedTableMenu(
      tableCode: code,
      tableId: id,
      scannedBusinessId: result['businessId'],
      scannedBranchId: result['branchId'],
    );
  }

  // Quick Manual Table Number Dialog
  void _openManualTableDialog() {
    final controller = TextEditingController(text: _activeTableCode ?? '');
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HeyLaneColors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: const BoxDecoration(
                color: Color(0xFFF0FDF4),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.table_restaurant_outlined, color: HeyLaneColors.emerald, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text('Enter Table Number', style: HeyLaneType.title3(color: HeyLaneColors.ink)),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Enter your table number or code to unlock the menu:', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
            const SizedBox(height: 14),
            Container(
              height: 48,
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: HeyLaneRadius.borderM,
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.centerLeft,
              child: TextField(
                controller: controller,
                autofocus: true,
                style: HeyLaneType.body(color: HeyLaneColors.ink),
                decoration: const InputDecoration(
                  hintText: 'e.g. 1, 2, or Table 4',
                  hintStyle: TextStyle(color: HeyLaneColors.ink4),
                  border: InputBorder.none,
                  isDense: true,
                ),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text('Cancel', style: HeyLaneType.label(color: HeyLaneColors.ink3)),
          ),
          HeyLaneButton.primary(
            label: 'Unlock Menu',
            fullWidth: false,
            onPressed: () {
              final text = controller.text.trim();
              if (text.isNotEmpty) {
                final formatted = RegExp(r'^\d+$').hasMatch(text) ? 'Table $text' : text;
                setState(() {
                  _activeTableCode = formatted;
                });
                Navigator.of(ctx).pop();
                _openDedicatedTableMenu(tableCode: formatted);
              }
            },
          ),
        ],
      ),
    );
  }

  // Order Review & Checkout Modal
  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: _menuFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Padding(
            padding: EdgeInsets.all(32),
            child: Center(
              child: CircularProgressIndicator(color: HeyLaneColors.emerald),
            ),
          );
        }

        final data = snapshot.data ?? <String, dynamic>{};
        final visits = (data['visitingHistory'] as List?)?.cast<Map<String, dynamic>>() ?? [];
        final totalVisits = data['totalVisits'] as int? ?? visits.length;

        final isTableUnlocked = _activeTableCode != null;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Show table status only after scanning; the card below is the
            // single scan entry point while the menu is locked.
            if (isTableUnlocked) ...[
              _buildTableQrBanner(),
              const SizedBox(height: 16),
            ],

            if (!isTableUnlocked) _buildLockedMenuPromptCard(),
            const SizedBox(height: 24),
            if (widget.reviewSection != null) widget.reviewSection!,
            _buildVisitingHistorySection(context, data, visits, totalVisits),
            const SizedBox(height: 24),

          ],
        );
      },
    );
  }

  // Locked Menu Prompt Card (Shown when table QR is not yet scanned)
  Widget _buildLockedMenuPromptCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      decoration: BoxDecoration(
        color: HeyLaneColors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 68,
            height: 68,
            decoration: BoxDecoration(
              color: const Color(0xFFF0FDF4),
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFFBBF7D0), width: 2),
            ),
            child: const Center(
              child: Icon(
                Icons.qr_code_scanner_rounded,
                size: 34,
                color: HeyLaneColors.emerald,
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Scan Table QR to View Menu',
            textAlign: TextAlign.center,
            style: HeyLaneType.title2(color: HeyLaneColors.ink).copyWith(fontSize: 18),
          ),
          const SizedBox(height: 6),
          Text(
            'Please scan your table QR stand or enter your table number to unlock the live menu and order to your seat.',
            textAlign: TextAlign.center,
            style: HeyLaneType.body(color: HeyLaneColors.ink3).copyWith(fontSize: 13, height: 1.4),
          ),
          const SizedBox(height: 20),
          // Action 1: Scan Table QR
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _openTableScanner,
            child: Container(
              height: 50,
              width: double.infinity,
              decoration: BoxDecoration(
                color: HeyLaneColors.emerald,
                borderRadius: HeyLaneRadius.borderFull,
                boxShadow: [
                  BoxShadow(
                    color: HeyLaneColors.emerald.withValues(alpha: 0.28),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.qr_code_scanner, color: Colors.white, size: 20),
                  SizedBox(width: 8),
                  Text(
                    'Scan Table QR Code',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          // Action 2: Enter Table Number
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _openManualTableDialog,
            child: Container(
              height: 44,
              width: double.infinity,
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: HeyLaneRadius.borderFull,
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.table_restaurant_outlined, color: HeyLaneColors.ink, size: 18),
                  SizedBox(width: 8),
                  Text(
                    'Enter Table Number Manually',
                    style: TextStyle(
                      color: HeyLaneColors.ink,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ),

        ],
      ),
    );
  }

  // 1. Table QR Banner
  Widget _buildTableQrBanner() {
    final isTableSet = _activeTableCode != null;

    return Container(
      decoration: BoxDecoration(
        color: isTableSet ? const Color(0xFFF0FDF4) : const Color(0xFFFAF5EF),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isTableSet ? const Color(0xFFBBF7D0) : const Color(0xFFE5D5C5),
          width: 1.2,
        ),
      ),
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: isTableSet ? HeyLaneColors.emerald : HeyLaneColors.goldTint,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Center(
              child: Icon(
                isTableSet ? Icons.table_restaurant : Icons.qr_code_scanner,
                color: isTableSet ? Colors.white : HeyLaneColors.goldInk,
                size: 24,
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        isTableSet ? 'Active Table: ${_formatTableDisplay(_activeTableCode)}' : 'Scan Table QR to Order',
                        style: HeyLaneType.title3(color: HeyLaneColors.ink),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (isTableSet) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.openGreen,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text('READY', style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold)),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  isTableSet
                      ? 'Orders will be delivered directly to your table.'
                      : 'Sitting at a table? Scan the QR code to order to your seat.',
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: _openTableScanner,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: isTableSet ? HeyLaneColors.white : HeyLaneColors.night,
                borderRadius: HeyLaneRadius.borderFull,
                border: isTableSet ? Border.all(color: HeyLaneColors.hairline) : null,
              ),
              child: Text(
                isTableSet ? 'Change' : 'Scan QR',
                style: HeyLaneType.caption(
                  color: isTableSet ? HeyLaneColors.ink : Colors.white,
                ).copyWith(fontWeight: FontWeight.bold),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // 2. Visiting History & Past Bills Section
  Widget _buildVisitingHistorySection(
    BuildContext context, Map<String, dynamic> cafeData,
    List<Map<String, dynamic>> visits, int totalVisits,
  ) => Material(
    color: HeyLaneColors.white,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18),
      side: const BorderSide(color: HeyLaneColors.hairline)),
    child: InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: () => showModalBottomSheet<void>(
        context: context,
        useRootNavigator: true,
        isScrollControlled: true,
        useSafeArea: true,
        backgroundColor: HeyLaneColors.paper,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
        builder: (sheetContext) => FractionallySizedBox(heightFactor: 0.85,
          child: Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(20, 12, 8, 0), child: Row(children: [
              Expanded(child: Text('Visiting History', style: HeyLaneType.title2())),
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
          Text('Visiting History', style: HeyLaneType.title3()),
          const SizedBox(height: 4),
          Text('View your visits and bills', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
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
        color: HeyLaneColors.white,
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
                              style: HeyLaneType.title3(color: HeyLaneColors.ink),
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
                        style: HeyLaneType.caption(color: HeyLaneColors.ink3),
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
            const Divider(height: 1, thickness: 1, color: HeyLaneColors.hairline),
            if (visits.isEmpty)
              Padding(
                padding: const EdgeInsets.all(20),
                child: Center(
                  child: Text(
                    'No past bills found for this café yet.\nWhen you place an order, your official tax receipt will appear here for one-click PDF download.',
                    textAlign: TextAlign.center,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink3),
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
                              style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 13),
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
                          style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                        ),
                        if (items.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Text(
                            items.map((i) => '${i['name']} × ${i['qty'] ?? i['quantity'] ?? 1}').join(', '),
                            style: HeyLaneType.caption(color: HeyLaneColors.ink2),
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
                              style: HeyLaneType.label(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w800, fontSize: 14),
                            ),
                            GestureDetector(
                              onTap: () => _downloadBillPdf(context, cafeData, v),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(
                                  color: HeyLaneColors.white,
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
