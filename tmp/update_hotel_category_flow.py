from pathlib import Path
p = Path('mobile/customer_app/lib/features/hotel/presentation/hotel_booking_suite.dart')
s = p.read_text(encoding='utf-8')
start = s.index('        // Room Types Selection')
end = s.index('        // Guest Contact Form', start)
s = s[:start] + '''        Text('Choose a room category', key: _categoryKey, style: HeyLaneType.title3(color: context.heyLane.text)),
        const SizedBox(height: 12),
        if (_isLoadingRooms) const Center(child: CircularProgressIndicator())
        else if (_roomOptions.isEmpty)
          Text('No room categories published yet for this property.', style: HeyLaneType.body(color: context.heyLane.muted))
        else for (final entry in _roomOptions.asMap().entries)
          Card(child: ListTile(
            key: ValueKey('category-${entry.value['id']}'),
            title: Text(entry.value['name'].toString()),
            subtitle: Text('${entry.value['availableCount'] ?? 0} rooms available · ₹${entry.value['pricePerNight']} / night'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => _openCategory(entry.key, entry.value),
          )),
        if (_readyToBook) ...[
        const SizedBox(height: 16),
        TextButton(onPressed: () {
          setState(() => _readyToBook = false);
          final target = _categoryKey.currentContext;
          if (target != null) Scrollable.ensureVisible(target);
        }, child: const Text('Change room category')),
        const SizedBox(height: 8),
''' + s[end:]
needle = "          onPressed: _isSubmitting ? null : _confirmBooking,\n        ),\n      ],"
assert s.count(needle) == 1
s = s.replace(needle, "          onPressed: _isSubmitting ? null : _confirmBooking,\n        ),\n        ],\n      ],")
# The old category bottom sheet has been superseded by the retained full detail
# screen after browsing the category's numbered rooms.
start = s.index('  void _showRoomDetailsSheet(')
end = s.index('  @override\n  Widget build(BuildContext context)', start)
s = s[:start] + s[end:]
# Do not fabricate a successful booking when the server did not save one.
start = s.index('    if (!booked) {')
end = s.index('    _showToast(OwnerPreviewRuntime.current', start)
s = s[:start] + '''    if (!booked) {
      if (mounted) setState(() => _isSubmitting = false);
      _showToast('Booking could not be confirmed. Your details are kept. Please retry.');
      return;
    }

''' + s[end:]
p.write_text(s, encoding='utf-8')
