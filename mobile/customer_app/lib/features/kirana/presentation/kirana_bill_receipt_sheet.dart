import 'package:flutter/material.dart';
import 'package:scanloyal_customer/features/kirana/services/kirana_bill_pdf_service.dart';

class KiranaBillReceiptSheet extends StatelessWidget {
  const KiranaBillReceiptSheet({
    super.key,
    required this.billNumber,
    required this.orderNumber,
    required this.storeName,
    required this.storeAddress,
    required this.customerName,
    required this.customerPhone,
    required this.dateStr,
    required this.items,
    required this.subtotal,
    required this.gstRate,
    required this.taxAmount,
    required this.totalAmount,
    this.paymentMethod = 'CASH',
    this.status = 'BILLED',
  });

  final String billNumber;
  final String orderNumber;
  final String storeName;
  final String storeAddress;
  final String customerName;
  final String customerPhone;
  final String dateStr;
  final List<Map<String, dynamic>> items;
  final double subtotal;
  final double gstRate;
  final double taxAmount;
  final double totalAmount;
  final String paymentMethod;
  final String status;

  static void show(
    BuildContext context, {
    required Map<String, dynamic> order,
  }) {
    final rawItems = order['items'];
    final List<Map<String, dynamic>> itemsList = rawItems is List
        ? rawItems.map((e) => Map<String, dynamic>.from(e as Map)).toList()
        : [];

    final total = (order['totalAmount'] is num)
        ? (order['totalAmount'] as num).toDouble()
        : double.tryParse(order['totalAmount']?.toString() ?? '0') ?? 0.0;

    final sub = (order['subtotal'] is num)
        ? (order['subtotal'] as num).toDouble()
        : total;

    final gst = (order['gstRate'] is num)
        ? (order['gstRate'] as num).toDouble()
        : double.tryParse(order['gstRate']?.toString() ?? '0') ?? 0.0;

    final tax = (order['taxAmount'] is num)
        ? (order['taxAmount'] as num).toDouble()
        : double.tryParse(order['taxAmount']?.toString() ?? '0') ?? 0.0;

    final billNum = (order['billNumber'] ?? order['bill_number'] ?? 'INV-KIR-2001').toString();
    final orderNum = (order['orderNumber'] ?? order['order_number'] ?? order['id'] ?? '').toString();
    final store = (order['businessName'] ?? order['business_name'] ?? 'Kirana Store').toString();
    final addr = (order['customerAddress'] ?? order['customer_address'] ?? 'Counter Sales').toString();
    final cName = (order['customerName'] ?? order['customer_name'] ?? 'Customer').toString();
    final cPhone = (order['customerPhone'] ?? order['customer_phone'] ?? '').toString();
    final date = (order['billedAt'] ?? order['billed_at'] ?? order['createdAt'] ?? order['created_at'] ?? 'Recent')
        .toString()
        .split('T')
        .first;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => KiranaBillReceiptSheet(
        billNumber: billNum,
        orderNumber: orderNum,
        storeName: store,
        storeAddress: addr,
        customerName: cName,
        customerPhone: cPhone,
        dateStr: date,
        items: itemsList,
        subtotal: sub,
        gstRate: gst,
        taxAmount: tax,
        totalAmount: total,
        paymentMethod: (order['paymentMethod'] ?? order['payment_method'] ?? 'CASH').toString(),
        status: (order['status'] ?? 'BILLED').toString(),
      ),
    );
  }

  static Future<void> download(
    BuildContext context, {
    required Map<String, dynamic> order,
  }) async {
    final rawItems = order['items'];
    final List<Map<String, dynamic>> itemsList = rawItems is List
        ? rawItems.map((e) => Map<String, dynamic>.from(e as Map)).toList()
        : [];

    final total = (order['totalAmount'] is num)
        ? (order['totalAmount'] as num).toDouble()
        : double.tryParse(order['totalAmount']?.toString() ?? '0') ?? 0.0;

    final sub = (order['subtotal'] is num)
        ? (order['subtotal'] as num).toDouble()
        : total;

    final gst = (order['gstRate'] is num)
        ? (order['gstRate'] as num).toDouble()
        : double.tryParse(order['gstRate']?.toString() ?? '0') ?? 0.0;

    final tax = (order['taxAmount'] is num)
        ? (order['taxAmount'] as num).toDouble()
        : double.tryParse(order['taxAmount']?.toString() ?? '0') ?? 0.0;

    final billNum = (order['billNumber'] ?? order['bill_number'] ?? 'INV-KIR-2001').toString();
    final orderNum = (order['orderNumber'] ?? order['order_number'] ?? order['id'] ?? '').toString();
    final store = (order['businessName'] ?? order['business_name'] ?? 'Kirana Store').toString();
    final addr = (order['customerAddress'] ?? order['customer_address'] ?? 'Counter Sales').toString();
    final cName = (order['customerName'] ?? order['customer_name'] ?? 'Customer').toString();
    final cPhone = (order['customerPhone'] ?? order['customer_phone'] ?? '').toString();
    final date = (order['billedAt'] ?? order['billed_at'] ?? order['createdAt'] ?? order['created_at'] ?? 'Recent')
        .toString()
        .split('T')
        .first;
    final payMethod = (order['paymentMethod'] ?? order['payment_method'] ?? 'CASH').toString().toUpperCase();

    await KiranaBillPdfService.downloadBillPdf(
      context,
      billNumber: billNum,
      orderNumber: orderNum,
      storeName: store,
      storeAddress: addr,
      customerName: cName,
      customerPhone: cPhone,
      dateStr: date,
      items: itemsList,
      subtotal: sub,
      gstRate: gst,
      taxAmount: tax,
      totalAmount: total,
      paymentMethod: payMethod,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.9,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Drag handle
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 12, bottom: 8),
              width: 44,
              height: 5,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),

          // Header
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F766E).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.receipt_long, color: Color(0xFF0F766E), size: 22),
                    ),
                    const SizedBox(width: 12),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Digital Tax Invoice',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFF1E293B)),
                        ),
                        Text(
                          'Bill #$billNumber',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF0F766E),
                            fontFamily: 'monospace',
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                Row(
                  children: [
                    IconButton(
                      tooltip: 'Download Bill PDF',
                      onPressed: () => _downloadBill(context),
                      icon: const Icon(Icons.download_rounded, color: Color(0xFF0F766E)),
                    ),
                    IconButton(
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close, color: Colors.grey),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const Divider(height: 1),

          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
              children: [
                // Store Header Card
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.grey.shade200),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Text(
                        storeName,
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        storeAddress,
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                      ),
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: const Text(
                          'RETAIL TAX INVOICE / CASH MEMO',
                          style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF065F46)),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 12),

                // Invoice Meta Info
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: Colors.grey.shade200),
                  ),
                  child: Column(
                    children: [
                      _buildMetaRow('Invoice No', billNumber, isBold: true, isHighlight: true),
                      const SizedBox(height: 6),
                      _buildMetaRow('Order Ref', orderNumber.isNotEmpty ? orderNumber : 'Counter Sale'),
                      const SizedBox(height: 6),
                      _buildMetaRow('Date', dateStr),
                      const SizedBox(height: 6),
                      _buildMetaRow('Customer', customerName),
                      if (customerPhone.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        _buildMetaRow('Phone', customerPhone),
                      ],
                      const SizedBox(height: 6),
                      _buildMetaRow('Payment Mode', paymentMethod.toUpperCase()),
                    ],
                  ),
                ),

                const SizedBox(height: 14),

                // Items List
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.grey.shade200),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'ITEM LIST (${items.length})',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF64748B),
                              letterSpacing: 0.5,
                            ),
                          ),
                          const Text(
                            'AMOUNT',
                            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF64748B)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      const Divider(height: 1),
                      const SizedBox(height: 8),

                      ...items.map((it) {
                        final name = (it['name'] ?? 'Item').toString();
                        final qty = _toDouble(it['quantity'] ?? it['qty'] ?? 1);
                        final price = (it['price'] is num)
                            ? (it['price'] as num).toDouble()
                            : double.tryParse(it['price']?.toString() ?? '0') ?? 0;
                        final unit = (it['unit'] ?? 'PCS').toString();
                        final lineTotal = (it['lineTotal'] is num)
                            ? (it['lineTotal'] as num).toDouble()
                            : price * qty;

                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                width: 24,
                                height: 24,
                                decoration: BoxDecoration(
                                  color: const Color(0xFF0F766E).withValues(alpha: 0.1),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  '${qty.toInt()}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w900,
                                    fontSize: 11,
                                    color: Color(0xFF0F766E),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      name,
                                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF1E293B)),
                                    ),
                                    Text(
                                      '₹${price.toStringAsFixed(0)} / $unit',
                                      style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                '₹${lineTotal.toStringAsFixed(0)}',
                                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13, color: Color(0xFF1E293B)),
                              ),
                            ],
                          ),
                        );
                      }),

                      const SizedBox(height: 10),
                      const Divider(height: 1),
                      const SizedBox(height: 10),

                      // Calculations Breakdown
                      _buildCalculationRow('Subtotal', '₹${subtotal.toStringAsFixed(0)}'),
                      if (gstRate > 0) ...[
                        const SizedBox(height: 4),
                        _buildCalculationRow('GST (${gstRate.toStringAsFixed(0)}%)', '₹${taxAmount.toStringAsFixed(0)}'),
                      ],
                      const SizedBox(height: 8),
                      const Divider(height: 1),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'Grand Total Paid',
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
                          ),
                          Text(
                            '₹${totalAmount.toStringAsFixed(0)}',
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF0F766E),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 14),

                // Counter Pickup Status Badge
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFECFDF5),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFA7F3D0)),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.check_circle, size: 20, color: Color(0xFF059669)),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Bill confirmed and registered on store counter. Items are packed and ready!',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF065F46)),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 20),
              ],
            ),
          ),

          // Bottom Action Buttons
          Padding(
            padding: EdgeInsets.fromLTRB(20, 8, 20, MediaQuery.of(context).padding.bottom + 12),
            child: Row(
              children: [
                Expanded(
                  flex: 2,
                  child: SizedBox(
                    height: 50,
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: const Color(0xFF64748B),
                        side: BorderSide(color: Colors.grey.shade300),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      child: const Text('Close', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 3,
                  child: SizedBox(
                    height: 50,
                    child: ElevatedButton.icon(
                      onPressed: () => _downloadBill(context),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0F766E),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        elevation: 0,
                      ),
                      icon: const Icon(Icons.download_rounded, size: 20),
                      label: const Text('Download Bill', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _downloadBill(BuildContext context) {
    KiranaBillPdfService.downloadBillPdf(
      context,
      billNumber: billNumber,
      orderNumber: orderNumber,
      storeName: storeName,
      storeAddress: storeAddress,
      customerName: customerName,
      customerPhone: customerPhone,
      dateStr: dateStr,
      items: items,
      subtotal: subtotal,
      gstRate: gstRate,
      taxAmount: taxAmount,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod,
    );
  }

  static double _toDouble(dynamic val) {
    if (val is num) return val.toDouble();
    return double.tryParse(val?.toString() ?? '0') ?? 0.0;
  }

  Widget _buildMetaRow(String label, String value, {bool isBold = false, bool isHighlight = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
        Text(
          value,
          style: TextStyle(
            fontSize: 11,
            fontWeight: isBold ? FontWeight.w900 : FontWeight.w700,
            color: isHighlight ? const Color(0xFF0F766E) : const Color(0xFF1E293B),
            fontFamily: isHighlight ? 'monospace' : null,
          ),
        ),
      ],
    );
  }

  Widget _buildCalculationRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
        Text(value, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF1E293B))),
      ],
    );
  }
}
