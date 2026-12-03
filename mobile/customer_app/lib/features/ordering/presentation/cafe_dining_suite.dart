import 'package:scanloyal_customer/features/bookings/bookings_providers.dart' as home_activity;
import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/screens/visiting_history_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_qr_scanner_dialog.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/product_switch_widgets.dart';

/// CafeDiningSuite: Full interactive Cafe & Dining experience
/// - Live menu items with availability & category filters
/// - Table QR Scanner & Dine-in seat detection
/// - In-app cart & order placement to kitchen
/// - Visiting & order history with one-tap official PDF bill download
class CafeDiningSuite extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final String? branchName;
  final String? address;
  final String? phone;

  const CafeDiningSuite({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    this.branchName,
    this.address,
    this.phone,
  });

  @override
  ConsumerState<CafeDiningSuite> createState() => _CafeDiningSuiteState();
}

class _CafeDiningSuiteState extends ConsumerState<CafeDiningSuite> {
  Future<Map<String, dynamic>>? _menuFuture;
  CancelToken? _cancelToken;

  // Active Dining Table State
  String? _activeTableCode;
  String? _activeTableId;

  // Cart: item.id -> quantity
  final Map<String, int> _cart = {};

  // Category filter
  String _selectedCategory = 'All';
  String _searchQuery = '';

  // Visiting history toggle
  bool _showVisitingHistory = true;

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

  // Generate and download/print PDF Bill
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
            _activeTableId = id;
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
                  _activeTableId = null;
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
  void _openCheckoutSheet(Map<String, dynamic> data, List<Map<String, dynamic>> menuItems) {
    final selectedItems = <Map<String, dynamic>>[];
    double subtotal = 0;

    for (final item in menuItems) {
      final itemId = item['id'] as String;
      final qty = _cart[itemId] ?? 0;
      if (qty > 0) {
        final price = (item['price'] as num?)?.toDouble() ?? 0.0;
        final total = price * qty;
        subtotal += total;
        selectedItems.add({
          'variantId': item['variantId'] ?? item['id'],
          'name': item['name'],
          'price': price,
          'quantity': qty,
          'lineTotal': total,
        });
      }
    }

    if (selectedItems.isEmpty) return;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        bool isSubmitting = false;
        String? submitError;

        return StatefulBuilder(
          builder: (context, setModalState) {
            return Container(
              height: MediaQuery.of(context).size.height * 0.75,
              decoration: const BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              ),
              child: Column(
                children: [
                  // Modal Header
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Review Dine-in Order', style: HeyLaneType.title2(color: HeyLaneColors.ink)),
                            const SizedBox(height: 2),
                            Text(
                              _activeTableCode != null
                                  ? 'Delivering to ${_formatTableDisplay(_activeTableCode)}'
                                  : 'No table selected',
                              style: HeyLaneType.caption(
                                color: _activeTableCode != null ? HeyLaneColors.emerald : HeyLaneColors.gold,
                              ).copyWith(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                        GestureDetector(
                          onTap: () => Navigator.of(context).pop(),
                          child: Container(
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.white,
                              shape: BoxShape.circle,
                              border: Border.all(color: HeyLaneColors.hairline),
                            ),
                            child: const Icon(Icons.close, size: 20, color: HeyLaneColors.ink),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Table selector prompt if not set
                  if (_activeTableCode == null)
                    Container(
                      margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: HeyLaneColors.goldTint,
                        borderRadius: HeyLaneRadius.borderM,
                        border: Border.all(color: HeyLaneColors.gold),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.qr_code_scanner, color: HeyLaneColors.goldInk, size: 22),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Please scan or select your table', style: HeyLaneType.label(color: HeyLaneColors.ink)),
                                Text('Required so the kitchen knows where to serve your order', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                              ],
                            ),
                          ),
                          GestureDetector(
                            onTap: () {
                              Navigator.of(context).pop();
                              _openTableScanner();
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: HeyLaneColors.night,
                                borderRadius: HeyLaneRadius.borderS,
                              ),
                              child: Text('Scan Table', style: HeyLaneType.caption(color: Colors.white).copyWith(fontWeight: FontWeight.bold)),
                            ),
                          ),
                        ],
                      ),
                    ),

                  // Item list
                  Expanded(
                    child: ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                      itemCount: selectedItems.length,
                      separatorBuilder: (_, __) => const Divider(height: 1, color: HeyLaneColors.hairline),
                      itemBuilder: (context, idx) {
                        final it = selectedItems[idx];
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(it['name'] as String, style: HeyLaneType.label(color: HeyLaneColors.ink)),
                                    const SizedBox(height: 2),
                                    Text('₹${(it['price'] as double).toStringAsFixed(2)} each', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                                  ],
                                ),
                              ),
                              Text('× ${it['quantity']}', style: HeyLaneType.label(color: HeyLaneColors.ink2)),
                              const SizedBox(width: 16),
                              Text(
                                '₹${(it['lineTotal'] as double).toStringAsFixed(2)}',
                                style: HeyLaneType.label(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),

                  // Order Summary calculation
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.white,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.05),
                          blurRadius: 10,
                          offset: const Offset(0, -4),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('Subtotal', style: HeyLaneType.body(color: HeyLaneColors.ink3)),
                            Text('₹${subtotal.toStringAsFixed(2)}', style: HeyLaneType.body(color: HeyLaneColors.ink)),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('Estimated Tax (GST)', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                            Text('₹${(subtotal * 0.05).toStringAsFixed(2)}', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                          ],
                        ),
                        const Divider(height: 16, color: HeyLaneColors.hairline),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('Grand Total', style: HeyLaneType.title3(color: HeyLaneColors.ink)),
                            Text(
                              '₹${(subtotal * 1.05).toStringAsFixed(2)}',
                              style: HeyLaneType.title2(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w800),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),

                        if (submitError != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Text(
                              submitError!,
                              style: HeyLaneType.caption(color: Colors.red),
                              textAlign: TextAlign.center,
                            ),
                          ),

                        // Confirm & Place Order button
                        GestureDetector(
                          onTap: isSubmitting
                              ? null
                              : () async {
                                  if (_activeTableCode == null) {
                                    setModalState(() => submitError = 'Please scan or set your table first');
                                    return;
                                  }

                                  setModalState(() {
                                    isSubmitting = true;
                                    submitError = null;
                                  });

                                  try {
                                    final api = ref.read(diningApiProvider);
                                    final key = const Uuid().v4();

                                    final payload = {
                                      'businessId': widget.businessId,
                                      'branchId': data['branchId'] ?? widget.branchId,
                                      'table': _activeTableCode,
                                      if (_activeTableId != null) 'tableId': _activeTableId,
                                      'items': selectedItems.map((i) => {
                                        'variantId': i['variantId'],
                                        'quantity': i['quantity'],
                                      }).toList(),
                                    };

                                    final res = await api.dio.post<Map<String, dynamic>>(
                                      '/customer/dining/orders',
                                      data: payload,
                                      options: Options(headers: {'idempotency-key': key}),
                                    );

                                    if (mounted) {
                                      ref.invalidate(home_activity.customerBookingsProvider);
                                      ref.invalidate(home_activity.customerOffersProvider);
                                    }
                                    final orderId = res.data?['id'] as String? ?? 'ORD-${key.substring(0, 6)}';

                                    if (mounted) {
                                      setState(() {
                                        _cart.clear();
                                      });
                                    }
                                    if (context.mounted) {
                                      Navigator.of(context).pop();
                                    }

                                    // Refresh menu & history
                                    _loadMenu();

                                    // Show success dialog
                                    if (mounted) {
                                      _showOrderPlacedDialog(orderId, _activeTableCode!);
                                    }
                                  } catch (e) {
                                    setModalState(() {
                                      isSubmitting = false;
                                      submitError = 'Could not place order: $e';
                                    });
                                  }
                                },
                          child: Container(
                            height: 52,
                            decoration: BoxDecoration(
                              color: isSubmitting ? HeyLaneColors.ink4 : HeyLaneColors.emerald,
                              borderRadius: HeyLaneRadius.borderFull,
                            ),
                            child: Center(
                              child: isSubmitting
                                  ? const SizedBox(
                                      width: 22,
                                      height: 22,
                                      child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                                    )
                                  : Row(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        const HeyLaneIcon(HeyLaneIconName.catCafe, size: 20, color: Colors.white),
                                        const SizedBox(width: 8),
                                        Text('Confirm Order', style: HeyLaneType.label(color: Colors.white).copyWith(fontSize: 16, fontWeight: FontWeight.bold)),
                                      ],
                                    ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _showOrderPlacedDialog(String orderId, String table) {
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
                color: Color(0xFFE8F5E9),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.check_circle, color: HeyLaneColors.emerald, size: 28),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text('Order Placed!', style: HeyLaneType.title3(color: HeyLaneColors.ink)),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Your order has been sent to the kitchen for $table.', style: HeyLaneType.body(color: HeyLaneColors.ink2)),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: HeyLaneRadius.borderM,
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Order Ref: $orderId', style: HeyLaneType.caption(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Container(
                        width: 8,
                        height: 8,
                        decoration: const BoxDecoration(color: Colors.orange, shape: BoxShape.circle),
                      ),
                      const SizedBox(width: 6),
                      Text('Status: Kitchen Preparing', style: HeyLaneType.caption(color: Colors.orange.shade800).copyWith(fontWeight: FontWeight.w600)),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          HeyLaneButton.primary(
            label: 'Got it',
            onPressed: () => Navigator.of(ctx).pop(),
          ),
        ],
      ),
    );
  }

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
        final allItems = (data['items'] as List?)?.cast<Map<String, dynamic>>() ?? [];
        final visits = (data['visitingHistory'] as List?)?.cast<Map<String, dynamic>>() ?? [];
        final totalVisits = data['totalVisits'] as int? ?? visits.length;

        // Extract unique categories
        final categories = <String>['All'];
        for (final item in allItems) {
          final cat = (item['category'] as String?)?.trim();
          if (cat != null && cat.isNotEmpty && !categories.contains(cat)) {
            categories.add(cat);
          }
        }

        // Filter items
        final filteredItems = allItems.where((it) {
          final matchesCat = _selectedCategory == 'All' || it['category'] == _selectedCategory;
          final name = (it['name'] as String? ?? '').toLowerCase();
          final matchesSearch = _searchQuery.isEmpty || name.contains(_searchQuery.toLowerCase());
          return matchesCat && matchesSearch;
        }).toList();

        // Calculate cart total
        int totalCartQty = 0;
        double totalCartPrice = 0;
        _cart.forEach((id, qty) {
          if (qty > 0) {
            totalCartQty += qty;
            final matched = allItems.firstWhere((i) => i['id'] == id, orElse: () => <String, dynamic>{});
            final p = (matched['price'] as num?)?.toDouble() ?? 0.0;
            totalCartPrice += p * qty;
          }
        });

        final isTableUnlocked = _activeTableCode != null;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Table QR Scanner / Dine-in Banner
            _buildTableQrBanner(),

            const SizedBox(height: 16),

            // 2. Visiting History & Past Bills Section (Always available)
            _buildVisitingHistorySection(context, data, visits, totalVisits),

            const SizedBox(height: 20),

            // 3. GATED SECTION: Show prompt if table not set; show full menu if unlocked
            if (!isTableUnlocked)
              _buildLockedMenuPromptCard()
            else ...[
              // Live Menu Section
              _buildMenuHeader(categories),

              const SizedBox(height: 12),

              // Items List
              if (filteredItems.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  margin: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(
                    color: HeyLaneColors.white,
                    borderRadius: HeyLaneRadius.borderM,
                    border: Border.all(color: HeyLaneColors.hairline),
                  ),
                  child: Center(
                    child: Column(
                      children: [
                        const HeyLaneIcon(HeyLaneIconName.catCafe, size: 32, color: HeyLaneColors.ink4),
                        const SizedBox(height: 8),
                        Text(
                          _searchQuery.isNotEmpty ? 'No items match "$_searchQuery"' : 'No items published in this category yet',
                          style: HeyLaneType.body(color: HeyLaneColors.ink3),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: filteredItems.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (context, idx) {
                    final it = filteredItems[idx];
                    return _buildMenuItemCard(it);
                  },
                ),

              // Floating Cart Summary Bar (if items in cart)
              if (totalCartQty > 0) ...[
                const SizedBox(height: 16),
                _buildFloatingCartBar(totalCartQty, totalCartPrice, data, allItems),
              ],
            ],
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
          const SizedBox(height: 16),
          // Perks list
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFEDF2F7)),
            ),
            child: Column(
              children: [
                _buildLockFeatureRow(Icons.check_circle_outline, 'Live kitchen availability & direct table delivery'),
                const SizedBox(height: 5),
                _buildLockFeatureRow(Icons.bolt_outlined, 'Instant dispatch to restaurant live POS & KDS'),
                const SizedBox(height: 5),
                _buildLockFeatureRow(Icons.receipt_long_outlined, 'Official digital GST tax invoice with PDF download'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLockFeatureRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 14, color: HeyLaneColors.emerald),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: HeyLaneType.caption(color: HeyLaneColors.ink2).copyWith(fontSize: 11.5),
          ),
        ),
      ],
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

          if (_showVisitingHistory) ...[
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
  Widget _buildMenuHeader(List<String> categories) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Available Menu', style: HeyLaneType.title2(color: HeyLaneColors.ink)),
            Text('Live Kitchen Sync', style: HeyLaneType.caption(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w600)),
          ],
        ),
        const SizedBox(height: 10),

        // Search Bar for Menu
        Container(
          height: 42,
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            borderRadius: HeyLaneRadius.borderM,
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Row(
            children: [
              const HeyLaneIcon(HeyLaneIconName.uiSearch, size: 16, color: HeyLaneColors.ink3),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  style: HeyLaneType.bodyS(color: HeyLaneColors.ink),
                  decoration: const InputDecoration(
                    hintText: 'Search café items (e.g. coffee, burger)...',
                    hintStyle: TextStyle(color: HeyLaneColors.ink4, fontSize: 13),
                    border: InputBorder.none,
                    isDense: true,
                  ),
                  onChanged: (val) => setState(() => _searchQuery = val.trim()),
                ),
              ),
              if (_searchQuery.isNotEmpty)
                GestureDetector(
                  onTap: () => setState(() => _searchQuery = ''),
                  child: const Icon(Icons.clear, size: 16, color: HeyLaneColors.ink3),
                ),
            ],
          ),
        ),

        const SizedBox(height: 12),

        // Category Pills (Horizontal Scroll)
        SizedBox(
          height: 34,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: categories.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (context, idx) {
              final cat = categories[idx];
              final isSelected = _selectedCategory == cat;
              return GestureDetector(
                onTap: () => setState(() => _selectedCategory = cat),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                  decoration: BoxDecoration(
                    color: isSelected ? HeyLaneColors.emerald : HeyLaneColors.white,
                    borderRadius: HeyLaneRadius.borderFull,
                    border: Border.all(
                      color: isSelected ? HeyLaneColors.emerald : HeyLaneColors.hairline,
                    ),
                  ),
                  child: Center(
                    child: Text(
                      cat,
                      style: HeyLaneType.caption(
                        color: isSelected ? Colors.white : HeyLaneColors.ink,
                      ).copyWith(fontWeight: isSelected ? FontWeight.bold : FontWeight.w500),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  // Menu Item Card
  Widget _buildMenuItemCard(Map<String, dynamic> item) {
    final itemId = item['id'] as String;
    final name = item['name'] as String? ?? 'Café Item';
    final price = (item['price'] as num?)?.toDouble() ?? 0.0;
    final isVeg = item['isVeg'] != false;
    final isAvailable = item['isAvailable'] != false;
    final desc = (item['description'] as String?)?.trim() ?? '';
    final imageUrl = (item['imageUrl'] as String?)?.trim() ?? '';
    final qty = _cart[itemId] ?? 0;

    return GestureDetector(
      onTap: () {
        final prodId = item['itemId']?.toString() ?? itemId;
        if (prodId.isEmpty) return;
        Navigator.of(context, rootNavigator: true).push(
          MaterialPageRoute<void>(
            builder: (_) => ProductSwitchDetailScreen(
              initialProductId: prodId,
              initialFallbackProduct: SwitchProduct.fromJson({
                ...item,
                'id': prodId,
                'businessId': widget.businessId,
                'businessName': widget.businessName,
              }),
              onAddToCart: (addedProdId, _) {
                setState(() {
                  _cart[itemId] = (_cart[itemId] ?? 0) + 1;
                });
              },
            ),
          ),
        );
      },
      child: Container(
      decoration: HeyLaneElevation.cardDecoration(borderRadius: BorderRadius.circular(16)),
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Item thumbnail / photo
          ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: Container(
              width: 72,
              height: 72,
              color: HeyLaneColors.paper,
              child: _buildItemImage(imageUrl, isVeg),
            ),
          ),
          const SizedBox(width: 14),

          // Item Info
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    // Veg / Non-veg dot
                    Container(
                      width: 14,
                      height: 14,
                      decoration: BoxDecoration(
                        border: Border.all(color: isVeg ? Colors.green : Colors.brown, width: 1.5),
                        borderRadius: BorderRadius.circular(3),
                      ),
                      child: Center(
                        child: Container(
                          width: 6,
                          height: 6,
                          decoration: BoxDecoration(
                            color: isVeg ? Colors.green : Colors.brown,
                            shape: BoxShape.circle,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        name,
                        style: HeyLaneType.title3(color: HeyLaneColors.ink),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (item['isSwitchEligible'] == true) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: const Text(
                          'Switch ✨',
                          style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: HeyLaneColors.emerald),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Text(
                      '₹${price.toStringAsFixed(2)}',
                      style: HeyLaneType.label(color: HeyLaneColors.emerald).copyWith(fontWeight: FontWeight.w800, fontSize: 15),
                    ),
                    const SizedBox(width: 8),
                    if (!isAvailable)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEE2E2),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text('Sold Out', style: TextStyle(color: Color(0xFFDC2626), fontSize: 9, fontWeight: FontWeight.bold)),
                      ),
                  ],
                ),
                if (desc.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    desc,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ],
            ),
          ),

          const SizedBox(width: 10),

          // Add to Cart Counter / Button
          if (!isAvailable)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: HeyLaneRadius.borderFull,
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: Text('Unavailable', style: HeyLaneType.caption(color: HeyLaneColors.ink4)),
            )
          else if (qty == 0)
            GestureDetector(
              onTap: () {
                setState(() {
                  _cart[itemId] = 1;
                });
              },
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: BoxDecoration(
                  color: HeyLaneColors.emerald,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    Icon(Icons.add, color: Colors.white, size: 14),
                    SizedBox(width: 4),
                    Text(
                      'ADD',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ],
                ),
              ),
            )
          else
            Container(
              decoration: BoxDecoration(
                color: HeyLaneColors.night,
                borderRadius: HeyLaneRadius.borderFull,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  GestureDetector(
                    onTap: () {
                      setState(() {
                        if (qty > 1) {
                          _cart[itemId] = qty - 1;
                        } else {
                          _cart.remove(itemId);
                        }
                      });
                    },
                    child: const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      child: Icon(Icons.remove, color: Colors.white, size: 16),
                    ),
                  ),
                  Text(
                    '$qty',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                  ),
                  GestureDetector(
                    onTap: () {
                      setState(() {
                        _cart[itemId] = qty + 1;
                      });
                    },
                    child: const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      child: Icon(Icons.add, color: Colors.white, size: 16),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    ),
    );
  }

  Widget _buildItemImage(String url, bool isVeg) {
    if (url.trim().isEmpty) {
      return _defaultPlaceholderIcon(isVeg);
    }
    return HeyLaneNetworkImage(
      url: url,
      fit: BoxFit.cover,
      fallbackIcon: HeyLaneIconName.catCafe,
    );
  }

  Widget _defaultPlaceholderIcon(bool isVeg) {
    return Center(
      child: Icon(
        Icons.local_cafe_rounded,
        size: 32,
        color: isVeg ? HeyLaneColors.emerald.withValues(alpha: 0.5) : Colors.brown.withValues(alpha: 0.5),
      ),
    );
  }

  // 4. Floating Cart Summary Bar
  Widget _buildFloatingCartBar(
    int totalQty,
    double totalPrice,
    Map<String, dynamic> data,
    List<Map<String, dynamic>> allItems,
  ) {
    final displayTable = _formatTableDisplay(_activeTableCode);

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _openCheckoutSheet(data, allItems),
      child: Container(
        decoration: BoxDecoration(
          color: HeyLaneColors.night,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.25),
              blurRadius: 18,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: const BoxDecoration(
                color: HeyLaneColors.emerald,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Text(
                  '$totalQty',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '₹${totalPrice.toStringAsFixed(2)}',
                    style: HeyLaneType.title3(color: Colors.white).copyWith(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                  Text(
                    'Serving at $displayTable',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Colors.white70, fontSize: 11),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: HeyLaneColors.emerald,
                borderRadius: HeyLaneRadius.borderFull,
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Confirm Order',
                    style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13.5),
                  ),
                  SizedBox(width: 4),
                  Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 16),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
