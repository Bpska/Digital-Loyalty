import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

/// Top-level bookable hotel screen matching the reference flagship design
class BookHotelsScreen extends ConsumerStatefulWidget {
  const BookHotelsScreen({super.key});

  @override
  ConsumerState<BookHotelsScreen> createState() => _BookHotelsScreenState();
}

class _BookHotelsScreenState extends ConsumerState<BookHotelsScreen> {
  // Stay type toggle: 0 = Long Stay, 1 = Hourly Stay
  int _stayTypeIndex = 1; // Defaults to Hourly Stay as shown in screenshot

  final TextEditingController _locationController =
      TextEditingController(text: 'Puri, Odisha');

  DateTime _selectedDate = DateTime.now().add(const Duration(hours: 1));
  TimeOfDay _selectedTime = const TimeOfDay(hour: 2, minute: 0);

  int _rooms = 1;
  int _adults = 2;

  String? _selectedPriceFilter;
  String? _selectedFlagshipFilter;
  int _offersTabIndex = 0; // 0 = Hotels, 1 = Bank Offers

  final ScrollController _scrollController = ScrollController();
  final GlobalKey _hotelListKey = GlobalKey();

  final List<String> _priceFilters = [
    '₹100 - 1000',
    '₹1001 - 2000',
    '₹2001 - 3000',
    '₹3001 - 5000',
    '₹5000+',
  ];

  final List<Map<String, dynamic>> _flagships = [
    {
      'id': 'lords',
      'name': 'Lords Hotels & Resorts',
      'brand': 'Lords',
      'logo': '👑 Lords',
      'subtitle': 'HOTELS & RESORTS',
      'bannerColor': const Color(0xFFC62828),
      'image':
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'treebo',
      'name': 'Treebo Trend & Club',
      'brand': 'treebo',
      'logo': '🌿 treebo',
      'subtitle': 'VERIFIED STAYS',
      'bannerColor': const Color(0xFF00897B),
      'image':
          'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'oyo',
      'name': 'OYO Rooms & Flagship',
      'brand': 'OYO',
      'logo': 'OYO',
      'subtitle': 'SUPER VALUE',
      'bannerColor': const Color(0xFFEE2E24),
      'image':
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'mayfair',
      'name': 'Mayfair Lagoon & Heritage',
      'brand': 'Mayfair',
      'logo': '⚜️ MAYFAIR',
      'subtitle': 'LUXURY RESORT',
      'bannerColor': const Color(0xFF0F2537),
      'image':
          'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=600&q=80',
    },
    {
      'id': 'swosti',
      'name': 'Swosti Premium & Chilika',
      'brand': 'Swosti',
      'logo': '✨ SWOSTI',
      'subtitle': 'PREMIUM SUITES',
      'bannerColor': const Color(0xFF303F9F),
      'image':
          'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
    },
  ];

  @override
  void dispose() {
    _locationController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToHotels() {
    FocusScope.of(context).unfocus();
    final ctx = _hotelListKey.currentContext;
    if (ctx != null) {
      Scrollable.ensureVisible(
        ctx,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOut,
      );
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF0066FF),
              onPrimary: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null) {
      setState(() {
        _selectedDate = picked;
      });
    }
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF0066FF),
              onPrimary: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null) {
      setState(() {
        _selectedTime = picked;
      });
    }
  }

  void _showRoomGuestSelector() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        int tempRooms = _rooms;
        int tempAdults = _adults;
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: const EdgeInsets.all(20.0),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Rooms & Guests',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Rooms', style: TextStyle(fontWeight: FontWeight.w700)),
                          Text('Up to 4 rooms', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                        ],
                      ),
                      Row(
                        children: [
                          IconButton(
                            onPressed: tempRooms > 1
                                ? () => setModalState(() => tempRooms--)
                                : null,
                            icon: const Icon(Icons.remove_circle_outline_rounded),
                          ),
                          Text('$tempRooms', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          IconButton(
                            onPressed: tempRooms < 4
                                ? () => setModalState(() => tempRooms++)
                                : null,
                            icon: const Icon(Icons.add_circle_outline_rounded),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Adults', style: TextStyle(fontWeight: FontWeight.w700)),
                          Text('Age 12+ years', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                        ],
                      ),
                      Row(
                        children: [
                          IconButton(
                            onPressed: tempAdults > 1
                                ? () => setModalState(() => tempAdults--)
                                : null,
                            icon: const Icon(Icons.remove_circle_outline_rounded),
                          ),
                          Text('$tempAdults', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          IconButton(
                            onPressed: tempAdults < 10
                                ? () => setModalState(() => tempAdults++)
                                : null,
                            icon: const Icon(Icons.add_circle_outline_rounded),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0066FF),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: () {
                        setState(() {
                          _rooms = tempRooms;
                          _adults = tempAdults;
                        });
                        Navigator.pop(ctx);
                      },
                      child: const Text('Apply Selection', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Color _parseColor(String colorStr, Color fallback) {
    try {
      if (colorStr.startsWith('#')) {
        final hex = colorStr.replaceFirst('#', '');
        if (hex.length == 6) {
          return Color(int.parse('0xFF$hex'));
        }
      }
    } catch (_) {}
    return fallback;
  }

  @override
  Widget build(BuildContext context) {
    final propertiesAsync = ref.watch(publicHotelPropertiesProvider);
    final flagshipsAsync = ref.watch(hotelFlagshipsProvider);
    final offersAsync = ref.watch(hotelOffersProvider);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        elevation: 0,
        scrolledUnderElevation: 1,
        backgroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20, color: Color(0xFF0F172A)),
          onPressed: () {
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else {
              context.go('/');
            }
          },
        ),
        centerTitle: true,
        title: const Text(
          'Book Hotels',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            color: Color(0xFF0F172A),
            letterSpacing: -0.3,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.favorite_border_rounded, color: Color(0xFF0F172A)),
            tooltip: 'Wishlist & Saved Hotels',
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('❤️ Saved to your Hotel Wishlist!'),
                  duration: Duration(seconds: 2),
                ),
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        controller: _scrollController,
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. HERO SEARCH CARD
            _buildSearchCard(),

            const SizedBox(height: 24),

            // 2. FLAGSHIP HOTELS SECTION
            _buildFlagshipHotelsSection(flagshipsAsync),

            const SizedBox(height: 24),

            // 3. OFFERS FOR YOU SECTION
            _buildOffersSection(offersAsync),

            const SizedBox(height: 28),

            // 4. LIVE VERIFIED HOTELS FROM API
            _buildLiveHotelsHeader(),
            const SizedBox(height: 12),
            _buildPropertiesList(propertiesAsync),
          ],
        ),
      ),
    );
  }

  /// 1. Main Search Card matching the screenshot
  Widget _buildSearchCard() {
    final dateFormat = DateFormat('EEE, dd MMM');
    final formattedDate = dateFormat.format(_selectedDate);

    final hour = _selectedTime.hourOfPeriod == 0 ? 12 : _selectedTime.hourOfPeriod;
    final minute = _selectedTime.minute.toString().padLeft(2, '0');
    final period = _selectedTime.period == DayPeriod.am ? 'AM' : 'PM';
    final formattedTime = '$hour:$minute $period';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Segmented Stay Type Toggle
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Container(
              height: 44,
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(24),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: InkWell(
                      onTap: () => setState(() => _stayTypeIndex = 0),
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        decoration: BoxDecoration(
                          color: _stayTypeIndex == 0 ? Colors.white : Colors.transparent,
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: _stayTypeIndex == 0
                              ? [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.06),
                                    blurRadius: 4,
                                    offset: const Offset(0, 2),
                                  ),
                                ]
                              : null,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'Long Stay',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight:
                                _stayTypeIndex == 0 ? FontWeight.w700 : FontWeight.w600,
                            color: _stayTypeIndex == 0
                                ? const Color(0xFF0F172A)
                                : const Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: InkWell(
                      onTap: () => setState(() => _stayTypeIndex = 1),
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        decoration: BoxDecoration(
                          color: _stayTypeIndex == 1 ? Colors.white : Colors.transparent,
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: _stayTypeIndex == 1
                              ? [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.06),
                                    blurRadius: 4,
                                    offset: const Offset(0, 2),
                                  ),
                                ]
                              : null,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'Hourly Stay',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight:
                                _stayTypeIndex == 1 ? FontWeight.w700 : FontWeight.w600,
                            color: _stayTypeIndex == 1
                                ? const Color(0xFF0F172A)
                                : const Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const Divider(height: 1, color: Color(0xFFF1F5F9)),

          // Location Row with "Near Me"
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              children: [
                const Icon(Icons.location_on_outlined, color: Color(0xFF475569), size: 22),
                const SizedBox(width: 12),
                Expanded(
                  child: TextField(
                    controller: _locationController,
                    onChanged: (val) => setState(() {}),
                    decoration: const InputDecoration(
                      hintText: 'Enter city, area or property name',
                      hintStyle: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF94A3B8),
                      ),
                      border: InputBorder.none,
                      isDense: true,
                      contentPadding: EdgeInsets.zero,
                    ),
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                ),
                InkWell(
                  onTap: () {
                    setState(() {
                      _locationController.text = 'Bhubaneswar, Odisha';
                    });
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('📍 Location updated to Near Me (Bhubaneswar)!'),
                        duration: Duration(seconds: 2),
                      ),
                    );
                  },
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.gps_fixed_rounded, size: 14, color: Color(0xFF334155)),
                        SizedBox(width: 4),
                        Text(
                          'Near Me',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF334155),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          const Divider(height: 1, color: Color(0xFFF1F5F9)),

          // Date & Time Row (Two Columns)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              children: [
                // Date Column
                Expanded(
                  child: InkWell(
                    onTap: _pickDate,
                    child: Row(
                      children: [
                        const Icon(Icons.calendar_today_outlined, size: 18, color: Color(0xFF475569)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            formattedDate,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF0F172A),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Container(
                  height: 24,
                  width: 1,
                  color: const Color(0xFFE2E8F0),
                  margin: const EdgeInsets.symmetric(horizontal: 8),
                ),
                // Time Column
                Expanded(
                  child: InkWell(
                    onTap: _pickTime,
                    child: Row(
                      children: [
                        const Icon(Icons.access_time_rounded, size: 18, color: Color(0xFF475569)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            formattedTime,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF0F172A),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          const Divider(height: 1, color: Color(0xFFF1F5F9)),

          // Room & Guests Row
          InkWell(
            onTap: _showRoomGuestSelector,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(
                children: [
                  const Icon(Icons.people_outline_rounded, size: 20, color: Color(0xFF475569)),
                  const SizedBox(width: 10),
                  Text(
                    '$_rooms Room • $_adults Adults',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const Divider(height: 1, color: Color(0xFFF1F5F9)),

          // Price Filter Section
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Price Filter',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF64748B),
                  ),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: _priceFilters.map((filter) {
                      final isSelected = _selectedPriceFilter == filter;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: InkWell(
                          onTap: () {
                            setState(() {
                              _selectedPriceFilter = isSelected ? null : filter;
                            });
                          },
                          borderRadius: BorderRadius.circular(20),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: isSelected ? const Color(0xFFEFF6FF) : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: isSelected ? const Color(0xFF0066FF) : const Color(0xFFE2E8F0),
                                width: isSelected ? 1.5 : 1,
                              ),
                            ),
                            child: Text(
                              filter,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
                                color: isSelected ? const Color(0xFF0066FF) : const Color(0xFF334155),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),

          // Big Search Hotels Button
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
            child: SizedBox(
              height: 50,
              child: ElevatedButton.icon(
                onPressed: _scrollToHotels,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0066FF),
                  foregroundColor: Colors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                icon: const Icon(Icons.search_rounded, size: 20),
                label: const Text(
                  'Search Hotels',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 2. "Flagship Hotels" Section matching the screenshot & dynamically loaded from API
  Widget _buildFlagshipHotelsSection(AsyncValue<List<HotelFlagship>> flagshipsAsync) {
    final flagships = flagshipsAsync.value ?? const [];
    if (flagships.isEmpty && !flagshipsAsync.isLoading) {
      return const SizedBox.shrink();
    }
    final items = flagships.map((f) => {
      'id': f.id,
      'name': f.name,
      'brand': f.brand,
      'logo': f.logo,
      'subtitle': f.subtitle,
      'bannerColor': _parseColor(f.bannerColor, const Color(0xFFC62828)),
      'image': f.image,
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Flagship Hotels',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            color: Color(0xFF0F172A),
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 180,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            itemCount: items.length,
            itemBuilder: (context, index) {
              final item = items[index];
              final isSelected = _selectedFlagshipFilter == item['id'];
              return Container(
                width: 135,
                margin: const EdgeInsets.only(right: 12),
                child: InkWell(
                  onTap: () {
                    setState(() {
                      _selectedFlagshipFilter = isSelected ? null : (item['id'] as String);
                    });
                    _scrollToHotels();
                  },
                  borderRadius: BorderRadius.circular(16),
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: isSelected ? const Color(0xFF0066FF) : const Color(0xFFE2E8F0),
                        width: isSelected ? 2 : 1,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.04),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // Top Image
                        Expanded(
                          flex: 11,
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              Image.network(
                                item['image'] as String,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) => Container(
                                  color: const Color(0xFFCBD5E1),
                                  child: const Icon(Icons.hotel_rounded, color: Colors.white70),
                                ),
                              ),
                              if (isSelected)
                                Container(
                                  color: const Color(0xFF0066FF).withOpacity(0.3),
                                  alignment: Alignment.topRight,
                                  padding: const EdgeInsets.all(6),
                                  child: const Icon(Icons.check_circle_rounded, color: Colors.white, size: 20),
                                ),
                            ],
                          ),
                        ),
                        // Bottom curved banner
                        Container(
                          height: 52,
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: item['bannerColor'] as Color,
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(14),
                            ),
                          ),
                          alignment: Alignment.center,
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                item['logo'] as String,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                  letterSpacing: -0.2,
                                ),
                              ),
                              Text(
                                item['subtitle'] as String,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 8,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white70,
                                  letterSpacing: 0.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  /// 3. "Offers For You" Section matching the screenshot & dynamically loaded from API
  Widget _buildOffersSection(AsyncValue<List<HotelOffer>> offersAsync) {
    final allOffers = offersAsync.value ?? const [];
    final hotelOffers = allOffers.where((o) => o.category == 'HOTEL').toList();
    final bankOffers = allOffers.where((o) => o.category == 'BANK').toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Offers For You',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: Color(0xFF0F172A),
                letterSpacing: -0.3,
              ),
            ),
            InkWell(
              onTap: () {
                context.push('/offers');
              },
              child: const Row(
                children: [
                  Text(
                    'View All',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF0066FF),
                    ),
                  ),
                  SizedBox(width: 2),
                  Icon(Icons.chevron_right_rounded, size: 16, color: Color(0xFF0066FF)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Tabs: [Hotels] [Bank Offers]
        Row(
          children: [
            InkWell(
              onTap: () => setState(() => _offersTabIndex = 0),
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                decoration: BoxDecoration(
                  color: _offersTabIndex == 0 ? const Color(0xFF0066FF) : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _offersTabIndex == 0 ? const Color(0xFF0066FF) : const Color(0xFFE2E8F0),
                  ),
                ),
                child: Text(
                  'Hotels',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _offersTabIndex == 0 ? Colors.white : const Color(0xFF475569),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              onTap: () => setState(() => _offersTabIndex = 1),
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                decoration: BoxDecoration(
                  color: _offersTabIndex == 1 ? const Color(0xFF0066FF) : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _offersTabIndex == 1 ? const Color(0xFF0066FF) : const Color(0xFFE2E8F0),
                  ),
                ),
                child: Text(
                  'Bank Offers',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _offersTabIndex == 1 ? Colors.white : const Color(0xFF475569),
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Promo Banners Carousel
        SizedBox(
          height: 185,
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              // Hotel offers (shown when Hotels tab is selected)
              if (_offersTabIndex == 0) ...[
                if (hotelOffers.isNotEmpty)
                  ...hotelOffers.map((offer) {
                    final g1 = offer.bannerGradient.isNotEmpty
                        ? _parseColor(offer.bannerGradient[0], const Color(0xFF881337))
                        : const Color(0xFF881337);
                    final g2 = offer.bannerGradient.length > 1
                        ? _parseColor(offer.bannerGradient[1], const Color(0xFFBE123C))
                        : const Color(0xFFBE123C);
                    return Padding(
                      padding: const EdgeInsets.only(right: 12),
                      child: _buildHotelSaleBanner(
                        title: offer.title,
                        subtitle: offer.description,
                        code: offer.code,
                        badgeText: offer.tag,
                        dateRange: 'Valid Now',
                        gradientColors: [g1, g2],
                      ),
                    );
                  })
                else
                  Padding(
                    padding: const EdgeInsets.only(right: 12),
                    child: _buildHotelSaleBanner(
                      title: 'Flat 85% Off',
                      subtitle: 'on Hotels',
                      code: 'IXIDIWALI',
                      badgeText: 'JAGMAG STAY SALE',
                      dateRange: '4-9 Nov',
                      gradientColors: [const Color(0xFF881337), const Color(0xFFBE123C)],
                    ),
                  ),
              ],

              // Bank offers (shown right next to hotel offers as in screenshot, or exclusively in Bank Offers tab)
              if (bankOffers.isNotEmpty)
                ...bankOffers.map((offer) {
                  final color = offer.bannerGradient.isNotEmpty
                      ? _parseColor(offer.bannerGradient.last, const Color(0xFF1E3A8A))
                      : const Color(0xFF1E3A8A);
                  return Padding(
                    padding: const EdgeInsets.only(right: 12),
                    child: _buildBankOfferBanner(
                      bankName: offer.bankName ?? 'BANK OFFER',
                      bankColor: color,
                      discount: offer.title,
                      description: offer.description,
                    ),
                  );
                })
              else ...[
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: _buildBankOfferBanner(
                    bankName: 'RBL BANK',
                    bankColor: const Color(0xFF1E3A8A),
                    discount: 'Flat 10% Off',
                    description: 'on Domestic Hotels with RBL Bank Credit Cards',
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: _buildBankOfferBanner(
                    bankName: 'HDFC BANK',
                    bankColor: const Color(0xFF004C8F),
                    discount: 'Up to ₹2,500 Off',
                    description: 'Instant Discount on HDFC Credit & Debit Cards',
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHotelSaleBanner({
    required String title,
    required String subtitle,
    required String code,
    required String badgeText,
    required String dateRange,
    required List<Color> gradientColors,
  }) {
    return Container(
      width: 290,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: gradientColors,
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: gradientColors.first.withOpacity(0.3),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            right: -10,
            bottom: -10,
            child: Opacity(
              opacity: 0.15,
              child: const Icon(Icons.hotel_class_rounded, size: 100, color: Colors.white),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                      letterSpacing: -0.5,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Colors.white70,
                    ),
                  ),
                ],
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.white38),
                      ),
                      child: Text(
                        'Code: $code',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFBBF24),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      dateRange,
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        color: Color(0xFF78350F),
                      ),
                    ),
                  ),
                ],
              ),
              const Text(
                'T&C Apply • Limited period offer',
                style: TextStyle(fontSize: 9, color: Colors.white60),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBankOfferBanner({
    required String bankName,
    required Color bankColor,
    required String discount,
    required String description,
  }) {
    return Container(
      width: 260,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Container(
                width: 14,
                height: 14,
                decoration: BoxDecoration(color: bankColor, shape: BoxShape.circle),
              ),
              const SizedBox(width: 6),
              Text(
                bankName,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w900,
                  color: bankColor,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                discount,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 3),
              Text(
                description,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF64748B),
                  height: 1.3,
                ),
              ),
            ],
          ),
          const Text(
            'Terms & Conditions Apply',
            style: TextStyle(fontSize: 9, color: Color(0xFF94A3B8)),
          ),
        ],
      ),
    );
  }

  /// 4. Live Hotels section header with active filter reset
  Widget _buildLiveHotelsHeader() {
    return Row(
      key: _hotelListKey,
      children: [
        const Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Available Hotels & Stays',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF0F172A),
                  letterSpacing: -0.3,
                ),
              ),
              Text(
                'Live rates directly from Business PMS',
                style: TextStyle(
                  fontSize: 12,
                  color: Color(0xFF64748B),
                ),
              ),
            ],
          ),
        ),
        if (_selectedPriceFilter != null || _selectedFlagshipFilter != null)
          TextButton.icon(
            onPressed: () {
              setState(() {
                _selectedPriceFilter = null;
                _selectedFlagshipFilter = null;
              });
            },
            icon: const Icon(Icons.clear_rounded, size: 14),
            label: const Text('Reset Filters', style: TextStyle(fontSize: 12)),
          ),
      ],
    );
  }

  /// 4. Live Hotel Properties List rendered from API
  Widget _buildPropertiesList(AsyncValue<List<HotelProperty>> propertiesAsync) {
    return propertiesAsync.when(
      loading: () => const Center(
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: 40),
          child: CircularProgressIndicator(color: Color(0xFF0066FF)),
        ),
      ),
      error: (err, _) => _buildFallbackLiveHotels(),
      data: (properties) {
        if (properties.isEmpty) {
          return _buildFallbackLiveHotels();
        }

        // Apply filters
        var filtered = properties.where((p) {
          // Location filter
          final loc = _locationController.text.trim().toLowerCase();
          if (loc.isNotEmpty) {
            final matchName = p.name.toLowerCase().contains(loc);
            final matchCity = p.city.toLowerCase().contains(loc);
            final matchAddress = p.address.toLowerCase().contains(loc);
            if (!matchName && !matchCity && !matchAddress) return false;
          }

          // Flagship filter
          if (_selectedFlagshipFilter != null) {
            final f = _selectedFlagshipFilter!.toLowerCase();
            final matches = p.name.toLowerCase().contains(f) ||
                p.tagline.toLowerCase().contains(f);
            if (!matches) return false;
          }

          // Price filter
          if (_selectedPriceFilter != null) {
            final price = p.startingPrice;
            if (_selectedPriceFilter == '₹100 - 1000' && (price < 100 || price > 1000)) return false;
            if (_selectedPriceFilter == '₹1001 - 2000' && (price < 1001 || price > 2000)) return false;
            if (_selectedPriceFilter == '₹2001 - 3000' && (price < 2001 || price > 3000)) return false;
            if (_selectedPriceFilter == '₹3001 - 5000' && (price < 3001 || price > 5000)) return false;
            if (_selectedPriceFilter == '₹5000+' && price < 5001) return false;
          }

          return true;
        }).toList();

        if (filtered.isEmpty) {
          filtered = properties; // Fallback to all if strict filter has 0
        }

        return Column(
          children: filtered.map((property) => _buildHotelCard(property)).toList(),
        );
      },
    );
  }

  Widget _buildFallbackLiveHotels() {
    final fallbacks = [
      const HotelProperty(
        id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        name: 'Hotel Kalinga Residency, Puri',
        city: 'Puri',
        address: 'VIP Road, Near Golden Beach, Puri 752001',
        tagline: 'Premium beachfront stay with digital check-in & ocean suites',
        starRating: 4.9,
        reviewScore: 4.9,
        reviewCount: 1420,
        startingPrice: 2499.0,
        heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        amenities: ['Beachfront Access', 'Ocean Suites', 'Free Breakfast (CP)', 'Swimming Pool'],
      ),
      const HotelProperty(
        id: 'mayfair-lagoon-bbsr',
        name: 'Mayfair Lagoon Staycation',
        city: 'Bhubaneswar',
        address: 'Jaydev Vihar, Bhubaneswar 751013',
        tagline: 'Eco-luxury villa resort with lagoon view & multi-cuisine dining',
        starRating: 4.8,
        reviewScore: 4.8,
        reviewCount: 1240,
        startingPrice: 4200.0,
        heroImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
        amenities: ['Eco Resort', 'Swimming Pool', 'Breakfast Included', 'Spa & Wellness'],
      ),
      const HotelProperty(
        id: 'swosti-premium-bbsr',
        name: 'Swosti Premium Hotel & Suites',
        city: 'Bhubaneswar',
        address: 'Puri-Cuttack Road, Bhubaneswar 751006',
        tagline: 'Grand conference hotel with luxury suites and airport shuttle',
        starRating: 4.7,
        reviewScore: 4.6,
        reviewCount: 890,
        startingPrice: 3100.0,
        heroImage: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
        amenities: ['Business Center', 'Free Airport Shuttle', 'Gym', 'Bar & Lounge'],
      ),
    ];

    return Column(
      children: fallbacks.map((property) => _buildHotelCard(property)).toList(),
    );
  }

  Widget _buildHotelCard(HotelProperty property) {
    final currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0);
    final isHourly = _stayTypeIndex == 1;
    final price = isHourly
        ? (property.hourlyRate > 0 ? property.hourlyRate : 999.0)
        : (property.startingPrice > 0 ? property.startingPrice : 2499.0);
    final originalPrice = (price * 1.25).roundToDouble();

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Image with badge
          Stack(
            children: [
              SizedBox(
                height: 180,
                width: double.infinity,
                child: Image.network(
                  property.heroImage,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    color: const Color(0xFFE2E8F0),
                    child: const Icon(Icons.hotel_rounded, size: 48, color: Color(0xFF94A3B8)),
                  ),
                ),
              ),
              Positioned(
                top: 12,
                left: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F172A).withOpacity(0.85),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.verified_rounded, size: 14, color: Color(0xFF38BDF8)),
                      const SizedBox(width: 4),
                      Text(
                        isHourly
                            ? (property.hourlyStayAvailable ? 'Hourly (${property.hourlyPackHours}h Pack) PMS' : 'Nightly Only')
                            : 'Verified Partner',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Positioned(
                top: 12,
                right: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.9),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.star_rounded, size: 16, color: Color(0xFFF59E0B)),
                      const SizedBox(width: 2),
                      Text(
                        property.reviewScore.toStringAsFixed(1),
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Details content
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            property.name,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF0F172A),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              const Icon(Icons.location_on_outlined, size: 14, color: Color(0xFF64748B)),
                              const SizedBox(width: 2),
                              Expanded(
                                child: Text(
                                  property.address,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: Color(0xFF64748B),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 10),

                // Amenities chips
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: property.amenities.take(3).map((amenity) {
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        amenity,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF475569),
                        ),
                      ),
                    );
                  }).toList(),
                ),

                const SizedBox(height: 14),
                const Divider(height: 1, color: Color(0xFFF1F5F9)),
                const SizedBox(height: 12),

                // Price and CTA button
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              currency.format(originalPrice),
                              style: const TextStyle(
                                fontSize: 12,
                                decoration: TextDecoration.lineThrough,
                                color: Color(0xFF94A3B8),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: const Color(0xFFDCFCE7),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: const Text(
                                '20% OFF',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF16A34A),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.baseline,
                          textBaseline: TextBaseline.alphabetic,
                          children: [
                            Text(
                              currency.format(price),
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF0F172A),
                              ),
                            ),
                            Text(
                              isHourly ? ' / ${property.hourlyPackHours} hrs' : ' / night',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0066FF),
                        foregroundColor: Colors.white,
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      ),
                      onPressed: () {
                        context.push('/hotel/detail/${property.id}');
                      },
                      child: const Row(
                        children: [
                          Text(
                            'View Rooms',
                            style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                          ),
                          SizedBox(width: 4),
                          Icon(Icons.arrow_forward_rounded, size: 14),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
