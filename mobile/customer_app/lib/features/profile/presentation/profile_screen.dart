import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';

final class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

final class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final name = TextEditingController();
  final email = TextEditingController();
  final message = TextEditingController();
  final currentPassword = TextEditingController();
  final nextPassword = TextEditingController();
  final deletePhone = TextEditingController();
  @override
  void dispose() {
    name.dispose();
    email.dispose();
    message.dispose();
    currentPassword.dispose();
    nextPassword.dispose();
    deletePhone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(profileControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.profile)),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: FilledButton(
            onPressed: () =>
                ref.read(profileControllerProvider.notifier).refresh(),
            child: Text(l10n.retry),
          ),
        ),
        data: (profile) {
          name.text = name.text.isEmpty ? profile.name : name.text;
          email.text = email.text.isEmpty ? profile.email : email.text;
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              Center(
                child: Stack(
                  children: [
                    CircleAvatar(
                      radius: 44,
                      backgroundImage: profile.avatarUrl == null
                          ? null
                          : NetworkImage(
                              ImageUrlOptimizer.getThumbnailUrl(
                                profile.avatarUrl!,
                                category: ImageCategory.logo,
                              ),
                            ),
                      child: profile.avatarUrl == null
                          ? Text(profile.name.substring(0, 1).toUpperCase())
                          : null,
                    ),
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: IconButton.filled(
                        onPressed: () async {
                          final file = await ImagePicker().pickImage(
                            source: ImageSource.gallery,
                            imageQuality: 80,
                            maxWidth: 1200,
                          );
                          if (file != null) {
                            await ref
                                .read(profileControllerProvider.notifier)
                                .upload(await file.readAsBytes(), file.name);
                          }
                        },
                        icon: const Icon(Icons.edit, size: 18),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              TextField(
                controller: name,
                decoration: InputDecoration(labelText: l10n.name),
              ),
              TextField(
                controller: email,
                decoration: InputDecoration(labelText: l10n.email),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => ref
                    .read(profileControllerProvider.notifier)
                    .updateProfile(name.text.trim(), email.text.trim()),
                child: Text(l10n.saveChanges),
              ),
              const Divider(height: 36),
              Text(
                l10n.helpSupport,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              TextField(
                controller: message,
                maxLines: 3,
                decoration: InputDecoration(labelText: l10n.supportMessage),
              ),
              OutlinedButton(
                onPressed: () => ref
                    .read(profileRepositoryProvider)
                    .sendSupport(message.text),
                child: Text(l10n.sendSupport),
              ),
              const Divider(height: 36),
              Text(
                l10n.changePassword,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              TextField(
                controller: currentPassword,
                obscureText: true,
                decoration: InputDecoration(labelText: l10n.currentPassword),
              ),
              TextField(
                controller: nextPassword,
                obscureText: true,
                decoration: InputDecoration(labelText: l10n.newPassword),
              ),
              OutlinedButton(
                onPressed: () => ref
                    .read(profileRepositoryProvider)
                    .changePassword(currentPassword.text, nextPassword.text),
                child: Text(l10n.changePassword),
              ),
              const Divider(height: 36),
              OutlinedButton(
                onPressed: () =>
                    ref.read(sessionControllerProvider.notifier).logout(),
                child: Text(l10n.logout),
              ),
              TextButton(
                onPressed: () => showDialog(
                  context: context,
                  builder: (_) => AlertDialog(
                    title: Text(l10n.deleteAccount),
                    content: TextField(
                      controller: deletePhone,
                      decoration: InputDecoration(labelText: l10n.confirmPhone),
                    ),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(context),
                        child: Text(l10n.cancel),
                      ),
                      FilledButton(
                        onPressed:
                            deletePhone.text.trim() == profile.phone ||
                                deletePhone.text.trim() ==
                                    profile.phone.replaceFirst('+91', '')
                            ? () async {
                                await ref
                                    .read(profileRepositoryProvider)
                                    .deleteAccount();
                                if (context.mounted) {
                                  Navigator.pop(context);
                                  await ref
                                      .read(sessionControllerProvider.notifier)
                                      .logout();
                                }
                              }
                            : null,
                        child: Text(l10n.deleteForever),
                      ),
                    ],
                  ),
                ),
                child: Text(
                  l10n.deleteAccount,
                  style: const TextStyle(color: Colors.red),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
