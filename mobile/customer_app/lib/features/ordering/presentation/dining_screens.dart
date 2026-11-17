import 'dart:async';
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:uuid/uuid.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/widgets/login_bottom_sheet.dart';

final diningApiProvider = Provider<ApiClient>((ref) => throw UnimplementedError('Set in bootstrap'));
final diningBusinessesProvider = FutureProvider.autoDispose<List<Map<String, dynamic>>>(
  (ref) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    final api = ref.watch(diningApiProvider);

    try {
      final data = await loadDiningData(
        api,
        '/customer/dining/businesses',
        cancelToken: cancelToken,
      );
      final list = (data['items'] as List? ?? []).cast<Map<String, dynamic>>();
      if (list.isNotEmpty) return list;
    } catch (e) {
      // If /customer/dining/businesses returns 404 (e.g. cloud deployment without DiningController),
      // gracefully fall back to active nearby branches filtered for cafés and restaurants.
      if (e is! DioException || (e.response?.statusCode != 404 && e.response?.statusCode != 400)) {
        rethrow;
      }
    }

    // Fallback: Query real active branches from /customer/nearby-branches
    try {
      final nearbyRes = await api.dio.get<Map<String, dynamic>>(
        '/customer/nearby-branches',
        cancelToken: cancelToken,
        options: Options(extra: {'skipAuth': true}),
      );
      final rawBranches = (nearbyRes.data?['items'] as List? ?? []);
      final diningItems = <Map<String, dynamic>>[];
      for (final raw in rawBranches) {
        if (raw is Map) {
          final m = Map<String, dynamic>.from(raw);
          final bType = (m['businessType'] ?? '').toString().toUpperCase();
          final cat = (m['category'] ?? '').toString().toLowerCase();
          final isDining = bType == 'RESTAURANT' ||
              bType == 'CAFE' ||
              cat.contains('restaurant') ||
              cat.contains('cafe') ||
              cat.contains('dining') ||
              cat.contains('food');
          if (isDining || diningItems.length < 5) {
            diningItems.add({
              'id': m['branchId'] ?? m['id'],
              'branchId': m['branchId'] ?? m['id'],
              'businessId': m['businessId'] ?? m['id'],
              'name': m['businessName'] ?? m['name'] ?? 'Local Eatery',
              'category': m['category'] ?? (bType == 'CAFE' ? 'Café' : 'Restaurant'),
              'businessType': bType == 'CAFE' ? 'CAFE' : 'RESTAURANT',
              'address': m['address'] ?? '',
              'lane': m['lane'] ?? '',
              'latitude': m['latitude'],
              'longitude': m['longitude'],
              'phone': m['phone'],
              'vibeScore': m['vibeScore'] ?? 4.5,
              'vibeTags': m['vibeTags'] ?? [],
            });
          }
        }
      }
      return diningItems;
    } catch (_) {
      // If fallback also fails, rethrow initial loadDiningData or surface error
      throw TimeoutException('Unable to reach dining service. Please retry.');
    }
  },
  // Dio already retries transient failures. Provider retries hide the Retry UI.
  retry: (_, _) => null,
);

Future<Map<String, dynamic>> loadDiningData(
  ApiClient api,
  String path, {
  Map<String, dynamic>? queryParameters,
  CancelToken? cancelToken,
}) async {
  final token = cancelToken ?? CancelToken();
  final response = await api.dio.get<Map<String, dynamic>>(
    path,
    queryParameters: queryParameters,
    cancelToken: token,
    options: Options(extra: {'skipAuth': true}),
  ).timeout(const Duration(seconds: 20), onTimeout: () {
    token.cancel('Dining request timed out');
    throw TimeoutException('Loading took too long. Please retry.');
  });
  if (response.data == null) {
    throw const FormatException('No response from the business. Please retry.');
  }
  return response.data!;
}

String diningError(Object error) {
  if (error is TimeoutException) return 'Loading took too long. Check your connection and retry.';
  if (error is DioException) {
    if (error.response?.statusCode == 401) return 'Sign in to submit and track your order.';
    final data = error.response?.data;
    if (data is Map) {
      final nested = data['error'];
      final message = (data['message'] ?? (nested is Map ? nested['message'] : null) ?? 'Unable to complete request').toString();
      if (error.response?.statusCode == 404 && message.startsWith('Cannot ')) {
        return 'Dining service is temporarily unavailable. Please retry later.';
      }
      return message;
    }
    return 'Connection unavailable. Check your network and retry.';
  }
  return error is FormatException ? error.message : 'Unable to load this business. Please retry.';
}

class DiningDirectoryScreen extends ConsumerStatefulWidget {
  const DiningDirectoryScreen({super.key, this.map = false});
  final bool map;
  @override
  ConsumerState<DiningDirectoryScreen> createState() => _DiningDirectoryState();
}

class _DiningDirectoryState extends ConsumerState<DiningDirectoryScreen> {
  String category = 'ALL';
  String query = '';

  void _handleBack(BuildContext context) {
    ref.read(bottomNavIndexProvider.notifier).state = 0;
    if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else if (context.canPop()) {
      context.pop();
    } else {
      context.go('/');
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(diningBusinessesProvider);
    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _handleBack(context);
      },
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: () => _handleBack(context),
          ),
          title: Text(widget.map ? 'Lane Map' : 'Cafés & Restaurants'),
          actions: [
            IconButton(tooltip: 'Refresh businesses', onPressed: () => ref.invalidate(diningBusinessesProvider), icon: const Icon(Icons.refresh)),
            IconButton(onPressed: () => context.push('/scan'), icon: const Icon(Icons.qr_code_scanner)),
            IconButton(onPressed: () => context.push(widget.map ? '/explore/list' : '/explore/map'), icon: Icon(widget.map ? Icons.list : Icons.map)),
          ],
        ),
        body: data.when(loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(diningError(e)), TextButton(onPressed: () => ref.invalidate(diningBusinessesProvider), child: const Text('Retry'))])),
          data: (rows) {
            final filtered = rows.where((b) => (category == 'ALL' || b['businessType'] == category) && '${b['name']} ${b['address']}'.toLowerCase().contains(query.toLowerCase())).toList();
            void open(Map<String, dynamic> b) => context.push('/explore/business/${b['businessId']}?branchId=${b['branchId']}');
            final located = filtered.where((b) => b['latitude'] is num && b['longitude'] is num).toList();
            return Column(children: [
              TextField(decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search businesses or locality'), onChanged: (v) => setState(() => query = v)),
              Wrap(spacing: 8, children: ['ALL', 'CAFE', 'RESTAURANT'].map((c) => ChoiceChip(label: Text(c == 'ALL' ? 'All' : c == 'CAFE' ? 'Cafés' : 'Restaurants'), selected: category == c, onSelected: (_) => setState(() => category = c))).toList()),
              if (widget.map) Expanded(child: located.isEmpty ? const Center(child: Text('No business locations available. Browse Lane View below.')) : FlutterMap(
                options: MapOptions(initialCenter: LatLng((located.first['latitude'] as num).toDouble(), (located.first['longitude'] as num).toDouble()), initialZoom: 13),
                children: [TileLayer(urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', userAgentPackageName: 'in.heylane.customer'),
                  MarkerLayer(markers: located.map((b) => Marker(point: LatLng((b['latitude'] as num).toDouble(), (b['longitude'] as num).toDouble()), width: 140, height: 70,
                    child: GestureDetector(onTap: () => open(b), child: Column(children: [const Icon(Icons.location_pin, color: Colors.red, size: 32), Container(color: Colors.white, child: Text(b['name'] as String, overflow: TextOverflow.ellipsis))])))).toList()),
                  const SimpleAttributionWidget(source: Text('OpenStreetMap contributors')),
                ])),
              if (widget.map) const Padding(padding: EdgeInsets.all(8), child: Text('Lane View · businesses grouped by their saved locality')),
              Expanded(child: RefreshIndicator(onRefresh: () async { ref.invalidate(diningBusinessesProvider); try { await ref.read(diningBusinessesProvider.future); } catch (_) { /* Rendered by data.when above. */ } }, child: filtered.isEmpty ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: const [ListTile(title: Text('No eligible businesses found'))]) : ListView(physics: const AlwaysScrollableScrollPhysics(), children: (filtered..sort((a, b) => '${a['lane'] ?? a['city']}'.compareTo('${b['lane'] ?? b['city']}'))).map((b) => ListTile(
                leading: Icon(b['businessType'] == 'CAFE' ? Icons.local_cafe : Icons.restaurant), title: Text(b['name'] as String),
                subtitle: Text('${b['lane'] ?? 'Locality not set'} · ${b['address']}\n${b['latitude'] == null || b['longitude'] == null ? 'Map location unavailable' : b['businessType']}'),
                isThreeLine: true, onTap: () => open(b))).toList()))),
            ]);
          }),
      ),
    );
  }
}

class DiningMenuScreen extends ConsumerStatefulWidget {
  const DiningMenuScreen({super.key, required this.businessId, required this.branchId, this.tableId, this.tableCode});
  final String businessId, branchId;
  final String? tableId, tableCode;
  @override
  ConsumerState<DiningMenuScreen> createState() => _DiningMenuState();
}
class _DiningMenuState extends ConsumerState<DiningMenuScreen> {
  late Future<Map<String, dynamic>> menu;
  CancelToken? menuCancelToken;
  final Map<String, int> cart = {};
  String category = 'All';
  bool showVisitingHistory = false;

  Future<void> _downloadBillPdf(BuildContext context, Map<String, dynamic> data, Map<String, dynamic> bill) async {
    try {
      final pdf = pw.Document();
      final items = (bill['items'] as List?)?.cast<Map<String, dynamic>>() ?? [];
      final businessName = (data['businessName'] as String? ?? 'CAFE & LOUNGE').toUpperCase();
      final branchName = data['branchName'] as String? ?? '';
      final address = data['address'] as String? ?? '';
      final phone = data['phone'] as String? ?? '';
      final invoiceNo = bill['invoiceNo'] as String? ?? 'INV-CAFE';
      final date = bill['date'] as String? ?? '';
      final time = bill['time'] as String? ?? '';
      final tableName = bill['tableName'] as String? ?? (data['tableNumber'] as String? ?? 'Table');
      final customerName = bill['customerName'] as String? ?? (data['customerName'] as String? ?? '');
      final customerPhone = bill['customerPhone'] as String? ?? (data['customerPhone'] as String? ?? '');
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
                if (address.isNotEmpty) pw.Text(address, style: const pw.TextStyle(fontSize: 7), textAlign: pw.TextAlign.center),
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
                pw.Divider(thickness: 0.3),
                ...items.map((i) {
                  final name = i['name'] as String? ?? 'Item';
                  final qty = i['qty'] ?? i['quantity'] ?? 1;
                  final price = (i['lineTotal'] ?? ((i['price'] as num?)?.toDouble() ?? 0.0) * (qty as num)).toDouble();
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
                pw.Text('Thank you for dining with us!', style: const pw.TextStyle(fontSize: 7)),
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
      if (!mounted) return;
      ScaffoldMessenger.of(this.context).showSnackBar(SnackBar(content: Text('Could not download bill: $e')));
    }
  }

  Widget _buildVisitingHistorySection(BuildContext context, Map<String, dynamic> data) {
    final visits = (data['visitingHistory'] as List?)?.cast<Map<String, dynamic>>() ?? [];
    final totalVisits = data['totalVisits'] as int? ?? visits.length;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: const Color(0xFFFBFBFE),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFDDD6FE), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.purple.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEDE9FE),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.history_edu_rounded, color: Color(0xFF7C3AED), size: 20),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text(
                            'Visiting History',
                            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: Color(0xFF1E1B4B)),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                            decoration: BoxDecoration(
                              color: const Color(0xFF7C3AED),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              '$totalVisits Visit${totalVisits == 1 ? '' : 's'}',
                              style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        totalVisits > 0
                            ? 'You have visited this café $totalVisits time${totalVisits == 1 ? '' : 's'}'
                            : 'First time visiting this café',
                        style: const TextStyle(fontSize: 11, color: Color(0xFF6B7280)),
                      ),
                    ],
                  ),
                ),
                TextButton.icon(
                  onPressed: () => setState(() => showVisitingHistory = !showVisitingHistory),
                  icon: Icon(showVisitingHistory ? Icons.expand_less : Icons.receipt_long, size: 16),
                  label: Text(showVisitingHistory ? 'Hide' : 'Bills (${visits.length})'),
                  style: TextButton.styleFrom(
                    foregroundColor: const Color(0xFF7C3AED),
                    textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                  ),
                ),
              ],
            ),
          ),
          if (showVisitingHistory) ...[
            const Divider(height: 1, thickness: 1, color: Color(0xFFEDE9FE)),
            if (visits.isEmpty)
              const Padding(
                padding: EdgeInsets.all(16),
                child: Center(
                  child: Text(
                    'No past bills found for this café yet.\nYour confirmed and paid orders will appear here automatically.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 11, color: Color(0xFF9CA3AF)),
                  ),
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: const EdgeInsets.all(10),
                itemCount: visits.length,
                separatorBuilder: (_, __) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final v = visits[index];
                  final items = (v['items'] as List?)?.cast<Map<String, dynamic>>() ?? [];
                  final grandTotal = (v['grandTotal'] as num?)?.toDouble() ?? 0.0;
                  final invoiceNo = v['invoiceNo'] as String? ?? 'INV';
                  final date = v['date'] as String? ?? '';
                  final time = v['time'] as String? ?? '';
                  final tableName = v['tableName'] as String? ?? 'Dine-In';

                  return Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Visit #${v['visitNumber'] ?? (visits.length - index)} • $date $time',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF374151)),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: const Color(0xFFECFDF5),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: const Color(0xFFA7F3D0)),
                              ),
                              child: const Text(
                                'PAID',
                                style: TextStyle(color: Color(0xFF047857), fontSize: 9, fontWeight: FontWeight.w800),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Table: $tableName · Bill: $invoiceNo',
                          style: const TextStyle(fontSize: 10, color: Color(0xFF6B7280)),
                        ),
                        if (v['customerName'] != null && v['customerName'] != 'Valued Guest')
                          Text(
                            'Customer: ${v['customerName']}',
                            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF4338CA)),
                          ),
                        if (items.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Text(
                            items.map((i) => '${i['name']} × ${i['qty'] ?? i['quantity'] ?? 1}').join(', '),
                            style: const TextStyle(fontSize: 11, color: Color(0xFF1F2937), fontWeight: FontWeight.w600),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total: ₹${grandTotal.toStringAsFixed(2)}',
                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                            ),
                            ElevatedButton.icon(
                              onPressed: () => _downloadBillPdf(context, data, v),
                              icon: const Icon(Icons.picture_as_pdf_rounded, size: 14),
                              label: const Text('Download Bill'),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF7C3AED),
                                foregroundColor: Colors.white,
                                elevation: 0,
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                textStyle: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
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

  @override
  void initState() { super.initState(); menu = load(); }
  @override
  void dispose() { menuCancelToken?.cancel(); super.dispose(); }
  Future<Map<String, dynamic>> load() async {
    if (widget.businessId.isEmpty) throw const FormatException('Select a business or scan its table QR code first.');
    menuCancelToken?.cancel();
    menuCancelToken = CancelToken();
    return loadDiningData(
      ref.read(diningApiProvider),
      widget.tableId != null || widget.tableCode != null ? '/customer/dining/resolve' : '/customer/dining/businesses/${widget.businessId}/menu',
      cancelToken: menuCancelToken,
      queryParameters: {
        'businessId': widget.businessId,
        if (widget.branchId.isNotEmpty) 'branchId': widget.branchId,
        if (widget.tableId != null) 'tableId': widget.tableId,
        if (widget.tableCode != null) 'table': widget.tableCode,
      },
    );
  }

  void _handleBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: true,
    onPopInvokedWithResult: (didPop, result) {
      if (didPop) return;
      _handleBack(context);
    },
    child: Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => _handleBack(context),
        ),
        title: const Text('Business profile & menu'),
        actions: [
          IconButton(
            onPressed: () {
              cart.clear();
              setState(() {
                menu = load();
              });
            },
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: FutureBuilder<Map<String, dynamic>>(future: menu, builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(diningError(snapshot.error!)),
                TextButton(
                  onPressed: () {
                    setState(() {
                      menu = load();
                    });
                  },
                  child: const Text('Retry'),
                ),
              ],
            ),
          );
        }
        if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
        final data = snapshot.data!;
        final items = (data['items'] as List).cast<Map<String, dynamic>>();
        final categories = ['All', ...items.map((i) => i['category'] as String).toSet()];
        final table = data['tableId'] != null;
        final total = items.fold<double>(0, (sum, i) => sum + (i['price'] as num).toDouble() * (cart[i['id']] ?? 0));
        return Column(children: [
          Expanded(child: ListView(children: [
            ListTile(title: Text(data['businessName'] as String, style: Theme.of(context).textTheme.titleLarge), subtitle: Text('${data['branchName']}\n${data['address']}\n${data['phone'] ?? ''}'), isThreeLine: true),
            _buildVisitingHistorySection(context, data),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: Text(table ? 'Ordering for ${data['tableNumber']}' : 'Scan a table QR to order here. Prices include tax.'),
            ),
            if (!table) TextButton.icon(onPressed: () => context.push('/scan'), icon: const Icon(Icons.qr_code_scanner), label: const Text('Scan table QR')),
            SingleChildScrollView(scrollDirection: Axis.horizontal, child: Row(children: categories.map((c) => Padding(padding: const EdgeInsets.all(4), child: ChoiceChip(label: Text(c), selected: category == c, onSelected: (_) => setState(() => category = c)))).toList())),
            if (items.isEmpty) const Padding(padding: EdgeInsets.all(20), child: Text('This business has not published menu items yet.')),
            ...items.where((i) => category == 'All' || i['category'] == category).map((i) {
            final isVeg = i['isVeg'] == true;
            final isAvailable = i['isAvailable'] != false;
            final price = (i['price'] as num?)?.toDouble() ?? 0.0;
            final desc = (i['description'] as String?)?.trim() ?? '';
            final imageUrl = (i['imageUrl'] as String?)?.trim() ?? '';
            final itemId = i['id'] as String;

            return Card(
              margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              elevation: 0.5,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: BorderSide(color: Colors.grey.shade200),
              ),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(2),
                                decoration: BoxDecoration(
                                  border: Border.all(
                                    color: isVeg ? Colors.green : Colors.brown,
                                    width: 1.5,
                                  ),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Icon(
                                  Icons.circle,
                                  size: 8,
                                  color: isVeg ? Colors.green : Colors.brown,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  i['name'] as String,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 15,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '₹${price.toStringAsFixed(2)}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                              color: Color(0xFF00693E),
                            ),
                          ),
                          if (desc.isNotEmpty) ...[
                            const SizedBox(height: 4),
                            Text(
                              desc,
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey.shade600,
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ],
                      ),
                    ),
                    if (imageUrl.isNotEmpty) ...[
                      const SizedBox(width: 12),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          imageUrl,
                          width: 64,
                          height: 64,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                        ),
                      ),
                    ],
                    if (table) ...[
                      const SizedBox(width: 8),
                      Column(
                        children: [
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(
                                onPressed: (cart[itemId] ?? 0) > 0
                                    ? () => setState(() => cart[itemId] = cart[itemId]! - 1)
                                    : null,
                                icon: const Icon(Icons.remove),
                              ),
                              Text(
                                '${cart[itemId] ?? 0}',
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                              IconButton(
                                onPressed: isAvailable
                                    ? () => setState(() => cart[itemId] = (cart[itemId] ?? 0) + 1)
                                    : null,
                                icon: const Icon(Icons.add),
                              ),
                            ],
                          ),
                          if (!isAvailable)
                            const Text(
                              'Unavailable',
                              style: TextStyle(fontSize: 10, color: Colors.red),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            );
          })
        ])),
          if (table) SafeArea(child: Padding(padding: const EdgeInsets.all(12), child: FilledButton(onPressed: cart.values.any((q) => q > 0) ? () {
            final selection = items.where((i) => (cart[i['id']] ?? 0) > 0).map((i) => {...i, 'quantity': cart[i['id']]}).toList();
            Navigator.of(context).push<bool>(MaterialPageRoute(builder: (_) => DiningCheckoutScreen(menu: data, items: selection))).then((placed) { if (placed == true && mounted) setState(() { cart.clear(); }); });
          } : null, child: Text('Review order · ₹${total.toStringAsFixed(2)}')))),
        ]);
      }),
    ),
  );
}

class DiningCheckoutScreen extends ConsumerStatefulWidget {
  const DiningCheckoutScreen({super.key, required this.menu, required this.items});
  final Map<String, dynamic> menu;
  final List<Map<String, dynamic>> items;
  @override
  ConsumerState<DiningCheckoutScreen> createState() => _DiningCheckoutState();
}
class _DiningCheckoutState extends ConsumerState<DiningCheckoutScreen> {
  String operationId = const Uuid().v4();
  static const storage = FlutterSecureStorage();
  bool restoring = true;
  String? storageKey;
  final notes = TextEditingController();
  bool submitting = false;
  String? error;
  Map<String, dynamic>? payload;
  List<Map<String, dynamic>>? restoredItems;
  @override
  void initState() { super.initState(); restore(); }
  Future<void> restore() async {
    try {
      final token = ref.read(diningApiProvider).accessToken;
      final subject = token == null ? 'guest' : (jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(token.split('.')[1])))) as Map)['sub'];
      storageKey = 'dining.pending.$subject.${widget.menu['businessId']}.${widget.menu['tableId']}';
      final stored = await storage.read(key: storageKey!);
      if (stored != null) {
        final pending = jsonDecode(stored) as Map<String, dynamic>;
        operationId = pending['operationId'] as String;
        payload = pending['payload'] as Map<String, dynamic>;
        restoredItems = (pending['items'] as List?)?.cast<Map<String, dynamic>>();
        error = 'An earlier order is awaiting confirmation. Retry to confirm it before submitting another order.';
      }
    } catch (_) { error = 'Unable to restore pending orders. Please reopen checkout.'; }
    if (mounted) setState(() => restoring = false);
  }
  @override
  void dispose() { notes.dispose(); super.dispose(); }
  Future<void> submit() async {
    if (submitting) return;
    setState(() { submitting = true; error = null; });
    payload ??= {'businessId': widget.menu['businessId'], 'branchId': widget.menu['branchId'], 'tableId': widget.menu['tableId'],
      'items': widget.items.map((i) => {'variantId': i['id'], 'quantity': i['quantity'], if (notes.text.trim().isNotEmpty) 'note': notes.text.trim()}).toList()};
    try {
      if (storageKey == null) throw const FormatException('Sign in and reopen checkout before ordering.');
      await storage.write(key: storageKey!, value: jsonEncode({'operationId': operationId, 'payload': payload, 'items': restoredItems ?? widget.items}));
      final response = await ref.read(diningApiProvider).dio.post<Map<String, dynamic>>('/customer/dining/orders', data: payload, options: Options(headers: {'Idempotency-Key': operationId}));
      await storage.delete(key: storageKey!);
      if (!mounted) return;
      await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => DiningTrackingScreen(orderId: response.data!['id'] as String)));
      if (mounted) Navigator.of(context).pop(true);
    } catch (e) {
      final rejected = e is DioException && [400, 404, 409].contains(e.response?.statusCode);
      if (rejected && storageKey != null) {
        await storage.delete(key: storageKey!);
        payload = null; operationId = const Uuid().v4();
      }
      if (mounted) setState(() => error = '${diningError(e)} ${rejected ? 'Return to the menu to review your selection.' : 'Retry uses the same order reference.'}');
    }
    finally { if (mounted) setState(() => submitting = false); }
  }

  void _handleBack() {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  @override
  Widget build(BuildContext context) {
    final selection = restoredItems ?? widget.items;
    final total = selection.fold<double>(0, (s, i) => s + (i['price'] as num).toDouble() * (i['quantity'] as int));
    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _handleBack();
      },
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: _handleBack,
          ),
          title: const Text('Review order'),
        ),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          Text('${widget.menu['businessName']} · ${widget.menu['tableNumber']}'),
          ...selection.map((i) => ListTile(title: Text('${i['name']} × ${i['quantity']}'), trailing: Text('₹${((i['price'] as num) * (i['quantity'] as num)).toStringAsFixed(2)}'))),
          TextField(controller: notes, enabled: payload == null && !submitting, maxLength: 500, decoration: const InputDecoration(labelText: 'Kitchen instructions')),
          Text('Estimated total including tax: ₹${total.toStringAsFixed(2)}. Final total uses current menu prices.'),
          if (error != null) Text(error!, style: const TextStyle(color: Colors.red)),
          if (ref.read(diningApiProvider).accessToken == null)
            FilledButton(onPressed: () => LoginBottomSheet.show(context, onLoginSuccess: () { setState(() { restoring = true; payload = null; operationId = const Uuid().v4(); }); restore(); }), child: const Text('Sign in to place order'))
          else FilledButton(onPressed: submitting || restoring ? null : submit, child: Text(submitting ? 'Confirming order…' : payload == null ? 'Submit order' : 'Retry confirmation')),
        ]),
      ),
    );
  }
}

class DiningTrackingScreen extends ConsumerStatefulWidget {
  const DiningTrackingScreen({super.key, required this.orderId});
  final String orderId;
  @override
  ConsumerState<DiningTrackingScreen> createState() => _DiningTrackingState();
}
class _DiningTrackingState extends ConsumerState<DiningTrackingScreen> {
  Timer? timer;
  Map<String, dynamic>? order;
  String? error;
  @override
  void initState() { super.initState(); load(); }
  Future<void> load() async {
    try {
      final response = await ref.read(diningApiProvider).dio.get<Map<String, dynamic>>('/customer/dining/orders/${widget.orderId}');
      if (!mounted) return;
      setState(() { order = response.data; error = null; });
    } catch (e) { if (mounted) setState(() => error = diningError(e)); }
    if (mounted && !['SERVED', 'CANCELLED'].contains(order?['status'])) timer = Timer(const Duration(seconds: 3), load);
  }
  @override
  void dispose() { timer?.cancel(); super.dispose(); }

  void _handleBack() {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/home');
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: true,
    onPopInvokedWithResult: (didPop, result) {
      if (didPop) return;
      _handleBack();
    },
    child: Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: _handleBack,
        ),
        title: const Text('Order confirmation & status'),
      ),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        if (error != null) Text('$error Reconnecting…'),
        if (order == null && error == null) const Center(child: CircularProgressIndicator()),
        if (order != null) ...[Text('Order ${order!['orderNumber']}'), Text('${order!['tableNumber']} · ${order!['status']}', style: Theme.of(context).textTheme.headlineSmall),
          ...(order!['items'] as List).map((i) => ListTile(title: Text('${i['menuItem']['name']} × ${i['quantity']}'))),
          Text('Total: ₹${(order!['grandTotal'] as num).toStringAsFixed(2)}')],
      ]),
    ),
  );
}

class DiningScannerScreen extends ConsumerStatefulWidget {
  const DiningScannerScreen({super.key});
  @override
  ConsumerState<DiningScannerScreen> createState() => _DiningScannerState();
}
class _DiningScannerState extends ConsumerState<DiningScannerScreen> {
  bool busy = false;
  String? error;
  final manual = TextEditingController();
  final camera = MobileScannerController();
  @override
  void dispose() { camera.dispose(); manual.dispose(); super.dispose(); }

  void _handleBack() {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/home');
    }
  }

  Future<void> resolve(String raw) async {
    if (busy) return;
    setState(() { busy = true; error = null; });
    try {
      final uri = Uri.tryParse(raw.trim());
      final q = uri?.queryParameters ?? <String, String>{};
      if (q['tableId'] == null && q['table'] == null && (q['token'] != null || raw.trim().startsWith('{'))) {
        final success = await ref.read(checkInControllerProvider.notifier).scanAndSubmit(raw);
        if (!mounted) return;
        final result = ref.read(checkInControllerProvider).value;
        if (!success || result == null) throw const FormatException('Check-in could not be completed. Verify the QR and retry.');
        if (result.approvalPending) { await context.push('/scan/pending'); return; }
        await context.push('/scan/success', extra: {'businessName': result.businessName, 'branchName': result.branchName, 'pointsEarned': result.pointsEarned, 'totalPoints': 0});
        return;
      }
      if (q['businessId'] == null || q['branchId'] == null || (q['tableId'] == null && q['table'] == null)) throw const FormatException('Invalid table QR code. Scan the code on your table.');
      final data = await loadDiningData(ref.read(diningApiProvider), '/customer/dining/resolve', queryParameters: {for (final k in ['businessId', 'branchId', 'tableId', 'table']) if (q[k] != null) k: q[k]});
      if (!mounted) return;
      await camera.stop();
      if (!mounted) return;
      await context.push('/order/menu/${data['tableId']}?businessId=${data['businessId']}&branchId=${data['branchId']}');
      if (mounted) await camera.start();
    } catch (e) { if (mounted) setState(() => error = diningError(e)); }
    finally { if (mounted) setState(() => busy = false); }
  }
  @override
  Widget build(BuildContext context) => PopScope(
    canPop: true,
    onPopInvokedWithResult: (didPop, result) {
      if (didPop) return;
      _handleBack();
    },
    child: Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: _handleBack,
        ),
        title: const Text('Scan table QR'),
      ),
      body: Column(children: [
        Expanded(child: MobileScanner(controller: camera, onDetect: (capture) { final value = capture.barcodes.firstOrNull?.rawValue; if (value != null) resolve(value); }, errorBuilder: (_, e, __) => const Center(child: Text('Camera unavailable. Allow camera access or enter the table QR link below.')))),
        if (busy) const LinearProgressIndicator(),
        if (error != null) Padding(padding: const EdgeInsets.all(8), child: Text(error!, style: const TextStyle(color: Colors.red))),
        Padding(padding: const EdgeInsets.all(12), child: TextField(controller: manual, decoration: const InputDecoration(labelText: 'Table QR link'))),
        SafeArea(child: FilledButton(onPressed: busy ? null : () => resolve(manual.text), child: const Text('Open table menu'))),
      ]),
    ),
  );
}
