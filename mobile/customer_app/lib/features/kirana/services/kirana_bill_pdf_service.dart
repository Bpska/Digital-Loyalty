import 'dart:io';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';

class KiranaBillPdfService {
  static const brandPrimary = PdfColor.fromInt(0xFF007F5F); // #007F5F Emerald
  static const brandDark = PdfColor.fromInt(0xFF004D39);    // #004D39 Deep Forest
  static const brandMint = PdfColor.fromInt(0xFFE8F5E9);    // #E8F5E9 Mint Container
  static const brandBorder = PdfColor.fromInt(0xFFA7F3D0);  // #A7F3D0 Emerald Border

  /// Generate and download / share the bill PDF
  static Future<File?> downloadBillPdf(
    BuildContext context, {
    required String billNumber,
    required String orderNumber,
    required String storeName,
    required String storeAddress,
    required String customerName,
    required String customerPhone,
    required String dateStr,
    required List<Map<String, dynamic>> items,
    required double subtotal,
    required double gstRate,
    required double taxAmount,
    required double totalAmount,
    String paymentMethod = 'CASH',
  }) async {
    try {
      final pdf = pw.Document();

      pdf.addPage(
        pw.Page(
          pageFormat: PdfPageFormat.roll80,
          margin: const pw.EdgeInsets.symmetric(horizontal: 8, vertical: 12),
          build: (pw.Context ctx) {
            return pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                // Top Brand Header Banner
                pw.Container(
                  width: double.infinity,
                  padding: const pw.EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                  decoration: const pw.BoxDecoration(
                    color: brandDark,
                    borderRadius: pw.BorderRadius.all(pw.Radius.circular(4)),
                  ),
                  child: pw.Column(
                    children: [
                      pw.Text(
                        storeName.toUpperCase(),
                        style: pw.TextStyle(
                          fontSize: 12,
                          fontWeight: pw.FontWeight.bold,
                          color: PdfColors.white,
                        ),
                        textAlign: pw.TextAlign.center,
                      ),
                      if (storeAddress.isNotEmpty) ...[
                        pw.SizedBox(height: 2),
                        pw.Text(
                          storeAddress,
                          style: const pw.TextStyle(fontSize: 7, color: brandMint),
                          textAlign: pw.TextAlign.center,
                        ),
                      ],
                    ],
                  ),
                ),
                pw.SizedBox(height: 5),

                // GST Tax Invoice Badge
                pw.Center(
                  child: pw.Container(
                    padding: const pw.EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
                    decoration: pw.BoxDecoration(
                      color: brandMint,
                      border: pw.Border.all(color: brandBorder, width: 0.5),
                      borderRadius: const pw.BorderRadius.all(pw.Radius.circular(4)),
                    ),
                    child: pw.Text(
                      'GST / TAX INVOICE',
                      style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: brandPrimary),
                    ),
                  ),
                ),
                pw.SizedBox(height: 6),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed, color: brandBorder),
                pw.SizedBox(height: 4),

                // Meta Info
                _buildPdfRow('Invoice No:', billNumber, isBold: true),
                if (orderNumber.isNotEmpty) ...[
                  pw.SizedBox(height: 2),
                  _buildPdfRow('Order Ref:', orderNumber),
                ],
                pw.SizedBox(height: 2),
                _buildPdfRow('Date:', dateStr),
                if (customerName.isNotEmpty) ...[
                  pw.SizedBox(height: 2),
                  _buildPdfRow('Customer:', customerName, isBold: true, valueColor: brandDark),
                ],
                if (customerPhone.isNotEmpty) ...[
                  pw.SizedBox(height: 2),
                  _buildPdfRow('Mobile:', customerPhone),
                ],
                pw.SizedBox(height: 2),
                _buildPdfRow('Payment:', '$paymentMethod (PAID)'),

                pw.SizedBox(height: 6),

                // Table Header
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 3),
                  color: brandPrimary,
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Expanded(
                        flex: 5,
                        child: pw.Text('ITEM', style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                      ),
                      pw.Expanded(
                        flex: 2,
                        child: pw.Text('QTY', textAlign: pw.TextAlign.right, style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                      ),
                      pw.Expanded(
                        flex: 3,
                        child: pw.Text('TOTAL', textAlign: pw.TextAlign.right, style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                      ),
                    ],
                  ),
                ),
                pw.SizedBox(height: 2),

                // Items
                ...items.map((it) {
                  final name = (it['name'] ?? 'Item').toString();
                  final qty = _toDouble(it['quantity'] ?? it['qty'] ?? 1);
                  final price = _toDouble(it['price'] ?? 0);
                  final lineTotal = _toDouble(it['lineTotal'] ?? (price * qty));

                  return pw.Padding(
                    padding: const pw.EdgeInsets.symmetric(vertical: 2, horizontal: 2),
                    child: pw.Row(
                      crossAxisAlignment: pw.CrossAxisAlignment.start,
                      children: [
                        pw.Expanded(
                          flex: 5,
                          child: pw.Column(
                            crossAxisAlignment: pw.CrossAxisAlignment.start,
                            children: [
                              pw.Text(name, style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold)),
                              pw.Text('@ Rs.${price.toStringAsFixed(0)}', style: const pw.TextStyle(fontSize: 6.5, color: PdfColors.grey600)),
                            ],
                          ),
                        ),
                        pw.Expanded(
                          flex: 2,
                          child: pw.Text('${qty.toInt()}', textAlign: pw.TextAlign.right, style: const pw.TextStyle(fontSize: 7.5)),
                        ),
                        pw.Expanded(
                          flex: 3,
                          child: pw.Text('Rs.${lineTotal.toStringAsFixed(0)}', textAlign: pw.TextAlign.right, style: pw.TextStyle(fontSize: 7.5, fontWeight: pw.FontWeight.bold, color: brandDark)),
                        ),
                      ],
                    ),
                  );
                }),

                pw.SizedBox(height: 4),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed, color: brandBorder),
                pw.SizedBox(height: 4),

                // Totals
                _buildPdfRow('Subtotal:', 'Rs.${subtotal.toStringAsFixed(0)}'),
                if (gstRate > 0) ...[
                  pw.SizedBox(height: 2),
                  _buildPdfRow('GST (${gstRate.toStringAsFixed(0)}%):', '+ Rs.${taxAmount.toStringAsFixed(0)}'),
                ],
                pw.SizedBox(height: 4),

                // Grand Total Box
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                  decoration: pw.BoxDecoration(
                    color: brandMint,
                    border: pw.Border.all(color: brandPrimary, width: 0.8),
                    borderRadius: const pw.BorderRadius.all(pw.Radius.circular(4)),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Text('GRAND TOTAL:', style: pw.TextStyle(fontSize: 9, fontWeight: pw.FontWeight.bold, color: brandDark)),
                      pw.Text('Rs.${totalAmount.toStringAsFixed(0)}', style: pw.TextStyle(fontSize: 10.5, fontWeight: pw.FontWeight.bold, color: brandPrimary)),
                    ],
                  ),
                ),

                pw.SizedBox(height: 8),
                pw.Divider(thickness: 0.5, borderStyle: pw.BorderStyle.dashed, color: brandBorder),
                pw.SizedBox(height: 5),

                // Footer
                pw.Center(
                  child: pw.Text(
                    'THANK YOU FOR SHOPPING WITH US!',
                    style: pw.TextStyle(fontSize: 7, fontWeight: pw.FontWeight.bold, color: brandPrimary),
                    textAlign: pw.TextAlign.center,
                  ),
                ),
                pw.SizedBox(height: 2),
                pw.Center(
                  child: pw.Text(
                    'Digital Loyalty App Powered',
                    style: const pw.TextStyle(fontSize: 6, color: PdfColors.grey600),
                    textAlign: pw.TextAlign.center,
                  ),
                ),
              ],
            );
          },
        ),
      );

      final bytes = await pdf.save();
      final fileName = 'Bill_${billNumber.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_')}.pdf';

      // Save to local device documents / downloads
      Directory? dir;
      try {
        dir = await getDownloadsDirectory();
      } catch (_) {}
      dir ??= await getApplicationDocumentsDirectory();

      final file = File('${dir.path}/$fileName');
      await file.writeAsBytes(bytes);

      // Trigger native share/download sheet
      await Printing.sharePdf(bytes: bytes, filename: fileName);

      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.check_circle, color: Colors.white, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Bill #$billNumber downloaded successfully!',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            backgroundColor: const Color(0xFF0F766E),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            duration: const Duration(seconds: 3),
          ),
        );
      }

      return file;
    } catch (e) {
      debugPrint('Error generating PDF: $e');
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to download bill: $e'),
            backgroundColor: Colors.red.shade700,
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
      return null;
    }
  }

  static pw.Widget _buildPdfRow(String label, String value, {bool isBold = false, PdfColor? valueColor}) {
    return pw.Row(
      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
      children: [
        pw.Text(label, style: const pw.TextStyle(fontSize: 8, color: PdfColors.grey700)),
        pw.Text(
          value,
          style: pw.TextStyle(
            fontSize: 8,
            fontWeight: isBold ? pw.FontWeight.bold : pw.FontWeight.normal,
            color: valueColor,
          ),
        ),
      ],
    );
  }

  static double _toDouble(dynamic val) {
    if (val is num) return val.toDouble();
    return double.tryParse(val?.toString() ?? '0') ?? 0.0;
  }
}

