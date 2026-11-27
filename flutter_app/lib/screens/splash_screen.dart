import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api_service.dart';
import '../theme.dart';

class SplashScreen extends StatefulWidget {
  final ApiService api;
  final void Function({required bool seenOnboarding, required bool hasUser}) onReady;

  const SplashScreen({
    super.key,
    required this.api,
    required this.onReady,
  });

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _scale;
  late final Animation<double> _fade;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100));
    _scale = CurvedAnimation(parent: _ctrl, curve: Curves.easeOutBack);
    _fade = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);
    _ctrl.forward();
    _boot();
  }

  Future<void> _boot() async {
    final prefs = await SharedPreferences.getInstance();
    final seenOnboarding = prefs.getBool('glow_seen_onboarding') ?? false;
    final user = await widget.api.getSavedUser();
    await Future.delayed(const Duration(milliseconds: 1900));
    if (!mounted) return;
    widget.onReady(seenOnboarding: seenOnboarding, hasUser: user != null);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [GlowColors.deep, GlowColors.lavender, Color(0xFF8E3B88)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: SafeArea(
          child: Center(
            child: FadeTransition(
              opacity: _fade,
              child: ScaleTransition(
                scale: _scale,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 84,
                      height: 84,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white.withValues(alpha: 0.12),
                        border: Border.all(color: GlowColors.blush.withValues(alpha: 0.55)),
                      ),
                      child: const Icon(Icons.auto_awesome, color: GlowColors.blush, size: 36),
                    ),
                    const SizedBox(height: 24),
                    RichText(
                      text: const TextSpan(
                        style: TextStyle(
                          fontSize: 56,
                          fontStyle: FontStyle.italic,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                          letterSpacing: -2,
                        ),
                        children: [
                          TextSpan(text: 'glow'),
                          TextSpan(text: '.', style: TextStyle(color: GlowColors.blush)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'BEAUTY, IN YOUR OWN LIGHT',
                      style: TextStyle(
                        fontSize: 10,
                        letterSpacing: 2.6,
                        color: Color(0xFFF4D6E6),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 44),
                    const SizedBox(
                      width: 24,
                      height: 24,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: GlowColors.blush,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

