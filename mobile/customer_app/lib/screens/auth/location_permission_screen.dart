import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/screens/auth/contacts_permission_screen.dart';

class LocationPermissionScreen extends ConsumerStatefulWidget {
  const LocationPermissionScreen({
    super.key,
    this.isOnboarding = true,
    this.phoneNumber,
  });
  final bool isOnboarding;
  final String? phoneNumber;
  @override
  ConsumerState<LocationPermissionScreen> createState() =>
      _LocationPermissionScreenState();
}

class _LocationPermissionScreenState
    extends ConsumerState<LocationPermissionScreen>
    with WidgetsBindingObserver {
  bool _busy = false;
  bool _attempted = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        !_busy &&
        !ref.read(userLocationProvider).loading) {
      ref.read(userLocationProvider.notifier).locate(requestPermission: false);
    }
  }

  Future<void> _onAllow() async {
    if (_busy) return;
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
    if (location.fresh) {
      _proceed();
      return;
    }
    setState(() {
      _busy = true;
      _attempted = true;
    });
    final success = await ref.read(userLocationProvider.notifier).locate();
    if (!mounted) return;
    setState(() => _busy = false);
    if (success) _proceed();
  }

  void _proceed() {
    if (widget.isOnboarding) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const ContactsPermissionScreen()),
      );
    } else {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final location = ref.watch(userLocationProvider);
    final busy = _busy || location.loading;
    final label = location.issue == UserLocationIssue.permanentlyDenied
        ? context.tr('Open app settings')
        : location.issue == UserLocationIssue.servicesDisabled
        ? context.tr('Turn on location')
        : location.fresh
        ? context.tr('Continue')
        : context.tr('Use my current location');
    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 26, vertical: 30),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Container(
                    height: 230,
                    decoration: BoxDecoration(
                      color: HeyLaneColors.night,
                      borderRadius: BorderRadius.circular(30),
                    ),
                    child: Center(
                      child: Container(
                        width: 110,
                        height: 110,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: HeyLaneColors.emerald.withValues(alpha: 0.3),
                          border: Border.all(
                            color: HeyLaneColors.textSoftOnDark.withValues(
                              alpha: 0.25,
                            ),
                          ),
                        ),
                        child: const Icon(
                          Icons.my_location_rounded,
                          size: 48,
                          color: HeyLaneColors.gold,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 30),
                  Text(
                    context.tr('Your neighbourhood,\nfound for you.'),
                    style: HeyLaneType.displayL(color: context.heyLane.text).copyWith(fontSize: 30),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    context.tr('Use your phone’s location to show your area, nearby places and local rewards.'),
                    style: HeyLaneType.body(
                      color: context.heyLane.muted,
                    ).copyWith(height: 1.5),
                  ),
                  const SizedBox(height: 22),
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: context.heyLane.surface,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: context.heyLane.divider),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(
                          Icons.location_on_outlined,
                          color: HeyLaneColors.emerald,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                location.location?.label ??
                                    (busy
                                        ? context.tr('Finding your area...')
                                        : context.tr('Location is your choice')),
                                style: HeyLaneType.label(color: context.heyLane.text),
                              ),
                              const SizedBox(height: 5),
                              Text(
                                location.location != null
                                    ? (location.location!.approximate
                                          ? context.tr('Approximate area from your phone')
                                          : context.tr('This area will appear on your home page.'))
                                    : context.tr('You can continue without sharing your location.'),
                                style: HeyLaneType.caption(
                                  color: context.heyLane.muted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  if ((_attempted ||
                          location.issue ==
                              UserLocationIssue.permanentlyDenied ||
                          location.issue ==
                              UserLocationIssue.servicesDisabled) &&
                      location.message != null) ...[
                    const SizedBox(height: 14),
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        location.message!,
                        style: HeyLaneType.body(color: context.heyLane.muted),
                      ),
                    ),
                  ],
                  const SizedBox(height: 26),
                  SizedBox(
                    height: 54,
                    child: FilledButton(
                      onPressed: busy ? null : _onAllow,
                      style: FilledButton.styleFrom(
                        backgroundColor: HeyLaneColors.emerald,
                        foregroundColor: HeyLaneColors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(15),
                        ),
                      ),
                      child: busy
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: HeyLaneColors.white,
                              ),
                            )
                          : Text(
                              label,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 15,
                              ),
                            ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextButton(
                    onPressed: busy ? null : _proceed,
                    child:  Text(context.tr('Not now')),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
