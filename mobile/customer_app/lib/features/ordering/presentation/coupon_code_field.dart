import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';

/// Uses the business's live offers and validates a code before applying it to a cart.
class CouponCodeField extends ConsumerStatefulWidget {
  const CouponCodeField({
    super.key,
    required this.businessId,
    required this.subtotal,
    required this.onApplied,
    required this.onValidating,
    this.enabled = true,
    this.cartData,
  });

  final String businessId;
  final double subtotal;
  final bool enabled;
  final Map<String, dynamic>? cartData;
  final ValueChanged<Map<String, dynamic>?> onApplied;
  final ValueChanged<bool> onValidating;

  @override
  ConsumerState<CouponCodeField> createState() => _CouponCodeFieldState();
}

class _CouponCodeFieldState extends ConsumerState<CouponCodeField> {
  final _code = TextEditingController();
  List<Map<String, dynamic>> _offers = [];
  Map<String, dynamic>? _quote;
  String? _error;
  String? _offersError;
  bool _loadingOffers = true;
  bool _validating = false;
  int _request = 0;

  @override
  void initState() {
    super.initState();
    _loadOffers();
  }

  Future<void> _loadOffers() async {
    final businessId = widget.businessId;
    try {
      final response = await ref
          .read(diningApiProvider)
          .dio
          .get<Map<String, dynamic>>(
            '/customer/coupons',
            queryParameters: {'businessId': businessId},
          );
      if (!mounted || businessId != widget.businessId) return;
      setState(() {
        _offers = (response.data?['items'] as List? ?? [])
            .whereType<Map>()
            .map((item) => Map<String, dynamic>.from(item))
            .toList();
        _loadingOffers = false;
        _offersError = null;
      });
    } catch (_) {
      if (!mounted || businessId != widget.businessId) return;
      setState(() {
        _loadingOffers = false;
        _offersError = 'Could not load offers. You can still enter a code.';
      });
    }
  }

  @override
  void didUpdateWidget(covariant CouponCodeField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.businessId != oldWidget.businessId ||
        widget.subtotal != oldWidget.subtotal ||
        jsonEncode(widget.cartData) != jsonEncode(oldWidget.cartData)) {
      _request++;
      _quote = null;
      _validating = false;
      _error = _code.text.isEmpty
          ? null
          : 'Cart changed. Apply your code again.';
      if (widget.businessId != oldWidget.businessId) {
        _offers = [];
        _loadingOffers = true;
        _code.clear();
        _loadOffers();
      }
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          widget.onApplied(null);
          widget.onValidating(false);
        }
      });
    }
  }

  Future<void> _apply([String? selectedCode]) async {
    if (!widget.enabled || _validating) return;
    final code = (selectedCode ?? _code.text).trim().toUpperCase();
    if (code.isEmpty) return;
    final request = ++_request;
    _code.text = code;
    setState(() {
      _validating = true;
      _error = null;
      _quote = null;
    });
    widget.onApplied(null);
    widget.onValidating(true);
    try {
      final response = await ref
          .read(diningApiProvider)
          .dio
          .post<Map<String, dynamic>>(
            widget.cartData == null
                ? '/customer/coupons/validate'
                : '/customer/dining/coupon-quote',
            data: widget.cartData == null
                ? {
                    'businessId': widget.businessId,
                    'code': code,
                    'subtotal': widget.subtotal.toStringAsFixed(2),
                  }
                : {...widget.cartData!, 'couponCode': code},
          );
      if (!mounted || request != _request) return;
      setState(
        () => _quote = {
          ...?response.data,
          'cartSubtotal': widget.subtotal.toStringAsFixed(2),
        },
      );
      widget.onApplied(_quote);
    } on DioException catch (error) {
      if (!mounted || request != _request) return;
      final data = error.response?.data;
      final message = data is Map
          ? (data['error'] is Map ? data['error']['message'] : data['message'])
          : null;
      setState(
        () => _error =
            message?.toString() ??
            'Could not apply this code. Please try again.',
      );
    } catch (_) {
      if (mounted && request == _request) {
        setState(() => _error = 'Could not apply this code. Please try again.');
      }
    } finally {
      if (mounted && request == _request) {
        setState(() => _validating = false);
        widget.onValidating(false);
      }
    }
  }

  void _remove() {
    _request++;
    setState(() {
      _quote = null;
      _error = null;
      _code.clear();
    });
    widget.onApplied(null);
  }

  @override
  void dispose() {
    _request++;
    _code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Offers & Promo Codes',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _code,
                enabled: widget.enabled && !_validating,
                maxLength: 64,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(
                  hintText: 'Enter promo code',
                  counterText: '',
                  border: OutlineInputBorder(),
                  isDense: true,
                ),
                onChanged: (_) {
                  if (_quote != null || _error != null) {
                    setState(() {
                      _quote = null;
                      _error = null;
                    });
                    widget.onApplied(null);
                  }
                },
                onSubmitted: (_) => _apply(),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton(
              onPressed: widget.enabled && !_validating ? () => _apply() : null,
              child: Text(_validating ? 'Checking...' : 'Apply'),
            ),
          ],
        ),
        if (_quote != null)
          Row(
            children: [
              Expanded(
                child: Text(
                  '${_quote!['code']} applied · Save ₹${_quote!['discountAmount']}',
                  style: const TextStyle(
                    color: Color(0xFF007F5F),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              TextButton(
                onPressed: widget.enabled ? _remove : null,
                child: const Text('Remove'),
              ),
            ],
          ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(_error!, style: const TextStyle(color: Colors.red)),
          ),
        if (_loadingOffers)
          const Padding(
            padding: EdgeInsets.only(top: 8),
            child: Text('Loading business offers...'),
          ),
        if (_offersError != null)
          Text(_offersError!, style: const TextStyle(fontSize: 12)),
        if (_offers.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Wrap(
              spacing: 6,
              children: _offers.map((offer) {
                final code = offer['redemptionCode']?.toString() ?? '';
                final minimum = (offer['minSpend'] as num?)?.toDouble() ?? 0;
                return ActionChip(
                  label: Text('$code · ${offer['title']}'),
                  tooltip: 'Minimum spend ₹${minimum.toStringAsFixed(0)}',
                  onPressed:
                      widget.enabled &&
                          !_validating &&
                          widget.subtotal >= minimum
                      ? () => _apply(code)
                      : null,
                );
              }).toList(),
            ),
          ),
      ],
    );
  }
}
