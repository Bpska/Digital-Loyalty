import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'dart:async';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:fast_contacts/fast_contacts.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';
import 'package:scanloyal_customer/screens/friends/find_friends_screen.dart';

class ContactsPermissionScreen extends ConsumerStatefulWidget {
  final bool isOnboarding;

  const ContactsPermissionScreen({super.key, this.isOnboarding = true});

  @override
  ConsumerState<ContactsPermissionScreen> createState() =>
      _ContactsPermissionScreenState();
}

class _ContactsPermissionScreenState
    extends ConsumerState<ContactsPermissionScreen> {
  bool _isLoading = false;

  Future<void> _onAllow() async {
    setState(() => _isLoading = true);

    final status = await Permission.contacts.request();

    if (status.isPermanentlyDenied && mounted) {
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(context.tr('Permission Required')),
          content: Text(
            context.tr(
              'Contacts permission was permanently denied. Please enable it in app settings.',
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: Text(context.tr('Cancel')),
            ),
            TextButton(
              onPressed: () {
                Navigator.pop(ctx);
                openAppSettings();
              },
              child: Text(context.tr('Open Settings')),
            ),
          ],
        ),
      );
      if (mounted) setState(() => _isLoading = false);
      return;
    }

    if (status.isGranted) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('contacts_granted', true);
      unawaited(_syncContacts());
    }

    if (mounted) {
      setState(() => _isLoading = false);
      _proceed(contactsGranted: status.isGranted);
    }
  }

  Future<void> _syncContacts() async {
    final prefs = await SharedPreferences.getInstance();
    try {
      final contacts = await FastContacts.getAllContacts(
        fields: [ContactField.phoneNumbers],
      );
      final phones = <String>{};
      for (final c in contacts) {
        for (final p in c.phones) {
          final normalized = _normalizePhone(p.number);
          if (normalized != null) phones.add(normalized);
        }
      }

      await prefs.setBool('contacts_granted', true);

      if (!mounted) return;
      final user = ref.read(currentUserProvider);
      if (user != null) {
        final ownPhone = _normalizePhone(user.phone ?? '');
        await FirebaseFirestore.instance.collection('users').doc(user.id).set({
          if (ownPhone != null) 'phone': ownPhone,
          if (user.name.isNotEmpty) 'name': user.name,
          'contactPhones': phones.toList(),
          'contactsSyncedAt': FieldValue.serverTimestamp(),
        }, SetOptions(merge: true));
      }
    } catch (_) {
      await prefs.setBool('contacts_granted', true);
    }
  }

  String? _normalizePhone(String raw) {
    final digits = raw.replaceAll(RegExp(r'[^\d]'), '');
    String number = digits;
    if (number.startsWith('91') && number.length == 12) {
      number = number.substring(2);
    } else if (number.startsWith('0') && number.length == 11) {
      number = number.substring(1);
    }
    if (number.length == 10 && RegExp(r'^[6-9]').hasMatch(number)) {
      return number;
    }
    return null;
  }

  Future<void> _onSkip() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('contacts_skipped', true);
    if (mounted) _proceed(contactsGranted: false);
  }

  void _proceed({required bool contactsGranted}) {
    if (widget.isOnboarding) {
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(
          builder: (_) => contactsGranted
              ? const FindFriendsScreen(showBackButton: false)
              : const HeyLaneAppShell(),
        ),
        (route) => false,
      );
    } else {
      if (contactsGranted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const FindFriendsScreen()),
        );
      } else {
        Navigator.of(context).pop();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: SafeArea(
        child: ResponsiveFormScroll(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: 24,
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  color: HeyLaneColors.gold.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(
                    HeyLaneIconName.uiStar,
                    size: 48,
                    color: HeyLaneColors.gold,
                  ),
                ),
              ),
              const SizedBox(height: 32),
              Text(
                context.tr('Find your friends'),
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'Bricolage Grotesque',
                  fontSize: 24,
                  fontWeight: FontWeight.w700,
                  color: context.heyLane.text,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                context.tr(
                  'See which of your contacts are already on HeyLane. Follow them to see their Lane Vibes — reviews and tips about places in Bhubaneswar.',
                ),
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'Geist',
                  fontSize: 15,
                  height: 1.5,
                  color: context.heyLane.text.withValues(alpha: 0.6),
                ),
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isLoading ? null : _onAllow,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HeyLaneColors.emerald,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    elevation: 0,
                  ),
                  child: _isLoading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(
                          context.tr('Allow Contacts'),
                          style: TextStyle(
                            fontFamily: 'Geist',
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 12),
              TextButton(
                onPressed: _isLoading ? null : _onSkip,
                child: Text(
                  context.tr('Skip for now'),
                  style: TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 15,
                    color: context.heyLane.text.withValues(alpha: 0.5),
                  ),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
