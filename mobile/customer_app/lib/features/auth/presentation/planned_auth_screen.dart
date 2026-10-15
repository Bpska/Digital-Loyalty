import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';

final class PlannedAuthScreen extends StatelessWidget {
  const PlannedAuthScreen({required this.title, super.key});
  final String title;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Text(
          AppLocalizations.of(context).authComingSoon,
          textAlign: TextAlign.center,
        ),
      ),
    ),
  );
}
