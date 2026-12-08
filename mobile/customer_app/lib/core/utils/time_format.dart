/// Formats 24-hour time tokens (e.g. "07:00", "23:00", "14:00 - 11:00")
/// into normal 12-hour AM/PM format (e.g. "7:00 AM", "11:00 PM", "2:00 PM").
String formatBusinessHours(String raw) {
  final input = raw.trim();
  if (input.isEmpty) return input;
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
