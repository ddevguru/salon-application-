import 'package:flutter/material.dart';
import '../api_service.dart';
import '../models.dart';
import '../theme.dart';

class BookingScreen extends StatefulWidget {
  final ApiService api;
  final SalonUser user;
  final List<SalonService> services;
  final List<SalonStaff> staff;
  final String? initialServiceId;
  final VoidCallback onBooked;

  const BookingScreen({
    super.key,
    required this.api,
    required this.user,
    required this.services,
    required this.staff,
    this.initialServiceId,
    required this.onBooked,
  });

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  int _step = 0;
  String _forWho = 'myself';
  late final TextEditingController _recipientCtrl;
  late final TextEditingController _phoneCtrl;
  final Set<String> _selectedServices = {};
  String _expert = 'any';
  String _selectedDate = '';
  String _selectedTime = '';
  List<String> _busySlots = [];
  bool _submitting = false;
  bool _success = false;
  String? _error;

  static const _slots = ['10:00 am', '11:30 am', '1:00 pm', '2:30 pm', '4:00 pm', '5:30 pm'];

  @override
  void initState() {
    super.initState();
    _recipientCtrl = TextEditingController();
    _phoneCtrl = TextEditingController(text: widget.user.phone);
    if (widget.initialServiceId != null) {
      _selectedServices.add(widget.initialServiceId!);
    }
  }

  @override
  void dispose() {
    _recipientCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  List<SalonStaff> get _availableStaff => widget.staff
      .where((p) => _selectedServices.isEmpty || _selectedServices.every(p.services.contains))
      .toList();

  int get _total => widget.services
      .where((s) => _selectedServices.contains(s.id))
      .fold(0, (sum, s) => sum + s.price);

  Future<void> _loadAvailability(String date) async {
    setState(() {
      _selectedDate = date;
      _selectedTime = '';
    });
    try {
      final busy = await widget.api.fetchAvailability(date, _expert);
      if (mounted) setState(() => _busySlots = busy);
    } catch (_) {
      if (mounted) setState(() => _busySlots = []);
    }
  }

  Future<void> _next() async {
    setState(() => _error = null);
    if (_step == 0 && _forWho == 'someone' && _recipientCtrl.text.trim().isEmpty) {
      setState(() => _error = 'Please add the name of the person joining us.');
      return;
    }
    if (_step == 1 && _selectedServices.isEmpty) {
      setState(() => _error = 'Choose at least one ritual to continue.');
      return;
    }
    if (_step == 3 && (_selectedDate.isEmpty || _selectedTime.isEmpty)) {
      setState(() => _error = 'Choose a date and a time to continue.');
      return;
    }
    if (_step < 4) {
      setState(() => _step++);
      return;
    }

    setState(() => _submitting = true);
    try {
      await widget.api.createAppointment(
        recipient: _forWho == 'myself' ? widget.user.name : _recipientCtrl.text.trim(),
        phone: _phoneCtrl.text.trim(),
        services: _selectedServices.toList(),
        expert: _expert,
        date: _selectedDate,
        time: _selectedTime,
      );
      if (!mounted) return;
      setState(() => _success = true);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_success) {
      return Scaffold(
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: const BoxDecoration(
                      color: GlowColors.softPink,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.check_rounded, color: GlowColors.pink, size: 34),
                  ),
                  const SizedBox(height: 22),
                  const Text(
                    'A LITTLE SOMETHING TO LOOK FORWARD TO',
                    style: TextStyle(fontSize: 10, letterSpacing: 1.6, color: GlowColors.muted),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'It’s all yours.',
                    style: TextStyle(fontSize: 34, fontWeight: FontWeight.w600, color: GlowColors.ink),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Your appointment is saved in PostgreSQL. We can’t wait to welcome you.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: GlowColors.muted, height: 1.5),
                  ),
                  const SizedBox(height: 28),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: GlowColors.deep,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                      ),
                      onPressed: () {
                        widget.onBooked();
                        Navigator.of(context).pop();
                      },
                      child: const Text('See my appointments'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    final days = List.generate(14, (i) => DateTime.now().add(Duration(days: i + 1)));

    return Scaffold(
      appBar: AppBar(
        title: Text('Step ${_step + 1} of 5'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Center(
              child: Text(
                formatInr(_total),
                style: const TextStyle(fontWeight: FontWeight.w700, color: GlowColors.deep),
              ),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            LinearProgressIndicator(
              value: (_step + 1) / 5,
              backgroundColor: GlowColors.softPink,
              color: GlowColors.pink,
              minHeight: 3,
            ),
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 260),
                child: SingleChildScrollView(
                  key: ValueKey(_step),
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        [
                          'Who is this appointment for?',
                          'What would feel good today?',
                          'Who would you love to see?',
                          'When works for you?',
                          'Review your Glow moment',
                        ][_step],
                        style: const TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w600,
                          color: GlowColors.ink,
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (_step == 0) _buildStep0(),
                      if (_step == 1) _buildStep1(),
                      if (_step == 2) _buildStep2(),
                      if (_step == 3) _buildStep3(days),
                      if (_step == 4) _buildStep4(),
                      if (_error != null) ...[
                        const SizedBox(height: 14),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF0F3),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(_error!, style: const TextStyle(color: Color(0xFFA23251))),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
              child: Row(
                children: [
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                    ),
                    onPressed: () {
                      if (_step > 0) {
                        setState(() => _step--);
                      } else {
                        Navigator.of(context).pop();
                      }
                    },
                    child: Text(_step == 0 ? 'Cancel' : 'Back'),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: GlowColors.deep,
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                      ),
                      onPressed: _submitting ? null : _next,
                      child: Text(
                        _submitting
                            ? 'Confirming...'
                            : (_step == 4 ? 'Confirm appointment' : 'Continue'),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStep0() {
    return Column(
      children: [
        _choiceTile(
          title: 'For myself',
          subtitle: 'A little time, just for me.',
          icon: Icons.person_outline,
          selected: _forWho == 'myself',
          onTap: () => setState(() => _forWho = 'myself'),
        ),
        const SizedBox(height: 12),
        _choiceTile(
          title: 'For someone else',
          subtitle: 'Good things are even better shared.',
          icon: Icons.favorite_border,
          selected: _forWho == 'someone',
          onTap: () => setState(() => _forWho = 'someone'),
        ),
        if (_forWho == 'someone') ...[
          const SizedBox(height: 16),
          TextField(
            controller: _recipientCtrl,
            decoration: const InputDecoration(labelText: 'Guest’s name'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneCtrl,
            keyboardType: TextInputType.phone,
            decoration: const InputDecoration(labelText: 'Guest’s phone (optional)'),
          ),
        ],
      ],
    );
  }

  Widget _buildStep1() {
    return Column(
      children: widget.services.map((s) {
        final selected = _selectedServices.contains(s.id);
        return GestureDetector(
          onTap: () => setState(() {
            if (selected) {
              _selectedServices.remove(s.id);
            } else {
              _selectedServices.add(s.id);
            }
          }),
          child: Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: selected ? GlowColors.pink : GlowColors.border, width: selected ? 1.6 : 1),
            ),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: Image.network(s.image, width: 70, height: 70, fit: BoxFit.cover),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${s.category.toUpperCase()} · ${s.duration} MIN',
                        style: const TextStyle(fontSize: 9, letterSpacing: 1.2, color: GlowColors.pink, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 4),
                      Text(s.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                      const SizedBox(height: 4),
                      Text(formatInr(s.price), style: const TextStyle(fontWeight: FontWeight.w700, color: GlowColors.deep)),
                    ],
                  ),
                ),
                Icon(
                  selected ? Icons.check_circle : Icons.add_circle_outline,
                  color: selected ? GlowColors.pink : GlowColors.muted,
                ),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildStep2() {
    return Column(
      children: [
        _choiceTile(
          title: 'Any available expert',
          subtitle: 'We’ll find your perfect match.',
          icon: Icons.auto_awesome,
          selected: _expert == 'any',
          onTap: () => setState(() => _expert = 'any'),
        ),
        const SizedBox(height: 10),
        ..._availableStaff.map(
          (p) => Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _choiceTile(
              title: p.name,
              subtitle: '${p.role} · ★ ${p.rating}',
              imageUrl: p.image,
              selected: _expert == p.id,
              onTap: () => setState(() => _expert = p.id),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStep3(List<DateTime> days) {
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 86,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: days.length,
            separatorBuilder: (_, __) => const SizedBox(width: 10),
            itemBuilder: (_, idx) {
              final d = days[idx];
              final iso = d.toIso8601String().substring(0, 10);
              final selected = _selectedDate == iso;
              return GestureDetector(
                onTap: () => _loadAvailability(iso),
                child: Container(
                  width: 64,
                  decoration: BoxDecoration(
                    color: selected ? GlowColors.softPink : Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: selected ? GlowColors.pink : GlowColors.border),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(weekdays[d.weekday - 1], style: const TextStyle(fontSize: 10, color: GlowColors.muted)),
                      const SizedBox(height: 4),
                      Text('${d.day}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: GlowColors.deep)),
                      Text(months[d.month - 1], style: const TextStyle(fontSize: 10, color: GlowColors.muted)),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        if (_selectedDate.isNotEmpty) ...[
          const SizedBox(height: 22),
          const Text(
            'AVAILABLE TIMES (IST)',
            style: TextStyle(fontSize: 10, letterSpacing: 1.5, fontWeight: FontWeight.w700, color: GlowColors.muted),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: _slots.map((slot) {
              final busy = _busySlots.contains(slot);
              final selected = _selectedTime == slot;
              return ChoiceChip(
                label: Text(slot),
                selected: selected,
                onSelected: busy ? null : (_) => setState(() => _selectedTime = slot),
                selectedColor: GlowColors.deep,
                labelStyle: TextStyle(
                  color: busy
                      ? GlowColors.muted
                      : (selected ? Colors.white : GlowColors.deep),
                  decoration: busy ? TextDecoration.lineThrough : null,
                ),
              );
            }).toList(),
          ),
        ],
      ],
    );
  }

  Widget _buildStep4() {
    final chosen = widget.services.where((s) => _selectedServices.contains(s.id)).toList();
    final artistName = _expert == 'any'
        ? 'Any available expert'
        : widget.staff.firstWhere((p) => p.id == _expert, orElse: () => widget.staff.first).name;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: GlowColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('YOUR RITUALS', style: TextStyle(fontSize: 10, letterSpacing: 1.5, color: GlowColors.pink, fontWeight: FontWeight.w700)),
          const SizedBox(height: 10),
          ...chosen.map(
            (s) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('${s.name} (${s.duration} min)'),
                  Text(formatInr(s.price), style: const TextStyle(fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
          const Divider(height: 24),
          _reviewRow('Guest', _forWho == 'myself' ? widget.user.name : _recipientCtrl.text.trim()),
          _reviewRow('Artist', artistName),
          _reviewRow('Date & time', '$_selectedDate · $_selectedTime'),
          const Divider(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Estimated total', style: TextStyle(fontWeight: FontWeight.w600)),
              Text(formatInr(_total), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: GlowColors.deep)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _reviewRow(String label, String val) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: const TextStyle(color: GlowColors.muted)),
            Text(val, style: const TextStyle(fontWeight: FontWeight.w600)),
          ],
        ),
      );

  Widget _choiceTile({
    required String title,
    required String subtitle,
    IconData? icon,
    String? imageUrl,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: selected ? GlowColors.pink : GlowColors.border, width: selected ? 1.6 : 1),
        ),
        child: Row(
          children: [
            if (imageUrl != null)
              ClipOval(child: Image.network(imageUrl, width: 44, height: 44, fit: BoxFit.cover))
            else
              CircleAvatar(
                radius: 22,
                backgroundColor: GlowColors.softPink,
                child: Icon(icon ?? Icons.auto_awesome, color: GlowColors.pink, size: 20),
              ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                  Text(subtitle, style: const TextStyle(fontSize: 12, color: GlowColors.muted)),
                ],
              ),
            ),
            Icon(
              selected ? Icons.check_circle : Icons.radio_button_unchecked,
              color: selected ? GlowColors.pink : GlowColors.muted,
            ),
          ],
        ),
      ),
    );
  }
}

