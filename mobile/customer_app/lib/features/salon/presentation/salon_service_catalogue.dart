import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart' as home_activity;
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:uuid/uuid.dart';

final _salonServices = FutureProvider.autoDispose
    .family<List<SalonServiceModel>, String>((ref, businessId) async {
      final response = await ref
          .watch(diningApiProvider)
          .dio
          .get<List<dynamic>>(
            '/customer/salon/services',
            queryParameters: {'businessId': businessId},
          );
      return (response.data ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(SalonServiceModel.fromJson)
          .toList();
    });

class SalonServiceCatalogue extends ConsumerStatefulWidget {
  const SalonServiceCatalogue({
    super.key,
    required this.businessId,
    required this.salonName,
  });

  final String businessId;
  final String salonName;

  @override
  ConsumerState<SalonServiceCatalogue> createState() =>
      _SalonServiceCatalogueState();
}

class _SalonServiceCatalogueState extends ConsumerState<SalonServiceCatalogue> {
  final _currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹');
  final _form = GlobalKey<FormState>();
  final _contactDetails = GlobalKey();
  final _name = TextEditingController();
  final _phone = TextEditingController();

  SalonServiceModel? _selected;
  DateTime? _date;
  TimeOfDay? _time;
  bool _submitting = false;
  String? _error;
  String? _lastPayload;
  String? _requestKey;
  Map<String, dynamic>? _receipt;

  @override
  void initState() {
    super.initState();
    final user = ref.read(sessionControllerProvider).value?.user;
    _name.text = user?.name ?? '';
    _phone.text = user?.phone ?? '';
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  String _cleanPhone(String value) => value.replaceAll(RegExp(r'[\s()-]'), '');

  Future<void> _chooseDate() async {
    final today = DateUtils.dateOnly(DateTime.now());
    final selectedDate = _date;
    final date = await showDatePicker(
      context: context,
      initialDate: selectedDate == null || selectedDate.isBefore(today)
          ? today
          : selectedDate,
      firstDate: today,
      lastDate: today.add(const Duration(days: 365)),
    );
    if (date != null && mounted) {
      setState(() {
        _date = date;
        _error = null;
      });
    }
  }

  Future<void> _chooseTime() async {
    final time = await showTimePicker(
      context: context,
      initialTime: _time ?? const TimeOfDay(hour: 11, minute: 0),
    );
    if (time != null && mounted) {
      setState(() {
        _time = time;
        _error = null;
      });
    }
  }

  Future<void> _book() async {
    final service = _selected;
    final date = _date;
    final time = _time;
    if (_submitting || service == null) return;
    if (date == null || time == null) {
      setState(() => _error = 'Choose an appointment date and time.');
      return;
    }
    if (_form.currentState?.validate() != true) {
      if (_contactDetails.currentContext case final contact?) {
        Scrollable.ensureVisible(
          contact,
          duration: const Duration(milliseconds: 250),
        );
      }
      return;
    }

    final hour = time.hour.toString().padLeft(2, '0');
    final minute = time.minute.toString().padLeft(2, '0');
    final payload = {
      'businessId': widget.businessId,
      'serviceId': service.id,
      'customerName': _name.text.trim(),
      'customerPhone': _cleanPhone(_phone.text),
      'bookingDate': DateFormat('yyyy-MM-dd').format(date),
      'bookingTime': '$hour:$minute',
    };
    final fingerprint = jsonEncode(payload);
    if (_lastPayload != fingerprint) {
      _lastPayload = fingerprint;
      _requestKey = const Uuid().v4();
    }

    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final response = await ref
          .read(diningApiProvider)
          .dio
          .post<Map<String, dynamic>>(
            '/customer/salon/appointments',
            data: payload,
            options: Options(headers: {'Idempotency-Key': _requestKey}),
          );
      final receipt = response.data;
      if (receipt?['bookingNumber'] is! String) {
        throw const FormatException('Missing booking confirmation');
      }
      if (mounted) {
        ref.invalidate(home_activity.customerBookingsProvider);
        setState(() => _receipt = receipt);
      }
    } on DioException catch (error) {
      final data = error.response?.data;
      final details = data is Map ? (data['error'] ?? data['message']) : null;
      final message = details is Map ? details['message'] : details;
      if (mounted) {
        setState(() {
          _error = error.response?.statusCode == 401
              ? 'Sign in to HeyLane before requesting an appointment.'
              : (message is String
                    ? message
                    : 'Could not save your appointment. Please try again.');
        });
      }
    } on FormatException {
      if (mounted) {
        setState(
          () => _error = 'Could not verify your appointment. Please try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  static const _pagePadding = EdgeInsets.fromLTRB(
    HeyLaneSpacing.screenMargin,
    HeyLaneSpacing.s2,
    HeyLaneSpacing.screenMargin,
    HeyLaneSpacing.s6,
  );

  @override
  Widget build(BuildContext context) {
    final selected = _selected;
    final receipt = _receipt;
    final showBookingAction =
        selected != null &&
        receipt == null &&
        MediaQuery.viewInsetsOf(context).bottom == 0;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          receipt != null
              ? 'Booking request'
              : selected == null
              ? 'Select Service'
              : 'Choose date and time',
        ),
        automaticallyImplyLeading: false,
        leading: _submitting
            ? null
            : BackButton(
                onPressed: selected != null && receipt == null
                    ? () => setState(() => _selected = null)
                    : () => Navigator.of(context).maybePop(),
              ),
      ),
      body: SafeArea(
        top: false,
        bottom: !showBookingAction,
        child: _contentWidth(
          receipt != null
              ? _buildReceipt(context, receipt)
              : selected == null
              ? _buildCatalogue(context)
              : _buildBookingForm(context, selected),
        ),
      ),
      bottomNavigationBar: showBookingAction
          ? _buildBookingAction(context)
          : null,
    );
  }

  Widget _contentWidth(Widget content) => Align(
    alignment: Alignment.topCenter,
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 560),
      child: content,
    ),
  );

  Widget _buildCatalogue(BuildContext context) {
    final provider = _salonServices(widget.businessId);
    return ref
        .watch(provider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, _) => ListView(
            padding: _pagePadding,
            children: [
              _catalogueHeader(),
              const SizedBox(height: HeyLaneSpacing.s4),
              _surface(
                context,
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Could not load salon services.',
                      style: HeyLaneType.bodyL(
                        color: Theme.of(context).colorScheme.onSurface,
                      ),
                    ),
                    const SizedBox(height: HeyLaneSpacing.s3),
                    HeyLaneButton.secondary(
                      onPressed: () => ref.invalidate(provider),
                      label: 'Retry',
                      fullWidth: false,
                    ),
                  ],
                ),
              ),
            ],
          ),
          data: (services) => RefreshIndicator(
            onRefresh: () async {
              // The provider renders any refresh error in place.
              try {
                final _ = await ref.refresh(provider.future);
              } catch (_) {}
            },
            child: ListView.separated(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: _pagePadding,
              itemCount: services.isEmpty ? 2 : services.length + 1,
              separatorBuilder: (_, _) =>
                  const SizedBox(height: HeyLaneSpacing.s4),
              itemBuilder: (context, index) {
                if (index == 0) return _catalogueHeader();
                if (services.isEmpty) {
                  return _surface(
                    context,
                    Text(
                      'This salon has no available services right now.',
                      style: HeyLaneType.bodyL(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                  );
                }
                return _serviceCard(context, services[index - 1]);
              },
            ),
          ),
        );
  }

  Widget _catalogueHeader() => HeyLaneBrandPanel(
    padding: const EdgeInsets.all(HeyLaneSpacing.s5),
    child: Row(
      children: [
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: HeyLaneColors.nightSoft,
            borderRadius: HeyLaneRadius.borderM,
          ),
          child: const Center(
            child: HeyLaneIcon(
              HeyLaneIconName.catSalon,
              size: 24,
              color: HeyLaneColors.gold,
            ),
          ),
        ),
        const SizedBox(width: HeyLaneSpacing.s3),
        Expanded(
          child: Text(
            widget.salonName,
            style: HeyLaneType.title2(color: HeyLaneColors.textOnDark),
          ),
        ),
      ],
    ),
  );

  Widget _serviceCard(BuildContext context, SalonServiceModel service) {
    final colors = Theme.of(context).colorScheme;
    return _surface(
      context,
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (service.imageUrl?.isNotEmpty ?? false)
            AspectRatio(
              aspectRatio: 2.05,
              child: HeyLaneNetworkImage(
                url: service.imageUrl,
                width: double.infinity,
                fallbackIcon: HeyLaneIconName.catSalon,
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(HeyLaneSpacing.s4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: HeyLaneSpacing.s2,
                  runSpacing: HeyLaneSpacing.s1,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      service.category,
                      style: HeyLaneType.label(color: colors.onSurfaceVariant),
                    ),
                    _duration(service.durationMinutes),
                  ],
                ),
                const SizedBox(height: HeyLaneSpacing.s2),
                Text(
                  service.name,
                  style: HeyLaneType.title3(color: colors.onSurface),
                ),
                if (service.description.isNotEmpty) ...[
                  const SizedBox(height: HeyLaneSpacing.s1),
                  Text(
                    service.description,
                    style: HeyLaneType.body(color: colors.onSurfaceVariant),
                  ),
                ],
                if (service.includedItems.isNotEmpty) ...[
                  const SizedBox(height: HeyLaneSpacing.s2),
                  Text(
                    service.includedItems.join(' · '),
                    style: HeyLaneType.caption(color: colors.onSurfaceVariant),
                  ),
                ],
                const SizedBox(height: HeyLaneSpacing.s3),
                Divider(color: colors.outlineVariant, height: 1),
                const SizedBox(height: HeyLaneSpacing.s3),
                Row(
                  children: [
                    Expanded(child: _price(context, service)),
                    const SizedBox(width: HeyLaneSpacing.s2),
                    HeyLaneButton.secondary(
                      label: 'Select',
                      fullWidth: false,
                      trailingIcon: HeyLaneIconName.uiChevronRight,
                      onPressed: () => setState(() {
                        _selected = service;
                        _error = null;
                      }),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
      padding: EdgeInsets.zero,
    );
  }

  Widget _duration(int minutes) => Container(
    padding: const EdgeInsets.symmetric(
      horizontal: HeyLaneSpacing.s2,
      vertical: HeyLaneSpacing.s1,
    ),
    decoration: const BoxDecoration(
      color: HeyLaneColors.emeraldTint,
      borderRadius: HeyLaneRadius.borderFull,
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const HeyLaneIcon(
          HeyLaneIconName.uiClock,
          size: 14,
          color: HeyLaneColors.emeraldDark,
        ),
        const SizedBox(width: HeyLaneSpacing.s1),
        Text(
          '$minutes min',
          style: HeyLaneType.label(color: HeyLaneColors.emeraldDark),
        ),
      ],
    ),
  );

  Widget _price(BuildContext context, SalonServiceModel service) {
    final colors = Theme.of(context).colorScheme;
    return Wrap(
      spacing: HeyLaneSpacing.s2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          _currency.format(service.offerPrice),
          style: HeyLaneType.title3(color: colors.onSurface),
        ),
        if (service.offerPrice < service.price)
          Text(
            _currency.format(service.price),
            style: HeyLaneType.bodyS(
              color: colors.onSurfaceVariant,
            ).copyWith(decoration: TextDecoration.lineThrough),
          ),
      ],
    );
  }

  Widget _buildBookingForm(BuildContext context, SalonServiceModel service) {
    final colors = Theme.of(context).colorScheme;
    return Form(
      key: _form,
      child: SingleChildScrollView(
        padding: _pagePadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _surface(
              context,
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.salonName,
                    style: HeyLaneType.label(color: colors.onSurfaceVariant),
                  ),
                  const SizedBox(height: HeyLaneSpacing.s1),
                  Text(
                    service.name,
                    style: HeyLaneType.title2(color: colors.onSurface),
                  ),
                  const SizedBox(height: HeyLaneSpacing.s2),
                  Wrap(
                    spacing: HeyLaneSpacing.s3,
                    runSpacing: HeyLaneSpacing.s2,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      _duration(service.durationMinutes),
                      _price(context, service),
                    ],
                  ),
                  TextButton(
                    onPressed: _submitting
                        ? null
                        : () => setState(() => _selected = null),
                    child: const Text('Change service'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: HeyLaneSpacing.s6),
            Text(
              'Appointment',
              style: HeyLaneType.title3(color: colors.onSurface),
            ),
            const SizedBox(height: HeyLaneSpacing.s1),
            Text(
              'Times are local to the salon.',
              style: HeyLaneType.bodyS(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: HeyLaneSpacing.s3),
            _appointmentField(
              context,
              label: 'Date',
              value: _date == null
                  ? 'Select date'
                  : DateFormat.yMMMd().format(_date!),
              icon: HeyLaneIconName.uiCalendar,
              onPressed: _chooseDate,
            ),
            const SizedBox(height: HeyLaneSpacing.s2),
            _appointmentField(
              context,
              label: 'Time',
              value: _time == null ? 'Select time' : _time!.format(context),
              icon: HeyLaneIconName.uiClock,
              onPressed: _chooseTime,
            ),
            const SizedBox(height: HeyLaneSpacing.s6),
            Text(
              'Contact details',
              key: _contactDetails,
              style: HeyLaneType.title3(color: colors.onSurface),
            ),
            const SizedBox(height: HeyLaneSpacing.s3),
            TextFormField(
              controller: _name,
              enabled: !_submitting,
              maxLength: 160,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.name],
              style: HeyLaneType.input(color: colors.onSurface),
              decoration: const InputDecoration(
                labelText: 'Name',
                counterText: '',
              ),
              validator: (value) =>
                  (value?.trim().length ?? 0) < 2 ? 'Enter your name.' : null,
            ),
            const SizedBox(height: HeyLaneSpacing.s3),
            TextFormField(
              controller: _phone,
              enabled: !_submitting,
              keyboardType: TextInputType.phone,
              autofillHints: const [AutofillHints.telephoneNumber],
              style: HeyLaneType.input(color: colors.onSurface),
              decoration: const InputDecoration(labelText: 'Phone number'),
              validator: (value) =>
                  RegExp(r'^\+?\d{7,15}$').hasMatch(_cleanPhone(value ?? ''))
                  ? null
                  : 'Enter a valid phone number.',
            ),
          ],
        ),
      ),
    );
  }

  Widget _appointmentField(
    BuildContext context, {
    required String label,
    required String value,
    required HeyLaneIconName icon,
    required VoidCallback onPressed,
  }) {
    final colors = Theme.of(context).colorScheme;
    return _surface(
      context,
      InkWell(
        onTap: _submitting ? null : onPressed,
        borderRadius: HeyLaneRadius.borderL,
        child: Padding(
          padding: const EdgeInsets.all(HeyLaneSpacing.s3),
          child: Row(
            children: [
              _fieldIcon(icon),
              const SizedBox(width: HeyLaneSpacing.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: HeyLaneType.caption(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    Text(
                      value,
                      style: HeyLaneType.bodyL(color: colors.onSurface),
                    ),
                  ],
                ),
              ),
              HeyLaneIcon(
                HeyLaneIconName.uiChevronRight,
                size: 18,
                color: colors.onSurfaceVariant,
              ),
            ],
          ),
        ),
      ),
      padding: EdgeInsets.zero,
    );
  }

  Widget _buildBookingAction(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: colors.surface,
        border: Border(top: BorderSide(color: colors.outlineVariant)),
      ),
      child: SafeArea(
        top: false,
        child: Align(
          heightFactor: 1,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: HeyLaneSpacing.screenMargin,
                vertical: HeyLaneSpacing.s3,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_error case final error?) ...[
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        error,
                        style: HeyLaneType.bodyS(color: colors.error),
                      ),
                    ),
                    const SizedBox(height: HeyLaneSpacing.s2),
                  ],
                  HeyLaneButton.emerald(
                    label: _submitting ? 'Sending request…' : 'Request booking',
                    onPressed: _submitting ? null : _book,
                    isLoading: _submitting,
                    trailingIcon: HeyLaneIconName.uiChevronRight,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildReceipt(BuildContext context, Map<String, dynamic> receipt) {
    final colors = Theme.of(context).colorScheme;
    final date = DateTime.tryParse(receipt['bookingDate'] as String? ?? '');
    final rawTime = (receipt['bookingTime'] as String? ?? '').split(':');
    final hour = int.tryParse(rawTime.first);
    final minute = rawTime.length == 2 ? int.tryParse(rawTime.last) : null;
    final time = hour != null && minute != null
        ? TimeOfDay(hour: hour, minute: minute).format(context)
        : '';
    return ListView(
      padding: _pagePadding,
      children: [
        HeyLaneBrandPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(
                Icons.check_circle_outline,
                size: 36,
                color: HeyLaneColors.gold,
              ),
              const SizedBox(height: HeyLaneSpacing.s3),
              Text(
                'Booking request sent',
                style: HeyLaneType.title1(color: HeyLaneColors.textOnDark),
              ),
              const SizedBox(height: HeyLaneSpacing.s1),
              Text(
                'Awaiting confirmation from the salon.',
                style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark),
              ),
            ],
          ),
        ),
        const SizedBox(height: HeyLaneSpacing.s4),
        _surface(
          context,
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.salonName,
                style: HeyLaneType.label(color: colors.onSurfaceVariant),
              ),
              const SizedBox(height: HeyLaneSpacing.s1),
              Text(
                receipt['serviceName'] as String,
                style: HeyLaneType.title3(color: colors.onSurface),
              ),
              const SizedBox(height: HeyLaneSpacing.s3),
              if (date != null || time.isNotEmpty)
                Row(
                  children: [
                    _fieldIcon(HeyLaneIconName.uiCalendar),
                    const SizedBox(width: HeyLaneSpacing.s2),
                    Expanded(
                      child: Text(
                        [
                          if (date != null) DateFormat.yMMMd().format(date),
                          if (time.isNotEmpty) time,
                        ].join(' · '),
                        style: HeyLaneType.bodyL(color: colors.onSurface),
                      ),
                    ),
                  ],
                ),
              const SizedBox(height: HeyLaneSpacing.s3),
              Divider(color: colors.outlineVariant, height: 1),
              const SizedBox(height: HeyLaneSpacing.s3),
              Text(
                'Booking reference',
                style: HeyLaneType.caption(color: colors.onSurfaceVariant),
              ),
              SelectableText(
                receipt['bookingNumber'] as String,
                style: HeyLaneType.label(color: colors.onSurface),
              ),
              if (receipt['amount'] case final num amount) ...[
                const SizedBox(height: HeyLaneSpacing.s3),
                Text(
                  _currency.format(amount),
                  style: HeyLaneType.title3(color: colors.onSurface),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: HeyLaneSpacing.s5),
        HeyLaneButton.emerald(
          label: 'Done',
          onPressed: () => Navigator.of(context).maybePop(),
        ),
      ],
    );
  }

  Widget _fieldIcon(HeyLaneIconName icon) => Container(
    width: 40,
    height: 40,
    decoration: const BoxDecoration(
      color: HeyLaneColors.emeraldTint,
      borderRadius: HeyLaneRadius.borderS,
    ),
    child: Center(
      child: HeyLaneIcon(icon, size: 20, color: HeyLaneColors.emeraldDark),
    ),
  );

  Widget _surface(
    BuildContext context,
    Widget child, {
    EdgeInsetsGeometry padding = const EdgeInsets.all(HeyLaneSpacing.s4),
  }) {
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: colors.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: HeyLaneRadius.borderL,
        side: BorderSide(color: colors.outlineVariant),
      ),
      child: Padding(padding: padding, child: child),
    );
  }
}
