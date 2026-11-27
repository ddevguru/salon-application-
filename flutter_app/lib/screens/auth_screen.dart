import 'package:flutter/material.dart';
import '../api_service.dart';
import '../models.dart';
import '../theme.dart';

class AuthScreen extends StatefulWidget {
  final ApiService api;
  final ValueChanged<SalonUser> onAuthenticated;
  final VoidCallback? onGuestExplore;

  const AuthScreen({
    super.key,
    required this.api,
    required this.onAuthenticated,
    this.onGuestExplore,
  });

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  bool _isSignup = false;
  bool _loading = false;
  String? _error;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _error = null;
      _loading = true;
    });
    try {
      final email = _emailCtrl.text.trim().toLowerCase();
      final password = _passCtrl.text;
      if (!email.contains('@')) {
        throw Exception('Please enter a valid email address.');
      }
      if (password.length < 6) {
        throw Exception('Please use at least 6 characters for your password.');
      }

      final SalonUser user;
      if (_isSignup) {
        if (_nameCtrl.text.trim().isEmpty) {
          throw Exception('Please add your name so we know what to call you.');
        }
        user = await widget.api.signup(
          name: _nameCtrl.text.trim(),
          email: email,
          phone: _phoneCtrl.text.trim(),
          password: password,
        );
      } else {
        user = await widget.api.login(email, password);
      }
      if (!mounted) return;
      widget.onAuthenticated(user);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _demoGuest() async {
    setState(() {
      _error = null;
      _loading = true;
    });
    try {
      final user = await widget.api.login('ananya@example.com', 'glow123');
      if (!mounted) return;
      widget.onAuthenticated(user);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Glow Beauty Studio')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                _isSignup ? 'A LOVELY PLACE TO BEGIN' : 'WELCOME BACK',
                style: const TextStyle(
                  fontSize: 10,
                  letterSpacing: 1.8,
                  fontWeight: FontWeight.w700,
                  color: GlowColors.pink,
                ),
              ),
              const SizedBox(height: 10),
              Text(
                _isSignup ? 'Make yourself at home.' : 'Good to see you.',
                style: const TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.w600,
                  color: GlowColors.ink,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                _isSignup
                    ? 'Create your Glow account to reserve rituals and manage visits.'
                    : 'Sign in to pick up right where your next good hour begins.',
                style: const TextStyle(fontSize: 13, color: GlowColors.muted, height: 1.5),
              ),
              const SizedBox(height: 24),
              if (_isSignup) ...[
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'Your name', hintText: 'Ananya Shah'),
                ),
                const SizedBox(height: 14),
              ],
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Email address',
                  hintText: 'you@example.com',
                ),
              ),
              if (_isSignup) ...[
                const SizedBox(height: 14),
                TextField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                    labelText: 'Phone number (optional)',
                    hintText: '+91 98765 43210',
                  ),
                ),
              ],
              const SizedBox(height: 14),
              TextField(
                controller: _passCtrl,
                obscureText: true,
                decoration: const InputDecoration(
                  labelText: 'Password',
                  hintText: 'At least 6 characters',
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF0F3),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    _error!,
                    style: const TextStyle(color: Color(0xFFA23251), fontSize: 12),
                  ),
                ),
              ],
              const SizedBox(height: 20),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: GlowColors.deep,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                ),
                onPressed: _loading ? null : _submit,
                child: Text(
                  _loading
                      ? 'Please wait...'
                      : (_isSignup ? 'Create your account' : 'Sign in'),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
              if (!_isSignup) ...[
                const SizedBox(height: 12),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: GlowColors.deep,
                    side: const BorderSide(color: GlowColors.border),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: _loading ? null : _demoGuest,
                  child: const Text('Try Demo Guest Account (Ananya)'),
                ),
              ],
              const SizedBox(height: 16),
              TextButton(
                onPressed: () => setState(() {
                  _isSignup = !_isSignup;
                  _error = null;
                }),
                child: Text(
                  _isSignup
                      ? 'Already have an account? Sign in'
                      : 'New to Glow? Create an account',
                  style: const TextStyle(color: GlowColors.pink, fontWeight: FontWeight.w600),
                ),
              ),
              if (widget.onGuestExplore != null)
                TextButton(
                  onPressed: widget.onGuestExplore,
                  child: const Text(
                    'Explore studio as guest',
                    style: TextStyle(color: GlowColors.muted, fontSize: 12),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

