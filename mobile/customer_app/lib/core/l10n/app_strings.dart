import 'package:flutter/widgets.dart';

import 'package:scanloyal_customer/core/l10n/hindi_strings.dart';
import 'package:scanloyal_customer/core/l10n/odia_strings.dart';

/// Translate interface copy only; merchant content and user messages stay intact.
String translateCopy(String source, String languageCode,
    [Map<String, Object?> parameters = const {}]) {
  var result = switch (languageCode) {
    'or' => odiaStrings[source] ?? source,
    'hi' => hindiStrings[source] ?? source,
    _ => source,
  };
  for (final parameter in parameters.entries) {
    result = result.replaceAll('{${parameter.key}}', '${parameter.value ?? ''}');
  }
  return result;
}

extension AppStrings on BuildContext {
  String tr(String source, [Map<String, Object?> parameters = const {}]) =>
      translateCopy(source, Localizations.maybeLocaleOf(this)?.languageCode ?? 'en',
          parameters);
}
