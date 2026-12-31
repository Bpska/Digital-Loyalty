import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/screens/vibes_screen.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preferences/nav_haptics_provider.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';
import 'package:scanloyal_customer/screens/auth/email_code_dialog.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/data/nest_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/support/presentation/feedback_screen.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/screens/profile/saved_places_screen.dart';
import 'package:scanloyal_customer/screens/visiting_history_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/theme_mode_provider.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';

/// Profile screen — Pushed from Home avatar, tab bar remains VISIBLE.
class ProfileScreen extends ConsumerStatefulWidget {
  final ScrollController? scrollController;

  const ProfileScreen({
    super.key,
    this.scrollController,
  });

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  Future<void> _openMyReviews() async {
    await Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => const VibesScreen(myReviewsOnly: true),
    ));
    if (mounted) await ref.read(profileControllerProvider.notifier).refresh();
  }
  bool _contactsOn = true;
  bool _uploadingAvatar = false;
  final ImagePicker _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _loadContactsPreference();
  }

  Future<void> _loadContactsPreference() async {
    final prefs = await SharedPreferences.getInstance();
    final perm = await Permission.contacts.status;
    final stored = prefs.getBool('contacts_granted');
    final enabled = perm.isGranted && (stored ?? true);
    if (mounted && enabled != _contactsOn) {
      setState(() => _contactsOn = enabled);
    }
  }

  Future<void> _toggleContactsPermission(bool val) async {
    final prefs = await SharedPreferences.getInstance();
    if (!val) {
      await prefs.setBool('contacts_granted', false);
      if (mounted) setState(() => _contactsOn = false);
      return;
    }
    var status = await Permission.contacts.status;
    if (!status.isGranted) {
      status = await Permission.contacts.request();
    }
    if (status.isGranted) {
      await prefs.setBool('contacts_granted', true);
      if (mounted) setState(() => _contactsOn = true);
      return;
    }
    await prefs.setBool('contacts_granted', false);
    if (mounted) {
      setState(() => _contactsOn = false);
      if (status.isPermanentlyDenied) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(context.tr('Contacts permission is required. Enable it in Settings.')),
            action: SnackBarAction(
              label: context.tr('Settings'),
              onPressed: openAppSettings,
            ),
          ),
        );
      }
    }
  }

  String _tr(String key, String lang) {
    final map = <String, Map<String, String>>{
      'edit': {'en': context.tr('Edit'), 'or': 'ସମ୍ପାଦନ', 'hi': 'संपादित करें'},
      'places_visited': {'en': context.tr('Places visited'), 'or': 'ପରିଦର୍ଶିତ ସ୍ଥାନ', 'hi': 'देखे गए स्थान'},
      'active_pass': {'en': context.tr('Active pass'), 'or': 'ସକ୍ରିୟ ପାସ୍', 'hi': 'सक्रिय पास'},
      'vibes_shared': {'en': context.tr('Vibes shared'), 'or': 'ଭାଇବ୍ସ ସେୟାର', 'hi': 'वाइब्स शेयर'},
      'your_activity': {'en': context.tr('YOUR ACTIVITY'), 'or': 'ଆପଣଙ୍କ କାର୍ଯ୍ୟକଳାପ', 'hi': 'आपकी गतिविधि'},
      'saved_places': {'en': context.tr('Saved places'), 'or': 'ସଂରକ୍ଷିତ ସ୍ଥାନ', 'hi': 'सहेजे गए स्थान'},
      'your_vibes': {'en': context.tr('Your vibes'), 'or': 'ଆପଣଙ୍କ ଭାଇବ୍ସ', 'hi': 'आपके वाइब्स'},
      'points_history': {'en': context.tr('Points history'), 'or': 'ପଏଣ୍ଟ ଇତିହାସ', 'hi': 'पॉइंट्स इतिहास'},
      'settings': {'en': context.tr('SETTINGS'), 'or': 'ସେଟିଂସ୍', 'hi': 'सेटिंग्स'},
      'language': {'en': context.tr('Language'), 'or': 'ଭାଷା', 'hi': 'भाषा'},
      'dark_mode': {'en': context.tr('Dark mode'), 'or': 'ଡାର୍କ ମୋଡ୍', 'hi': 'डार्क मोड'},
      'contacts': {'en': context.tr('Contacts on HeyLane'), 'or': 'HeyLane ରେ କଣ୍ଟାକ୍ଟସ୍', 'hi': 'HeyLane पर संपर्क'},
      'location': {'en': context.tr('Location'), 'or': 'ଅବସ୍ଥାନ', 'hi': 'लोकेशन'},
      'phone_number': {'en': context.tr('Phone number'), 'or': 'ଫୋନ୍ ନମ୍ବର', 'hi': 'फ़ोन नंबर'},
      'help': {'en': context.tr('HELP'), 'or': 'ସହାୟତା', 'hi': 'सहायता'},
      'help_support': {'en': context.tr('Help and support'), 'or': 'ସହାୟତା ଓ ସମର୍ଥନ', 'hi': 'सहायता और समर्थन'},
      'terms_privacy': {'en': context.tr('Terms and privacy'), 'or': 'ନିୟମ ଓ ଗୋପନୀୟତା', 'hi': 'नियम और गोपनीयता'},
      'logout': {'en': context.tr('Log out'), 'or': 'ଲଗ୍ ଆଉଟ୍', 'hi': 'लॉग आउट'},
    };
    return map[key]?[lang] ?? map[key]?['en'] ?? key;
  }

  Future<void> _pickAndUploadAvatar(ImageSource source) async {
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 640,
        maxHeight: 640,
        imageQuality: 82,
      );
      if (picked == null || !mounted) return;
      setState(() => _uploadingAvatar = true);
      final bytes = await picked.readAsBytes();
      await ref.read(profileControllerProvider.notifier).upload(bytes, picked.name);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
           SnackBar(
            backgroundColor: HeyLaneColors.emerald,
            content: Text(context.tr('Profile photo updated!')),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
           SnackBar(content: Text(context.tr('Could not upload profile photo. Please try again.'))),
        );
      }
    } finally {
      if (mounted) setState(() => _uploadingAvatar = false);
    }
  }

  void _showAvatarPickerSheet(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: context.heyLane.subtle.withValues(alpha: 0.4),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(context.tr('Update Profile Photo'), style: HeyLaneType.title3(color: text)),
              const SizedBox(height: 12),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.photo_library_rounded, color: HeyLaneColors.emerald),
                title: Text(context.tr('Choose from Gallery'), style: HeyLaneType.body(color: text)),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickAndUploadAvatar(ImageSource.gallery);
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.camera_alt_rounded, color: HeyLaneColors.emerald),
                title: Text(context.tr('Take a Photo'), style: HeyLaneType.body(color: text)),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickAndUploadAvatar(ImageSource.camera);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showEditProfileSheet(BuildContext context, dynamic profile, bool isDark) {
    final nameCtrl = TextEditingController(text: profile?.name ?? '');
    final emailCtrl = TextEditingController(text: profile?.email ?? '');
    final phoneCtrl = TextEditingController(text: profile?.phone ?? '');
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;
    final border = context.heyLane.border;
    bool saving = false;

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) => SafeArea(
          child: SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(20, 14, 20, MediaQuery.of(modalCtx).viewInsets.bottom + 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 38,
                    height: 4,
                    decoration: BoxDecoration(
                      color: context.heyLane.subtle.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(99),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Center(
                  child: Text(context.tr('Edit Profile'), style: HeyLaneType.title3(color: text)),
                ),
                const SizedBox(height: 16),
                Center(
                  child: GestureDetector(
                    onTap: () {
                      Navigator.pop(ctx);
                      _showAvatarPickerSheet(context, isDark);
                    },
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          width: 76,
                          height: 76,
                          decoration: BoxDecoration(
                            color: HeyLaneColors.night,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: HeyLaneColors.gold, width: 2.0),
                          ),
                          clipBehavior: Clip.antiAlias,
                          alignment: Alignment.center,
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(16),
                            child: HeyLaneAvatar(
                              name: profile?.name ?? 'User',
                              imageUrl: profile?.avatarUrl,
                              size: 72,
                              borderRadius: 16,
                            ),
                          ),
                        ),
                        Positioned(
                          right: -2,
                          bottom: -2,
                          child: Container(
                            width: 26,
                            height: 26,
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emerald,
                              shape: BoxShape.circle,
                              border: Border.all(color: bg, width: 2),
                            ),
                            child: const Icon(Icons.camera_alt_rounded, size: 13, color: Colors.white),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                TextField(
                  controller: nameCtrl,
                  style: HeyLaneType.body(color: text),
                  decoration: InputDecoration(
                    labelText: context.tr('Full Name'),
                    labelStyle: HeyLaneType.caption(color: muted),
                    prefixIcon: const Icon(Icons.person_outline_rounded, size: 20),
                    filled: true,
                    fillColor: context.heyLane.background,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: HeyLaneColors.emerald, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  style: HeyLaneType.body(color: text),
                  decoration: InputDecoration(
                    labelText: context.tr('Email Address'),
                    labelStyle: HeyLaneType.caption(color: muted),
                    prefixIcon: const Icon(Icons.mail_outline_rounded, size: 20),
                    filled: true,
                    fillColor: context.heyLane.background,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: HeyLaneColors.emerald, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  style: HeyLaneType.body(color: text),
                  decoration: InputDecoration(
                    labelText: context.tr('Phone Number'),
                    labelStyle: HeyLaneType.caption(color: muted),
                    prefixIcon: const Icon(Icons.phone_outlined, size: 20),
                    filled: true,
                    fillColor: context.heyLane.background,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: HeyLaneColors.emerald, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  height: 50,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HeyLaneColors.emerald,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            final name = nameCtrl.text.trim();
                            if (name.isEmpty) return;
                            setModalState(() => saving = true);
                            try {
                              final saved = await _saveProfile(
                                ctx, name, emailCtrl.text.trim(), phoneCtrl.text.trim(),
                              );
                              if (!saved) {
                                if (ctx.mounted) setModalState(() => saving = false);
                                return;
                              }
                              if (ctx.mounted) Navigator.pop(ctx);
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: HeyLaneColors.emerald,
                                    content: Text(context.tr('Profile updated successfully')),
                                  ),
                                );
                              }
                            } catch (error) {
                              if (ctx.mounted) {
                                setModalState(() => saving = false);
                                ScaffoldMessenger.of(ctx).showSnackBar(
                                  SnackBar(content: Text(emailCodeError(error,
                                    context.tr('Could not update your profile. Please try again.')))),
                                );
                              }
                            }
                          },
                    child: Text(saving ? context.tr('Saving...') : context.tr('Save Changes')),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<bool> _saveProfile(BuildContext context, String name, String email, String phone) async {
    final profile = ref.read(profileControllerProvider.notifier);
    Future<void> save([String? id, String? code]) => profile.updateProfile(
      name, email, phone: phone, emailChallengeId: id, emailCode: code,
    );
    try {
      await save();
      return true;
    } catch (error) {
      final challenge = emailVerificationChallenge(error);
      if (challenge == null) rethrow;
      if (!context.mounted) return false;
      return showEmailCodeDialog(context, email: email, initial: challenge,
        resend: () async {
          try {
            await save();
            return null;
          } catch (error) {
            final next = emailVerificationChallenge(error);
            if (next == null) rethrow;
            return next;
          }
        },
        verify: (id, code) async {
          await save(id, code);
          return null;
        },
      );
    }
  }

  void _showSupportSheet(BuildContext context, bool isDark) {
    final msgCtrl = TextEditingController();
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    bool sending = false;

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) => SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(modalCtx).viewInsets.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(context.tr('Help & Support'), style: HeyLaneType.title3(color: text)),
              const SizedBox(height: 6),
              Text(
                context.tr('Need help? Send us a message or email support@heylane.in.'),
                style: HeyLaneType.caption(color: context.heyLane.muted),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: msgCtrl,
                maxLines: 3,
                style: HeyLaneType.body(color: text),
                decoration:  InputDecoration(hintText: context.tr('Describe your issue or question...')),
              ),
              const SizedBox(height: 14),
              SizedBox(
                height: 46,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HeyLaneColors.emerald,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: sending
                      ? null
                      : () async {
                          if (msgCtrl.text.trim().isEmpty) return;
                          setModalState(() => sending = true);
                          try {
                            await ref.read(profileRepositoryProvider).sendSupport(msgCtrl.text.trim());
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                 SnackBar(
                                  backgroundColor: HeyLaneColors.emerald,
                                  content: Text(context.tr('Support request sent!')),
                                ),
                              );
                            }
                          } catch (_) {
                            if (modalCtx.mounted) setModalState(() => sending = false);
                          }
                        },
                  child: Text(sending ? context.tr('Sending...') : context.tr('Send Message')),
                ),
              ),
            ],
          ),
        ),
        ),
      ),
    );
  }

  /// Terms & Privacy Center sheet — purpose-specific DPDP consents, export, grievance, and erasure.
  void _showTermsAndPrivacySheet(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;
    final tracker = ref.read(customerActivityTrackerProvider);
    bool screenTimeConsent = tracker.screenTimeConsent;
    bool cartConsent = tracker.cartAnalyticsConsent;
    bool showAccountControls = false;
    bool busy = false;
    String? statusMsg;

    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      useRootNavigator: true,
      isScrollControlled: true,
      backgroundColor: bg,
      shape: const RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      builder: (ctx) => StatefulBuilder(
        builder: (modalCtx, setModalState) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('Privacy Center & Terms'), style: HeyLaneType.title3(color: text)),
                const SizedBox(height: 8),
                Text(
                  context.tr('Under the DPDP Act 2023, optional analytics are enabled by default and you can turn them off anytime without affecting bookings or core services.'),
                  style: HeyLaneType.caption(color: muted),
                ),
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: context.heyLane.background,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: context.heyLane.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        context.tr('Terms of Service'),
                        style: HeyLaneType.label(color: text),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        context.tr('• Loyalty points, stamp passes, and coupon offers are issued and honored by each participating partner business under their active program rules.\n• Table orders, salon appointments, and stay reservations are subject to merchant availability and cancellation policies.'),
                        style: HeyLaneType.caption(color: muted).copyWith(height: 1.4),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        context.tr('Privacy Policy (DPDP Compliance)'),
                        style: HeyLaneType.label(color: text),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        context.tr('• We collect only your name, phone number, bookings, and saved places to deliver loyalty rewards and chat updates.\n• Location is used strictly to show nearby businesses and live distances while using the app.\n• You can withdraw optional analytics consents or erase your account & data below at any time.'),
                        style: HeyLaneType.caption(color: muted).copyWith(height: 1.4),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: Text(context.tr('Screen-Time Analytics'), style: HeyLaneType.body(color: text)),
                  subtitle: Text(context.tr('Helps improve app navigation. On by default.'), style: HeyLaneType.caption(color: muted)),
                  value: screenTimeConsent,
                  onChanged: busy
                      ? null
                      : (val) async {
                          setModalState(() {
                            busy = true;
                            screenTimeConsent = val;
                          });
                          await tracker.setConsents(
                            screenTimeConsent: val,
                            cartAnalyticsConsent: cartConsent,
                          );
                          try {
                            final repo = ref.read(profileRepositoryProvider);
                            if (repo is NestProfileRepository) {
                              await repo.updatePrivacyConsents({'screen_time_analytics': val});
                            }
                            setModalState(() => statusMsg = val ? 'Screen-time analytics enabled' : 'Consent withdrawn & local queue purged');
                          } catch (_) {
                            setModalState(() => statusMsg = 'Updated locally; server sync pending');
                          } finally {
                            setModalState(() => busy = false);
                          }
                        },
                ),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: Text(context.tr('Cart Funnel Analytics'), style: HeyLaneType.body(color: text)),
                  subtitle: Text(context.tr('Diagnoses checkout drop-offs. On by default.'), style: HeyLaneType.caption(color: muted)),
                  value: cartConsent,
                  onChanged: busy
                      ? null
                      : (val) async {
                          setModalState(() {
                            busy = true;
                            cartConsent = val;
                          });
                          await tracker.setConsents(
                            screenTimeConsent: screenTimeConsent,
                            cartAnalyticsConsent: val,
                          );
                          try {
                            final repo = ref.read(profileRepositoryProvider);
                            if (repo is NestProfileRepository) {
                              await repo.updatePrivacyConsents({'cart_funnel_analytics': val});
                            }
                            setModalState(() => statusMsg = val ? 'Cart funnel analytics enabled' : 'Consent withdrawn & local queue purged');
                          } catch (_) {
                            setModalState(() => statusMsg = 'Updated locally; server sync pending');
                          } finally {
                            setModalState(() => busy = false);
                          }
                        },
                ),
                if (statusMsg != null) ...[
                  const SizedBox(height: 4),
                  Text(statusMsg!, style: HeyLaneType.caption(color: HeyLaneColors.emerald)),
                ],
                const SizedBox(height: 8),
                InkWell(
                  onTap: () => setModalState(() => showAccountControls = !showAccountControls),
                  borderRadius: BorderRadius.circular(12),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          context.tr('Account Data, Export & Erasure'),
                          style: HeyLaneType.caption(color: muted).copyWith(fontWeight: FontWeight.w600),
                        ),
                        Icon(
                          showAccountControls ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded,
                          color: muted,
                          size: 20,
                        ),
                      ],
                    ),
                  ),
                ),
                if (showAccountControls) ...[
                  const Divider(height: 1),
                  const SizedBox(height: 12),
                  Text(
                    context.tr('Request a copy of your data or permanently erase your HeyLane account (revokes sessions, deregisters push tokens, and records an erasure tombstone).'),
                    style: HeyLaneType.caption(color: muted),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: HeyLaneColors.sos,
                        side: const BorderSide(color: HeyLaneColors.sos),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _showDeleteAccountConfirmDialog(context, isDark);
                      },
                      child: Text(context.tr('Erase Account & Data')),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _showDeleteAccountConfirmDialog(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: bg,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
        title: Text(context.tr('Delete your account?'), style: HeyLaneType.title3(color: text)),
        content: Text(
          context.tr('This will deactivate your HeyLane account and log you out immediately.'),
          style: HeyLaneType.body(color: muted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(context.tr('Cancel'), style: HeyLaneType.label(color: muted)),
          ),
          TextButton(
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                await ref.read(profileRepositoryProvider).deleteAccount();
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Account erasure failed on server: $e')),
                  );
                }
                return;
              }
              await ref.read(sessionControllerProvider.notifier).logout();
              if (context.mounted) {
                Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
                  MaterialPageRoute(
                    builder: (_) => const OpeningAnimationScreen(isReturningUser: false),
                  ),
                  (_) => false,
                );
              }
            },
            child: Text(context.tr('Delete'), style: HeyLaneType.label(color: HeyLaneColors.sos)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final profileAsync = ref.watch(profileControllerProvider);
    final dashStream = ref.watch(dashboardResourceProvider);
    final lang = ref.watch(localeProvider).languageCode;
    final isDark = context.heyLane.isDark;

    final bgColor = context.heyLane.background;
    final cardColor = context.heyLane.surface;
    final borderColor = context.heyLane.border;
    final textColor = context.heyLane.text;
    final mutedColor = context.heyLane.muted;

    final profile = profileAsync.when(
      data: (p) => p,
      loading: () => null,
      error: (_, __) => null,
    );
    final dashboard = dashStream.when(
      data: (s) => s.data,
      loading: () => null,
      error: (_, __) => null,
    );
    final topPadding = MediaQuery.of(context).padding.top;

    return Scaffold(
      backgroundColor: bgColor,
      body: SingleChildScrollView(
        controller: widget.scrollController,
        physics: const BouncingScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
          20,
          topPadding > 0 ? topPadding + 8 : 59,
          20,
          floatingTabBarBottom(context) +
              floatingTabBarHeight(context) +
              32,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _buildTopBar(context, profile, lang, isDark, textColor),
            const SizedBox(height: 8),
            _buildUserHeader(context, profile, isDark, textColor, mutedColor),
            const SizedBox(height: 24),
            _buildStatTiles(context, profile, dashboard, lang, cardColor, borderColor, mutedColor),
            const SizedBox(height: 24),
            _buildActivitySection(context, lang, cardColor, borderColor, textColor, mutedColor, isDark),
            const SizedBox(height: 24),
            _buildSettingsSection(context, profile, lang, isDark, cardColor, borderColor, textColor, mutedColor),
            const SizedBox(height: 24),
            _buildHelpSection(context, lang, isDark, cardColor, borderColor, textColor, mutedColor),
            const SizedBox(height: 24),
            _buildBusinessBanner(context),
            const SizedBox(height: 28),
            _buildFooter(context, lang, isDark, mutedColor),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar(BuildContext context, dynamic profile, String lang, bool isDark, Color textColor) {
    return SizedBox(
      height: 40,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Semantics(
            label: context.tr('Back to Home'),
            button: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.lightImpact();
                Navigator.of(context).maybePop();
              },
              child: SizedBox(
                width: 44,
                height: 44,
                child: Center(
                  child: HeyLaneIcon(
                    HeyLaneIconName.uiBack,
                    size: 22,
                    color: textColor,
                    semanticLabel: context.tr('Back'),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildUserHeader(BuildContext context, dynamic profile, bool isDark, Color textColor, Color mutedColor) {
    final name = profile?.name ?? context.tr('Guest');
    final memberSince = profile?.createdAt != null
        ? context.tr("since {0}", {'0': DateFormat.yMMM(Localizations.localeOf(context).languageCode).format(profile!.createdAt!)})
        : context.tr('since {0}', {'0': DateFormat.yMMM(Localizations.localeOf(context).languageCode).format(DateTime(2026, 11))});

    return Row(
      children: [
        GestureDetector(
          onTap: () {
            HapticFeedback.lightImpact();
            _showEditProfileSheet(context, profile, isDark);
          },
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 76,
                height: 76,
                decoration: BoxDecoration(
                  color: HeyLaneColors.night,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: HeyLaneColors.gold, width: 2.0),
                ),
                clipBehavior: Clip.antiAlias,
                alignment: Alignment.center,
                child: _uploadingAvatar
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(strokeWidth: 2.2, color: HeyLaneColors.gold),
                      )
                    : ClipRRect(
                        borderRadius: BorderRadius.circular(16),
                        child: CurrentUserAvatar(
                          size: 72,
                          fallbackName: name,
                          borderRadius: 16,
                        ),
                      ),
              ),
              Positioned(
                right: -2,
                bottom: -2,
                child: Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: HeyLaneColors.emerald,
                    shape: BoxShape.circle,
                    border: Border.all(color: context.heyLane.background, width: 2),
                  ),
                  child: const Icon(Icons.edit_rounded, size: 13, color: Colors.white),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 16),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                style: HeyLaneType.title2(color: textColor).copyWith(
                  fontFamily: 'Bricolage Grotesque',
                  fontWeight: FontWeight.w600,
                  fontSize: 22,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                memberSince,
                style: HeyLaneType.caption(color: mutedColor).copyWith(fontSize: 13.5),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildStatTiles(
    BuildContext context,
    dynamic profile,
    dynamic dashboard,
    String lang,
    Color cardColor,
    Color borderColor,
    Color mutedColor,
  ) {
    final visitsCount = profile?.placesVisited ?? (dashboard?.recentVisits.length ?? 0);
    final activePasses = profile?.activePasses ??
        (dashboard?.wallets.where((w) => w.target > 0 && w.points >= w.target).length ?? 0);
    final vibesShared = profile?.vibesShared ?? 0;

    return Row(
      children: [
        Expanded(
          child: _StatTile(
            number: '$visitsCount',
            label: _tr('places_visited', lang),
            cardColor: cardColor,
            borderColor: borderColor,
            mutedColor: mutedColor,
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => VisitingHistoryScreen(
                    title: context.tr('Digital Bills & Visiting History'),
                    totalVisits: visitsCount,
                    recentVisits: dashboard?.recentVisits ?? const [],
                    loadAllDigitalBills: true,
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _StatTile(
            number: '$activePasses',
            label: _tr('active_pass', lang),
            cardColor: cardColor,
            borderColor: borderColor,
            mutedColor: mutedColor,
            onTap: () {
              Navigator.of(context).maybePop();
              AppShellController.selectTab(HeyLaneTab.passes);
            },
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _StatTile(
            number: '$vibesShared',
            label: _tr('vibes_shared', lang),
            cardColor: cardColor,
            borderColor: borderColor,
            mutedColor: mutedColor,
            onTap: _openMyReviews,
          ),
        ),
      ],
    );
  }

  Widget _buildGroup({
    required String header,
    required List<Widget> children,
    required Color cardColor,
    required Color borderColor,
    required Color mutedColor,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text(
            header,
            style: HeyLaneType.caption(color: mutedColor).copyWith(
              fontWeight: FontWeight.w700,
              letterSpacing: 0.8,
              fontSize: 11.5,
            ),
          ),
        ),
        Container(
          decoration: BoxDecoration(
            color: cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: borderColor),
          ),
          child: Material(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(20),
            clipBehavior: Clip.antiAlias,
            child: Column(children: children),
          ),
        ),
      ],
    );
  }

  Widget _buildActivitySection(
    BuildContext context,
    String lang,
    Color cardColor,
    Color borderColor,
    Color textColor,
    Color mutedColor,
    bool isDark,
  ) {
    return _buildGroup(
      header: _tr('your_activity', lang),
      cardColor: cardColor,
      borderColor: borderColor,
      mutedColor: mutedColor,
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiCalendar,
          iconColor: HeyLaneColors.emerald,
          title: context.tr('Bookings & Orders'),
          value: context.tr('Hotel, Café & Salon'),
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: context.heyLane.background,
          onTap: () {
            Navigator.of(context, rootNavigator: true).push(
              MaterialPageRoute(builder: (_) => const MyBookingsScreen()),
            );
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiBookmark,
          iconColor: HeyLaneColors.gold,
          title: _tr('saved_places', lang),
          value: '',
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: context.heyLane.background,
          onTap: () {
            Navigator.of(context, rootNavigator: true).push(
              MaterialPageRoute(builder: (_) => const SavedPlacesScreen()),
            );
          },
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiCircle,
          iconColor: HeyLaneColors.emerald,
          title: _tr('your_vibes', lang),
          value: context.tr('My Reviews'),
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: context.heyLane.background,
          onTap: _openMyReviews,
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiDocument,
          iconColor: HeyLaneColors.emerald,
          title: context.tr('Digital Bills & Visiting History'),
          value: '',
          showDivider: false,
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: context.heyLane.background,
          onTap: () {
            final dash = ref.read(dashboardResourceProvider).asData?.value.data;
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => VisitingHistoryScreen(
                  title: context.tr('Digital Bills & Visiting History'),
                  totalVisits: dash?.recentVisits.length ?? 0,
                  recentVisits: dash?.recentVisits ?? const [],
                  loadAllDigitalBills: true,
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  Widget _buildSettingsSection(
    BuildContext context,
    dynamic profile,
    String lang,
    bool isDark,
    Color cardColor,
    Color borderColor,
    Color textColor,
    Color mutedColor,
  ) {
    final iconBg = context.heyLane.background;
    return _buildGroup(
      header: _tr('settings', lang),
      cardColor: cardColor,
      borderColor: borderColor,
      mutedColor: mutedColor,
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiLanguage,
          iconColor: HeyLaneColors.emerald,
          title: _tr('language', lang),
          value: _langLabel(lang),
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onTap: () => _showLanguageDialog(context, isDark),
        ),
        _ProfileSwitchRow(
          icon: HeyLaneIconName.uiStar,
          iconColor: HeyLaneColors.gold,
          title: _tr('dark_mode', lang),
          value: isDark,
          textColor: textColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onChanged: (val) => ref.read(themeModeProvider.notifier).toggleDark(val),
        ),
        _ProfileSwitchRow(
          icon: HeyLaneIconName.uiCircle,
          materialIcon: Icons.vibration_rounded,
          iconColor: HeyLaneColors.emerald,
          title: context.tr('Navigation Vibration'),
          value: ref.watch(navVibrationEnabledProvider),
          textColor: textColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onChanged: (val) async {
            await ref.read(navVibrationEnabledProvider.notifier).setEnabled(val);
            if (val) HapticFeedback.lightImpact();
          },
        ),
        _ProfileSwitchRow(
          icon: HeyLaneIconName.uiCircle,
          iconColor: HeyLaneColors.emerald,
          title: _tr('contacts', lang),
          value: _contactsOn,
          textColor: textColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onChanged: _toggleContactsPermission,
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiLocate,
          iconColor: HeyLaneColors.gold,
          title: _tr('location', lang),
          value: () {
            final loc = ref.watch(userLocationProvider).location;
            if (loc == null) return context.tr('Set location');
            if (loc.shortLabel.isNotEmpty) return loc.shortLabel;
            return loc.label;
          }(),
          showDivider: false,
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onTap: () => showCafeLocationSheet(context),
        ),
      ],
    );
  }

  Widget _buildHelpSection(
    BuildContext context,
    String lang,
    bool isDark,
    Color cardColor,
    Color borderColor,
    Color textColor,
    Color mutedColor,
  ) {
    final iconBg = context.heyLane.background;
    return _buildGroup(
      header: _tr('help', lang),
      cardColor: cardColor,
      borderColor: borderColor,
      mutedColor: mutedColor,
      children: [
        _ProfileRow(
          icon: HeyLaneIconName.uiHelp,
          iconColor: HeyLaneColors.emerald,
          title: _tr('help_support', lang),
          value: '',
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onTap: () => _showSupportSheet(context, isDark),
        ),
        _ProfileRow(
          icon: HeyLaneIconName.tabChat,
          iconColor: HeyLaneColors.emerald,
          title: context.tr('Feedback & Suggestions'),
          value: '',
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onTap: () => Navigator.of(context, rootNavigator: true).push<void>(
            MaterialPageRoute(builder: (_) => const FeedbackScreen()),
          ),
        ),
        _ProfileRow(
          icon: HeyLaneIconName.uiDocument,
          iconColor: HeyLaneColors.emerald,
          title: _tr('terms_privacy', lang),
          value: '',
          showDivider: false,
          textColor: textColor,
          mutedColor: mutedColor,
          dividerColor: borderColor,
          iconBg: iconBg,
          onTap: () => _showTermsAndPrivacySheet(context, isDark),
        ),
      ],
    );
  }

  Widget _buildBusinessBanner(BuildContext context) {
    return Semantics(
      label: context.tr('Run a business? HeyLane Business: billing, chat and passes'),
      button: true,
      child: GestureDetector(
        onTap: () async {
          HapticFeedback.lightImpact();
          final uri = Uri.parse('https://app.heylane.in');
          final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
          if (!launched && context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(context.tr('HeyLane Business portal: app.heylane.in'))),
            );
          }
        },
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: HeyLaneColors.night,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: const Color(0xFF1F3830)),
          ),
          child: Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: const BoxDecoration(
                  color: HeyLaneColors.nightSurface,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: HeyLaneIcon(
                    HeyLaneIconName.uiShield,
                    size: 18,
                    color: HeyLaneColors.gold,
                  ),
                ),
              ),
              const SizedBox(width: 14),
               Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      context.tr('Run a business?'),
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: HeyLaneColors.paper,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      context.tr('HeyLane Business: billing, chat and passes'),
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 12.5,
                        color: HeyLaneColors.textMutedOnDark,
                      ),
                    ),
                  ],
                ),
              ),
              const HeyLaneIcon(
                HeyLaneIconName.uiChevronRight,
                size: 16,
                color: HeyLaneColors.gold,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFooter(BuildContext context, String lang, bool isDark, Color mutedColor) {
    return Column(
      children: [
        Semantics(
          label: context.tr('Log out'),
          button: true,
          child: GestureDetector(
            onTap: () {
              HapticFeedback.mediumImpact();
              _showLogoutDialog(context, isDark);
            },
            child: Container(
              constraints: const BoxConstraints(minHeight: 44),
              alignment: Alignment.center,
              child: Text(
                _tr('logout', lang),
                style: HeyLaneType.body(color: HeyLaneColors.sos).copyWith(
                  fontWeight: FontWeight.w600,
                  fontSize: 15,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          context.tr('HeyLane 1.0 · Made in Bhubaneswar'),
          style: HeyLaneType.caption(color: mutedColor).copyWith(fontSize: 12),
        ),
      ],
    );
  }

  static const _langOptions = [
    (code: 'en', label: 'English'),
    (code: 'or', label: 'Odia (ଓଡ଼ିଆ)'),
    (code: 'hi', label: 'Hindi (हिन्दी)'),
  ];

  static String _langLabel(String code) {
    for (final opt in _langOptions) {
      if (opt.code == code) return opt.label;
    }
    return 'English';
  }

  void _showLanguageDialog(BuildContext context, bool isDark) {
    final currentCode = ref.read(localeProvider).languageCode;
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: bg,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
        title: Text(context.tr('Select Language'), style: HeyLaneType.title3(color: text)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: _langOptions
              .map(
                (opt) => ListTile(
                  title: Text(opt.label, style: HeyLaneType.body(color: text)),
                  trailing: currentCode == opt.code
                      ? const Icon(Icons.check_circle_rounded, size: 20, color: HeyLaneColors.emerald)
                      : null,
                  onTap: () {
                    ref.read(localeProvider.notifier).setLocale(Locale(opt.code));
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        backgroundColor: HeyLaneColors.emerald,
                        content: Text(translateCopy('Language changed', opt.code)),
                      ),
                    );
                  },
                ),
              )
              .toList(),
        ),
      ),
    );
  }

  void _showLogoutDialog(BuildContext context, bool isDark) {
    final bg = context.heyLane.surface;
    final text = context.heyLane.text;
    final muted = context.heyLane.muted;

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: bg,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
        title: Text(context.tr('Log out of HeyLane?'), style: HeyLaneType.title3(color: text)),
        content: Text(
          context.tr('Your active passes and local places will be remembered when you log back in.'),
          style: HeyLaneType.body(color: muted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(context.tr('Cancel'), style: HeyLaneType.label(color: muted)),
          ),
          TextButton(
            onPressed: () async {
              Navigator.pop(ctx);
              await ref.read(sessionControllerProvider.notifier).logout();
              if (context.mounted) {
                Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
                  MaterialPageRoute(
                    builder: (_) => const OpeningAnimationScreen(isReturningUser: false),
                  ),
                  (_) => false,
                );
              }
            },
            child: Text(context.tr('Log out'), style: HeyLaneType.label(color: HeyLaneColors.sos)),
          ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  final String number;
  final String label;
  final Color cardColor;
  final Color borderColor;
  final Color mutedColor;
  final VoidCallback? onTap;

  const _StatTile({
    required this.number,
    required this.label,
    required this.cardColor,
    required this.borderColor,
    required this.mutedColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap != null
          ? () {
              HapticFeedback.lightImpact();
              onTap!();
            }
          : null,
      child: Container(
        height: 80,
        decoration: BoxDecoration(
          color: cardColor,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: borderColor),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              number,
              style: TextStyle(
                fontFamily: 'Bricolage Grotesque',
                fontWeight: FontWeight.w700,
                fontSize: 24,
                color: context.heyLane.accent,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: HeyLaneType.caption(color: mutedColor).copyWith(fontSize: 12),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

class _ProfileRow extends StatelessWidget {
  final HeyLaneIconName icon;
  final Color iconColor;
  final String title;
  final String value;
  final bool showDivider;
  final Color textColor;
  final Color mutedColor;
  final Color dividerColor;
  final Color iconBg;
  final VoidCallback? onTap;

  const _ProfileRow({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.value,
    this.showDivider = true,
    required this.textColor,
    required this.mutedColor,
    required this.dividerColor,
    required this.iconBg,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap != null
              ? () {
                  HapticFeedback.lightImpact();
                  onTap!();
                }
              : null,
          child: Container(
            height: 56,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: iconBg,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Center(child: HeyLaneIcon(icon, size: 18, color: iconColor)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Text(
                    title,
                    style: HeyLaneType.body(color: textColor).copyWith(fontSize: 15),
                  ),
                ),
                if (value.isNotEmpty) ...[
                  Text(
                    value,
                    style: HeyLaneType.caption(color: mutedColor).copyWith(fontSize: 13.5),
                  ),
                  const SizedBox(width: 8),
                ],
                HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 14, color: mutedColor),
              ],
            ),
          ),
        ),
        if (showDivider)
          Padding(
            padding: const EdgeInsets.only(left: 62, right: 16),
            child: Divider(height: 1, color: dividerColor),
          ),
      ],
    );
  }
}

class _ProfileSwitchRow extends StatelessWidget {
  final HeyLaneIconName icon;
  final IconData? materialIcon;
  final Color iconColor;
  final String title;
  final bool value;
  final Color textColor;
  final Color dividerColor;
  final Color iconBg;
  final ValueChanged<bool> onChanged;

  const _ProfileSwitchRow({
    required this.icon,
    this.materialIcon,
    required this.iconColor,
    required this.title,
    required this.value,
    required this.textColor,
    required this.dividerColor,
    required this.iconBg,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SwitchListTile.adaptive(
          contentPadding: const EdgeInsets.symmetric(horizontal: 16),
          controlAffinity: ListTileControlAffinity.trailing,
          secondary: Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Center(
              child: materialIcon != null
                  ? Icon(materialIcon, size: 18, color: iconColor)
                  : HeyLaneIcon(icon, size: 18, color: iconColor),
            ),
          ),
          title: Text(title, style: HeyLaneType.body(color: textColor)),
          value: value,
          activeTrackColor: HeyLaneColors.emerald,
          onChanged: onChanged,
        ),
        Padding(
          padding: const EdgeInsets.only(left: 62, right: 16),
          child: Divider(height: 1, color: dividerColor),
        ),
      ],
    );
  }
}
