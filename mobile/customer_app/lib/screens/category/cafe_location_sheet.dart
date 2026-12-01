import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';

const _green = Color(0xFF006B57);

Future<void> showCafeLocationSheet(BuildContext context) =>
    showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      backgroundColor: const Color(0xFFFBF9F5),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
      ),
      sheetAnimationStyle: const AnimationStyle(
        duration: Duration(milliseconds: 350),
        reverseDuration: Duration(milliseconds: 250),
      ),
      builder: (_) => const _LocationSheet(),
    );

class _LocationSheet extends ConsumerStatefulWidget {
  const _LocationSheet();
  @override
  ConsumerState<_LocationSheet> createState() => _LocationSheetState();
}

class _LocationSheetState extends ConsumerState<_LocationSheet> {
  Future<void> _locate() async {
    final location = ref.read(userLocationProvider);
    final source = ref.read(userLocationSourceProvider);
    if (location.issue == UserLocationIssue.permanentlyDenied) {
      await source.openAppSettings();
      return;
    }
    if (location.issue == UserLocationIssue.servicesDisabled) {
      await source.openLocationSettings();
      return;
    }
    final found = await ref.read(userLocationProvider.notifier).locate();
    if (found && mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final location = ref.watch(userLocationProvider);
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
                const Expanded(
                  child: Text(
                    'Choose your location',
                    style: TextStyle(
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF062F2B),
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
            Material(
              color: const Color(0xFFE3F1E9),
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
                    : const Icon(Icons.my_location_rounded, color: _green),
                title: Text(
                  location.loading
                      ? 'Finding your location…'
                      : location.issue == UserLocationIssue.permanentlyDenied
                      ? 'Open app settings'
                      : location.issue == UserLocationIssue.servicesDisabled
                      ? 'Turn on location'
                      : 'Use my current location',
                  style: const TextStyle(
                    color: _green,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                trailing: const Icon(Icons.chevron_right, color: _green),
                onTap: location.loading ? null : _locate,
              ),
            ),
            if (location.message != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(location.message!),
              ),
            if (location.location != null) ...[
              const SizedBox(height: 20),
              Text(
                location.fresh ? 'Your current location' : 'Last used location',
                style: TextStyle(fontWeight: FontWeight.w600, color: _green),
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.location_on_outlined, color: _green),
                title: Text(location.location!.label),
                trailing: const Icon(Icons.check_circle, color: _green),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
