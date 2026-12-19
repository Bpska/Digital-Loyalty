import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_addition_checkout.dart';

class DiningOrderDetailsScreen extends ConsumerStatefulWidget {
  const DiningOrderDetailsScreen({
    super.key,
    required this.orderId,
    required this.businessName,
  });
  final String orderId;
  final String businessName;
  @override
  ConsumerState<DiningOrderDetailsScreen> createState() =>
      _DiningOrderDetailsState();
}

class _DiningOrderDetailsState extends ConsumerState<DiningOrderDetailsScreen> {
  Map<String, dynamic>? _order;
  String? _error;
  bool _loading = false;
  bool _openingMenu = false;
  final _cancel = CancelToken();
  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _cancel.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final response = await ref
          .read(diningApiProvider)
          .dio
          .get<Map<String, dynamic>>(
            '/customer/dining/orders/${widget.orderId}',
            cancelToken: _cancel,
          );
      if (mounted) {
        setState(() {
          _order = response.data;
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = diningRequestError(
            error,
            'Could not refresh this order. Please retry.',
          );
        });
      }
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
        });
      }
    }
  }

  Future<void> _addMore() async {
    final order = _order;
    if (order == null || order['canAddItems'] != true || _openingMenu) return;
    setState(() {
      _openingMenu = true;
    });
    final updated = await Navigator.of(context).push<Map<String, dynamic>>(
      MaterialPageRoute(
        builder: (_) => TableMenuOrderingScreen(
          businessId: order['businessId'].toString(),
          branchId: order['branchId'].toString(),
          businessName: widget.businessName,
          tableId: order['tableId']?.toString(),
          tableCode: order['tableNumber']?.toString() ?? '',
          additionOrderId: widget.orderId,
        ),
      ),
    );
    if (mounted) {
      setState(() {
        _openingMenu = false;
        if (updated != null) _order = updated;
      });
      ref.invalidate(recentCafeOrdersProvider);
      await _load();
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.businessName),
      actions: [
        IconButton(
          onPressed: _loading ? null : _load,
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh order',
        ),
      ],
    ),
    body: RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_loading) const LinearProgressIndicator(),
          if (_error != null) ...[
            Text(_error!),
            TextButton(onPressed: _load, child: const Text('Retry')),
          ],
          if (_order != null) ...[
            Text(
              'Order ${_order!['orderNumber']}',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text('Status: ${_order!['status']}'),
            Text('Table: ${_order!['tableNumber']}'),
            const SizedBox(height: 16),
            for (final item
                in (_order!['items'] as List? ?? []).whereType<Map>())
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(
                  '${item['quantity']} × ${(item['menuItem'] as Map?)?['name'] ?? 'Item'}',
                ),
                subtitle: (item['instructions']?.toString().isNotEmpty ?? false)
                    ? Text(item['instructions'].toString())
                    : null,
              ),
            const Divider(),
            Text(
              'Order total: ₹${(num.tryParse(_order!['grandTotal'].toString()) ?? 0).toStringAsFixed(2)}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 16),
            if (_order!['canAddItems'] == true)
              FilledButton(
                onPressed: _loading || _openingMenu ? null : _addMore,
                child: const Text('Add more items'),
              )
            else
              Text(
                _order!['additionsUnavailableReason']?.toString() ??
                    'This order cannot accept more items.',
              ),
          ],
        ],
      ),
    ),
  );
}
