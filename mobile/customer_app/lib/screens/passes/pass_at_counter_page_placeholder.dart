import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/pass_at_counter_screen.dart';

/// PassAtCounterPage placeholder delegating directly to PassAtCounterScreen
class PassAtCounterPagePlaceholder extends StatelessWidget {
  final String? placeName;
  final String? kind;
  final String? memberName;
  final String? benefit;
  final String? validity;

  const PassAtCounterPagePlaceholder({
    super.key,
    this.placeName,
    this.kind,
    this.memberName,
    this.benefit,
    this.validity,
  });

  @override
  Widget build(BuildContext context) {
    final args = ModalRoute.of(context)?.settings.arguments;
    String name = placeName ?? 'Blueberry Cafe';
    String passKind = kind ?? 'CAFÉ PASS';
    String member = memberName ?? 'Rahul Patnaik';
    String ben = benefit ?? '10% off entire bill · Valid any day';
    String valid = validity ?? 'Valid till Mar 2027';

    if (args is Map<String, dynamic>) {
      name = args['placeName'] as String? ?? name;
      passKind = args['kind'] as String? ?? passKind;
      member = args['memberName'] as String? ?? member;
      ben = args['benefit'] as String? ?? ben;
      valid = args['validity'] as String? ?? valid;
    }

    return PassAtCounterScreen(
      placeName: name,
      kind: passKind,
      memberName: member,
      benefit: ben,
      validity: valid,
    );
  }
}
