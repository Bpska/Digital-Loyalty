/// Formats opening-hours strings according to the business owner's chosen
/// clock preference (`'12h'` AM/PM or `'24h'` HH:mm).
String formatBusinessHours(String raw, {String? timeFormat}) {
  final input = raw.trim();
  if (input.isEmpty) return input;
  final use24h = timeFormat?.trim().toLowerCase() == '24h';

  if (use24h) {
    // Convert any 12-hour tokens (e.g. "7:00 AM", "11:00 PM") into 24h HH:mm.
    final amPmRegex = RegExp(
      r'\b(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([AaPp][Mm])\b',
    );
    var out = input.replaceAllMapped(amPmRegex, (m) {
      final rawHour = int.tryParse(m.group(1) ?? '');
      final minute = int.tryParse(m.group(2) ?? '0');
      final period = (m.group(3) ?? '').toUpperCase();
      if (rawHour == null || minute == null || rawHour < 1 || rawHour > 12 || minute > 59) {
        return m.group(0)!;
      }
      var h24 = rawHour % 12;
      if (period == 'PM') h24 += 12;
      return '${h24.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')}';
    });
    // Ensure any 24h HH:mm(:ss) token is zero-padded HH:mm.
    final plainRegex = RegExp(r'\b(\d{1,2}):(\d{2})(?::\d{2})?\b');
    out = out.replaceAllMapped(plainRegex, (m) {
      final hour = int.tryParse(m.group(1) ?? '');
      final minute = int.tryParse(m.group(2) ?? '');
      if (hour == null || minute == null || hour > 23 || minute > 59) {
        return m.group(0)!;
      }
      return '${hour.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')}';
    });
    return out;
  }

  // Match HH:mm (with optional seconds) not already followed by AM/PM.
  final regex = RegExp(
    r'\b(\d{1,2}):(\d{2})(?::\d{2})?(?!\s*[AaPp][Mm])\b',
  );
  return input.replaceAllMapped(regex, (m) {
    final hour = int.tryParse(m.group(1) ?? '');
    final minute = int.tryParse(m.group(2) ?? '');
    if (hour == null || minute == null || hour > 23 || minute > 59) {
      return m.group(0)!;
    }
    final period = hour >= 12 ? 'PM' : 'AM';
    final h12 = hour % 12 == 0 ? 12 : hour % 12;
    final minStr = minute.toString().padLeft(2, '0');
    return '$h12:$minStr $period';
  });
}
