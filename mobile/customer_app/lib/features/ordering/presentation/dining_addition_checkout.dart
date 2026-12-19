import 'package:dio/dio.dart';
import 'dart:convert';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';

String diningRequestError(Object error, String fallback) {
  if (error is DioException && error.response?.data is Map) {
    final data = error.response!.data as Map;
    final detail = data['error'] is Map ? data['error'] as Map : data;
    final message = detail['message'];
    if (message is String && message.isNotEmpty) return message;
  }
  return fallback;
}

class DiningAdditionAttempt {
  String? fingerprint;
  String key = const Uuid().v4();
  Map<String, dynamic>? quote;
  bool uncertain = false;
}

Future<Map<String, dynamic>?> showDiningAdditionCheckout(
  BuildContext context,
  Dio dio,
  String orderId,
  List<Map<String, dynamic>> items, {
  DiningAdditionAttempt? attempt,
}) {
  final active = attempt ?? DiningAdditionAttempt();
  final fingerprint = jsonEncode(items);
  if (active.fingerprint != fingerprint) {
    active.fingerprint = fingerprint;
    active.key = const Uuid().v4();
    active.quote = null;
    active.uncertain = false;
  }
  return showModalBottomSheet<Map<String, dynamic>>(
    context: context,
    useSafeArea: true,
    useRootNavigator: true,
    isScrollControlled: true,
    isDismissible: false,
    enableDrag: false,
    builder: (_) => _AdditionCheckout(
      dio: dio,
      orderId: orderId,
      items: items,
      attempt: active,
    ),
  );
}

class _AdditionCheckout extends StatefulWidget {
  const _AdditionCheckout({
    required this.dio,
    required this.orderId,
    required this.items,
    required this.attempt,
  });
  final DiningAdditionAttempt attempt;
  final Dio dio;
  final String orderId;
  final List<Map<String, dynamic>> items;
  @override
  State<_AdditionCheckout> createState() => _AdditionCheckoutState();
}

class _AdditionCheckoutState extends State<_AdditionCheckout> {
  Map<String, dynamic>? _quote;
  String? _error;
  bool _loading = true;
  bool _busy = false;
  final _cancel = CancelToken();

  @override
  void initState() {
    super.initState();
    if (widget.attempt.uncertain && widget.attempt.quote != null) {
      _quote = widget.attempt.quote;
      _loading = false;
      _error =
          'The previous result was not received. Retry confirmation to check the same additions without counting them twice.';
    } else {
      _loadQuote();
    }
  }

  @override
  void dispose() {
    _cancel.cancel();
    super.dispose();
  }

  Future<void> _loadQuote() async {
    setState(() {
      _loading = true;
    });
    try {
      final response = await widget.dio.post<Map<String, dynamic>>(
        '/customer/dining/orders/${widget.orderId}/additions/quote',
        data: {'items': widget.items},
        cancelToken: _cancel,
      );
      if (mounted) {
        setState(() {
          _quote = response.data;
          widget.attempt.quote = response.data;
          _loading = false;
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = diningRequestError(
            error,
            'Could not check the additions. Your order is unchanged. Please retry.',
          );
        });
      }
    }
  }

  Future<void> _confirm() async {
    if (_busy || _quote == null) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    widget.attempt.uncertain = true;
    try {
      final response = await widget.dio.post<Map<String, dynamic>>(
        '/customer/dining/orders/${widget.orderId}/additions',
        data: {'items': widget.items, 'quoteHash': _quote!['quoteHash']},
        options: Options(headers: {'Idempotency-Key': widget.attempt.key}),
      );
      widget.attempt.uncertain = false;
      if (mounted) {
        // Allow the programmatic pop after blocking Back while committing.
        setState(() {
          _busy = false;
        });
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) {
            Navigator.of(context).pop(response.data);
          }
        });
      }
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = diningRequestError(
          error,
          'Could not confirm the additions. Retry to check or complete the same request. Your original order is still available.',
        );
      });
      // A conflict proves this request was not applied. Refresh the quote and
      // require a new explicit confirmation. Transport errors keep the same
      // quote/key, so a committed response lost in transit cannot add twice.
      if (error is DioException && error.response?.statusCode == 409) {
        setState(() {
          _quote = null;
          widget.attempt.quote = null;
          widget.attempt.uncertain = false;
          widget.attempt.key = const Uuid().v4();
        });
        await _loadQuote();
      }
    }
  }

  String _money(dynamic value) =>
      '₹${(num.tryParse(value.toString()) ?? 0).toStringAsFixed(2)}';
  Widget _amount(String label, dynamic value) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 6),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        const SizedBox(width: 12),
        Text(_money(value)),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Review additions',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 12),
            const Text(
              'These items will be added to this order and paid with your final bill at the venue. Existing discounts stay unchanged.',
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Text(
                  _error!,
                  style: TextStyle(color: context.heyLane.text),
                ),
              ),
            if (_loading)
              const Padding(
                padding: EdgeInsets.all(20),
                child: Center(child: CircularProgressIndicator()),
              ),
            if (_quote != null) ...[
              for (final item
                  in (_quote!['items'] as List? ?? []).whereType<Map>())
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Text(
                    '${item['quantity']} × ${item['name']} · ${_money(item['total'])}',
                  ),
                ),
              const Divider(),
              _amount('Current order total', _quote!['originalTotal']),
              _amount('Items being added', _quote!['additionSubtotal']),
              _amount('Tax on additions', _quote!['additionTax']),
              _amount('Amount being added', _quote!['additionTotal']),
              _amount('Updated order total', _quote!['updatedTotal']),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: _busy || _loading ? null : _confirm,
                child: Text(_busy ? 'Adding items…' : 'Confirm additions'),
              ),
            ] else if (!_loading)
              FilledButton(
                onPressed: () {
                  setState(() => _error = null);
                  _loadQuote();
                },
                child: const Text('Retry'),
              ),
            TextButton(
              onPressed: _busy ? null : () => Navigator.of(context).pop(),
              child: const Text('Cancel'),
            ),
          ],
        ),
      ),
    ),
  );
}
