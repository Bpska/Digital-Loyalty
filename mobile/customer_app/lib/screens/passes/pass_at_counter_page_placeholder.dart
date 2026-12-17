import 'package:scanloyal_customer/core/theme/flutter_material.dart';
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
    String name = placeName ?? 'Pass';
    String passKind = kind ?? 'MEMBERSHIP PASS';
    String member = memberName ?? 'Member';
    String ben = benefit ?? 'Member benefit';
    String valid = validity ?? 'Active';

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
