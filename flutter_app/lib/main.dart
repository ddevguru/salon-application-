import 'package:flutter/material.dart';
import 'api_service.dart';
import 'models.dart';
import 'screens/auth_screen.dart';
import 'screens/booking_screen.dart';
import 'screens/onboarding_screen.dart';
import 'screens/splash_screen.dart';
import 'theme.dart';

void main() {
  runApp(const GlowSalonApp());
}

enum _AppStage { splash, onboarding, auth, shell }

class GlowSalonApp extends StatefulWidget {
  const GlowSalonApp({super.key});

  @override
  State<GlowSalonApp> createState() => _GlowSalonAppState();
}

class _GlowSalonAppState extends State<GlowSalonApp> {
  final _api = ApiService();
  _AppStage _stage = _AppStage.splash;

  @override
  Widget build(BuildContext context) {
    Widget home;
    switch (_stage) {
      case _AppStage.splash:
        home = SplashScreen(
          api: _api,
          onReady: ({required seenOnboarding, required hasUser}) {
            setState(() {
              if (!seenOnboarding) {
                _stage = _AppStage.onboarding;
              } else if (!hasUser) {
                _stage = _AppStage.auth;
              } else {
                _stage = _AppStage.shell;
              }
            });
          },
        );
        break;
      case _AppStage.onboarding:
        home = OnboardingScreen(
          onFinished: () => setState(() => _stage = _AppStage.auth),
        );
        break;
      case _AppStage.auth:
        home = AuthScreen(
          api: _api,
          onAuthenticated: (_) => setState(() => _stage = _AppStage.shell),
          onGuestExplore: () => setState(() => _stage = _AppStage.shell),
        );
        break;
      case _AppStage.shell:
        home = const SalonShell();
        break;
    }

    return MaterialApp(
      title: 'Glow Beauty Studio',
      debugShowCheckedModeBanner: false,
      theme: buildGlowTheme(),
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 350),
        child: home,
      ),
    );
  }
}

class SalonShell extends StatefulWidget {
  const SalonShell({super.key});

  @override
  State<SalonShell> createState() => _SalonShellState();
}

class _SalonShellState extends State<SalonShell> {
  final _api = ApiService();
  int _tab = 0;
  SalonUser? _user;
  List<SalonService> _services = defaultServices;
  List<SalonStaff> _staff = defaultStaff;
  List<SalonAppointment> _appointments = [];
  String _ritualFilter = 'All';
  bool _loadingAppts = false;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final saved = await _api.getSavedUser();
    if (mounted && saved != null) {
      setState(() => _user = saved);
      _loadAppointments();
    }
    try {
      final results = await Future.wait([_api.fetchServices(), _api.fetchStaff()]);
      if (!mounted) return;
      setState(() {
        _services = results[0] as List<SalonService>;
        _staff = results[1] as List<SalonStaff>;
      });
    } catch (_) {
      // Keep default catalog if Express server is offline
    }
  }

  Future<void> _loadAppointments() async {
    if (_user == null) return;
    setState(() => _loadingAppts = true);
    try {
      final list = await _api.fetchAppointments();
      if (mounted) setState(() => _appointments = list);
    } catch (_) {
      // ignore
    } finally {
      if (mounted) setState(() => _loadingAppts = false);
    }
  }

  Future<void> _openBooking({String? initialServiceId}) async {
    if (_user == null) {
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => AuthScreen(
            api: _api,
            onAuthenticated: (u) {
              setState(() => _user = u);
              Navigator.of(context).pop();
              _loadAppointments();
              _openBooking(initialServiceId: initialServiceId);
            },
          ),
        ),
      );
      return;
    }

    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => BookingScreen(
          api: _api,
          user: _user!,
          services: _services,
          staff: _staff,
          initialServiceId: initialServiceId,
          onBooked: () {
            _loadAppointments();
            setState(() => _tab = 4);
          },
        ),
      ),
    );
  }

  void _openArtistSheet(SalonStaff person) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                ClipOval(
                  child: Image.network(person.image, width: 64, height: 64, fit: BoxFit.cover),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'GLOW ARTIST · ${person.experience.toUpperCase()}',
                        style: const TextStyle(fontSize: 9, letterSpacing: 1.4, color: GlowColors.pink, fontWeight: FontWeight.w700),
                      ),
                      Text(person.name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w600)),
                      Text('${person.role} · ★ ${person.rating}', style: const TextStyle(color: GlowColors.muted, fontSize: 12)),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(person.bio, style: const TextStyle(color: GlowColors.muted, height: 1.5)),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: GlowColors.deep,
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                ),
                onPressed: () {
                  Navigator.pop(context);
                  _openBooking();
                },
                child: Text('Book with ${person.name.split(' ').first}'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _openContactSheet() {
    final nameCtrl = TextEditingController(text: _user?.name ?? '');
    final emailCtrl = TextEditingController(text: _user?.email ?? '');
    final msgCtrl = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(24, 24, 24, MediaQuery.of(ctx).viewInsets.bottom + 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Say hello to Glow', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w600)),
            const SizedBox(height: 14),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Your name')),
            const SizedBox(height: 10),
            TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'Email')),
            const SizedBox(height: 10),
            TextField(
              controller: msgCtrl,
              maxLines: 3,
              decoration: const InputDecoration(labelText: 'What’s on your mind?'),
            ),
            const SizedBox(height: 16),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: GlowColors.deep,
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
              ),
              onPressed: () async {
                try {
                  await _api.sendContact(
                    name: nameCtrl.text.trim(),
                    email: emailCtrl.text.trim(),
                    message: msgCtrl.text.trim(),
                  );
                  if (ctx.mounted) Navigator.pop(ctx);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Inquiry sent to Glow Studio!')),
                    );
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
                    );
                  }
                }
              },
              child: const Text('Send note'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      _buildHome(),
      _buildRituals(),
      const SizedBox.shrink(),
      _buildArtists(),
      _buildMySpace(),
    ];

    return Scaffold(
      body: SafeArea(
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 250),
          child: pages[_tab],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        backgroundColor: Colors.white,
        indicatorColor: GlowColors.softPink,
        selectedIndex: _tab,
        onDestinationSelected: (idx) {
          if (idx == 2) {
            _openBooking();
            return;
          }
          setState(() => _tab = idx);
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home, color: GlowColors.pink), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.spa_outlined), selectedIcon: Icon(Icons.spa, color: GlowColors.pink), label: 'Rituals'),
          NavigationDestination(icon: Icon(Icons.calendar_month, color: GlowColors.deep), label: 'Book'),
          NavigationDestination(icon: Icon(Icons.auto_awesome_outlined), selectedIcon: Icon(Icons.auto_awesome, color: GlowColors.pink), label: 'Artists'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person, color: GlowColors.pink), label: 'My Space'),
        ],
      ),
    );
  }

  Widget _buildHome() {
    return ListView(
      key: const ValueKey('home'),
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 32),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'glow.',
                  style: TextStyle(
                    fontSize: 32,
                    fontStyle: FontStyle.italic,
                    fontWeight: FontWeight.w700,
                    color: GlowColors.lavender,
                    height: 1,
                  ),
                ),
                Text(
                  'BEAUTY, IN YOUR OWN LIGHT',
                  style: TextStyle(fontSize: 8, letterSpacing: 1.8, color: GlowColors.muted, fontWeight: FontWeight.w700),
                ),
              ],
            ),
            IconButton(
              onPressed: _openContactSheet,
              icon: const Icon(Icons.mail_outline, color: GlowColors.deep),
              tooltip: 'Contact studio',
            ),
          ],
        ),
        const SizedBox(height: 18),
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF421D65), Color(0xFF672C94)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(24),
            boxShadow: const [BoxShadow(color: Color(0x28421D65), blurRadius: 24, offset: Offset(0, 12))],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'A LITTLE SPACE TO FEEL LIKE YOU',
                style: TextStyle(fontSize: 9, letterSpacing: 1.8, color: GlowColors.blush, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
              const Text(
                'Beauty, with\nroom to breathe.',
                style: TextStyle(fontSize: 32, height: 1.05, fontWeight: FontWeight.w600, color: Colors.white),
              ),
              const SizedBox(height: 10),
              const Text(
                'Thoughtful rituals. Exceptional artists. A softer kind of luxury in Mumbai.',
                style: TextStyle(color: Color(0xFFEBDCEB), fontSize: 13, height: 1.5),
              ),
              const SizedBox(height: 18),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: GlowColors.deep,
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                ),
                onPressed: () => _openBooking(),
                icon: const Icon(Icons.arrow_outward, size: 16),
                label: const Text('Find your ritual', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 26),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Rituals worth making time for', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w600)),
            TextButton(
              onPressed: () => setState(() => _tab = 1),
              child: const Text('View all', style: TextStyle(color: GlowColors.pink)),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 235,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: _services.take(4).length,
            separatorBuilder: (_, __) => const SizedBox(width: 14),
            itemBuilder: (_, idx) {
              final s = _services[idx];
              return GestureDetector(
                onTap: () => _openBooking(initialServiceId: s.id),
                child: Container(
                  width: 185,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: GlowColors.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ClipRRect(
                        borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
                        child: Image.network(s.image, height: 130, width: double.infinity, fit: BoxFit.cover),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(s.category.toUpperCase(), style: const TextStyle(fontSize: 8, letterSpacing: 1.2, color: GlowColors.pink, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 4),
                            Text(s.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                            const SizedBox(height: 6),
                            Text('${s.duration} min · ${formatInr(s.price)}', style: const TextStyle(fontSize: 12, color: GlowColors.muted)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 26),
        const Text('Meet the people behind the glow', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w600)),
        const SizedBox(height: 12),
        ..._staff.map(
          (person) => GestureDetector(
            onTap: () => _openArtistSheet(person),
            child: Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: GlowColors.border),
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(person.image, width: 64, height: 64, fit: BoxFit.cover),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(person.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                        Text(person.role, style: const TextStyle(fontSize: 12, color: GlowColors.muted)),
                      ],
                    ),
                  ),
                  Row(
                    children: [
                      const Icon(Icons.star, size: 14, color: GlowColors.pink),
                      const SizedBox(width: 4),
                      Text(person.rating, style: const TextStyle(fontWeight: FontWeight.w700)),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRituals() {
    final categories = ['All', 'Hair ritual', 'Skin ritual', 'Artistry'];
    final filtered = _ritualFilter == 'All'
        ? _services
        : _services.where((s) => s.category == _ritualFilter).toList();

    return ListView(
      key: const ValueKey('rituals'),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
      children: [
        const Text('THE GLOW MENU', style: TextStyle(fontSize: 10, letterSpacing: 1.6, color: GlowColors.pink, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        const Text('Choose your kind of glow.', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w600)),
        const SizedBox(height: 14),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: categories.map((c) {
              final selected = _ritualFilter == c;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(c),
                  selected: selected,
                  onSelected: (_) => setState(() => _ritualFilter = c),
                  selectedColor: GlowColors.softPink,
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 16),
        ...filtered.map(
          (s) => Container(
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: GlowColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
                  child: Image.network(s.image, height: 170, width: double.infinity, fit: BoxFit.cover),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${s.category.toUpperCase()} · ${s.duration} MIN', style: const TextStyle(fontSize: 9, letterSpacing: 1.4, color: GlowColors.pink, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 6),
                      Text(s.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
                      const SizedBox(height: 6),
                      Text(s.description, style: const TextStyle(color: GlowColors.muted, height: 1.4)),
                      const SizedBox(height: 14),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('From ${formatInr(s.price)}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: GlowColors.deep)),
                          FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: GlowColors.deep,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                            ),
                            onPressed: () => _openBooking(initialServiceId: s.id),
                            child: const Text('Reserve'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildArtists() {
    return ListView(
      key: const ValueKey('artists'),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
      children: [
        const Text('GOOD HANDS, GOOD PEOPLE', style: TextStyle(fontSize: 10, letterSpacing: 1.6, color: GlowColors.pink, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        const Text('Our studio artists.', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w600)),
        const SizedBox(height: 16),
        ..._staff.map(
          (p) => GestureDetector(
            onTap: () => _openArtistSheet(p),
            child: Container(
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: GlowColors.border),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: Image.network(p.image, width: 92, height: 110, fit: BoxFit.cover),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${p.experience.toUpperCase()} · ★ ${p.rating}', style: const TextStyle(fontSize: 9, letterSpacing: 1.3, color: GlowColors.pink, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 4),
                        Text(p.name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w600)),
                        Text(p.role, style: const TextStyle(fontSize: 12, color: GlowColors.deep, fontWeight: FontWeight.w500)),
                        const SizedBox(height: 8),
                        Text(p.bio, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: GlowColors.muted, height: 1.4)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildMySpace() {
    if (_user == null) {
      return Center(
        key: const ValueKey('guest_prompt'),
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const CircleAvatar(
                radius: 34,
                backgroundColor: GlowColors.softPink,
                child: Icon(Icons.person_outline, color: GlowColors.pink, size: 32),
              ),
              const SizedBox(height: 18),
              const Text('Your Glow Space', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              const Text(
                'Sign in to view your upcoming appointments, reschedule visits, and manage your profile.',
                textAlign: TextAlign.center,
                style: TextStyle(color: GlowColors.muted, height: 1.5),
              ),
              const SizedBox(height: 22),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: GlowColors.deep,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                  ),
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => AuthScreen(
                          api: _api,
                          onAuthenticated: (u) {
                            setState(() => _user = u);
                            Navigator.of(context).pop();
                            _loadAppointments();
                          },
                        ),
                      ),
                    );
                  },
                  child: const Text('Sign in or create account'),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadAppointments,
      child: ListView(
        key: const ValueKey('myspace'),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('YOUR PERSONAL GLOW SPACE', style: TextStyle(fontSize: 9, letterSpacing: 1.5, color: GlowColors.pink, fontWeight: FontWeight.w700)),
                  Text('Hello, ${_user!.name.split(' ').first}', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w600)),
                  Text(_user!.email, style: const TextStyle(fontSize: 12, color: GlowColors.muted)),
                ],
              ),
              IconButton(
                tooltip: 'Sign out',
                onPressed: () async {
                  await _api.clearSession();
                  if (mounted) {
                    setState(() {
                      _user = null;
                      _appointments = [];
                    });
                  }
                },
                icon: const Icon(Icons.logout, color: GlowColors.muted),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Your Appointments', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w600)),
              TextButton.icon(
                onPressed: () => _openBooking(),
                icon: const Icon(Icons.add, size: 16, color: GlowColors.pink),
                label: const Text('New', style: TextStyle(color: GlowColors.pink)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (_loadingAppts)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_appointments.isEmpty)
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: GlowColors.border),
              ),
              child: Column(
                children: [
                  const Icon(Icons.auto_awesome, color: GlowColors.pink, size: 28),
                  const SizedBox(height: 10),
                  const Text('No appointments yet', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  const Text('Find a ritual and reserve your next hour.', style: TextStyle(color: GlowColors.muted)),
                  const SizedBox(height: 14),
                  FilledButton(
                    style: FilledButton.styleFrom(backgroundColor: GlowColors.deep),
                    onPressed: () => _openBooking(),
                    child: const Text('Book now'),
                  ),
                ],
              ),
            )
          else
            ..._appointments.map((a) {
              final names = a.services
                  .map((id) => _services.where((s) => s.id == id).firstOrNull?.name ?? id)
                  .join(' + ');
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: GlowColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: a.status == 'cancelled'
                                ? const Color(0xFFFCEBEF)
                                : a.status == 'completed'
                                    ? const Color(0xFFF3EDF8)
                                    : const Color(0xFFE8F4ED),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text(
                            a.status.toUpperCase(),
                            style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700),
                          ),
                        ),
                        Text(formatInr(a.total), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: GlowColors.deep)),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(names, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    Text('${a.recipient} · ${a.date} at ${a.time}', style: const TextStyle(fontSize: 12, color: GlowColors.muted)),
                    if (a.status == 'upcoming') ...[
                      const SizedBox(height: 10),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () async {
                            try {
                              await _api.updateAppointment(a.id, status: 'cancelled');
                              _loadAppointments();
                            } catch (_) {}
                          },
                          child: const Text('Cancel appointment', style: TextStyle(color: Color(0xFFB25370), fontSize: 12)),
                        ),
                      ),
                    ],
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }
}
