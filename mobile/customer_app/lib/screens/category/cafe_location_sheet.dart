import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:async';

import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';

const _green = Color(0xFF006B57);

Future<bool?> showCafeLocationSheet(
  BuildContext context, {
  String title = 'Choose your location',
  bool openInLaneMaps = false,
}) => showModalBottomSheet<bool>(
  context: context,
  useRootNavigator: true,
  isScrollControlled: true,
  useSafeArea: true,
  showDragHandle: true,
  backgroundColor: context.heyLane.adaptive(const Color(0xFFFBF9F5), HeyLaneAppearance.darkSurface),
  shape: const RoundedRectangleBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
  ),
  sheetAnimationStyle: const AnimationStyle(
    duration: Duration(milliseconds: 350),
    reverseDuration: Duration(milliseconds: 250),
  ),
  builder: (_) => _LocationSheet(title: title, openInLaneMaps: openInLaneMaps),
);

class _LocationSheet extends ConsumerStatefulWidget {
  const _LocationSheet({required this.title, required this.openInLaneMaps});

  final String title;
  final bool openInLaneMaps;
  @override
  ConsumerState<_LocationSheet> createState() => _LocationSheetState();
}

class _LocationSheetState extends ConsumerState<_LocationSheet> {
  Timer? _debounce;
  String _query = '';
  String _search = '';
  bool _selecting = false;

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    setState(() => _query = value.trim());
    if (_query.length < 2) {
      _search = '';
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 350), () {
      if (mounted) setState(() => _search = _query);
    });
  }

  Future<void> _select(SavedUserLocation result) async {
    setState(() => _selecting = true);
    final applied = await ref
        .read(userLocationProvider.notifier)
        .selectLocation(result);
    if (!mounted) return;
    if (applied) {
      Navigator.of(context).pop(true);
    } else {
      setState(() => _selecting = false);
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }

  Future<void> _locate() async {
    final location = ref.read(userLocationProvider);
    final source = ref.read(userLocationSourceProvider);
    if (location.issue == UserLocationIssue.servicesDisabled) {
      await source.openLocationSettings();
      return;
    }
    if (location.issue == UserLocationIssue.permanentlyDenied ||
        location.location?.reducedAccuracy == true) {
      await source.openAppSettings();
      return;
    }
    final found = await ref.read(userLocationProvider.notifier).locate();
    if (found && mounted && ref.read(userLocationProvider).location?.approximate != true) {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final location = ref.watch(userLocationProvider);
    final results = _query.length < 2
        ? null
        : _search != _query
        ? const AsyncLoading<List<SavedUserLocation>>()
        : ref.watch(locationSearchProvider(_search));
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: .78,
        minChildSize: .4,
        maxChildSize: .95,
        builder: (context, controller) => ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(22, 0, 22, 28),
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    widget.title,
                    style: TextStyle(
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                      color: context.heyLane.adaptive(const Color(0xFF062F2B), HeyLaneAppearance.darkText),
                    ),
                  ),
                ),
                IconButton(
                  tooltip: 'Close',
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close),
                ),
              ],
            ),
            const SizedBox(height: 14),
            TextField(
              enabled: !_selecting,
              onChanged: _onSearchChanged,
              textInputAction: TextInputAction.search,
              onSubmitted: (value) {
                _debounce?.cancel();
                setState(() => _search = _query);
              },
              decoration: InputDecoration(
                hintText: 'Search by location name',
                prefixIcon: Icon(Icons.search, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.all(Radius.circular(16)),
                ),
              ),
            ),
            if (results != null)
              ...results.when(
                loading: () => const [
                  Padding(
                    padding: EdgeInsets.all(16),
                    child: Center(child: CircularProgressIndicator()),
                  ),
                ],
                error: (_, __) => [
                  ListTile(
                    title: const Text('Could not search for locations.'),
                    trailing: TextButton(
                      onPressed: () =>
                          ref.invalidate(locationSearchProvider(_search)),
                      child: const Text('Retry'),
                    ),
                  ),
                ],
                data: (matches) => matches.isEmpty
                    ? const [ListTile(title: Text('No matching locations.'))]
                    : [
                        for (final match in matches)
                          ListTile(
                            leading: Icon(
                              Icons.location_on_outlined,
                              color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                            ),
                            title: Text(match.label),
                            onTap: _selecting ? null : () => _select(match),
                          ),
                      ],
              ),
            const SizedBox(height: 14),
            Material(
              color: context.heyLane.adaptive(const Color(0xFFE3F1E9), const Color(0xFF243B31)),
              borderRadius: BorderRadius.circular(20),
              child: ListTile(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                ),
                leading: location.loading
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Icon(Icons.my_location_rounded, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                title: Text(
                  context.tr(location.loading
                      ? 'Finding your location…'
                      : location.issue == UserLocationIssue.permanentlyDenied
                      ? 'Open app settings'
                      : location.issue == UserLocationIssue.servicesDisabled
                      ? 'Turn on location'
                      : location.location?.reducedAccuracy == true
                      ? 'Enable precise location'
                      : 'Use my current location'),
                  style: TextStyle(
                    color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent),
                    fontWeight: FontWeight.w700,
                  ),
                ),
                trailing: Icon(Icons.chevron_right, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                onTap: location.loading || _selecting ? null : _locate,
              ),
            ),
            if (location.message != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(context.tr(location.message!)),
              ),
            if (location.location != null) ...[
              const SizedBox(height: 20),
              Text(
                context.tr(location.location!.isManual
                    ? 'Selected location'
                    : !location.fresh
                    ? 'Last used location'
                    : location.location!.approximate
                    ? 'Approximate location'
                    : 'Your current location'),
                style: TextStyle(fontWeight: FontWeight.w600, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.location_on_outlined, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                title: Text(location.location!.label),
                subtitle: !location.location!.isManual && location.location!.accuracy > 0
                    ? Text(context.tr('Estimated accuracy: {0} m', {
                        '0': location.location!.accuracy.round().toString(),
                      }))
                    : null,
                trailing: Icon(Icons.check_circle, color: context.heyLane.adaptive(_green, HeyLaneAppearance.darkAccent)),
                onTap: widget.openInLaneMaps && !_selecting
                    ? () => Navigator.of(context).pop(true)
                    : null,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
