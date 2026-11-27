import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../theme.dart';

class OnboardingScreen extends StatefulWidget {
  final VoidCallback onFinished;

  const OnboardingScreen({super.key, required this.onFinished});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _pageCtrl = PageController();
  int _page = 0;

  static const _slides = [
    (
      eyebrow: '01 · THOUGHTFUL RITUALS',
      title: 'Beauty, with\nroom to breathe.',
      body: 'Signature haircuts, dimensional colour, rose quartz facials, and modern mehndi — all under one calm roof in Mumbai.',
      image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85',
    ),
    (
      eyebrow: '02 · EXCEPTIONAL ARTISTS',
      title: 'Good hands.\nGreat energy.',
      body: 'Meet our creative directors, skin ritualists, and artistry specialists who listen first before every appointment.',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=1000&q=85',
    ),
    (
      eyebrow: '03 · YOUR PERSONAL SPACE',
      title: 'Your next favourite\nhour starts here.',
      body: 'Reserve a ritual in seconds, check live slot availability, and manage every visit effortlessly from your phone.',
      image: 'https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1000&q=85',
    ),
  ];

  @override
  void dispose() {
    _pageCtrl.dispose();
    super.dispose();
  }

  Future<void> _complete() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('glow_seen_onboarding', true);
    widget.onFinished();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'glow.',
                    style: TextStyle(
                      fontSize: 28,
                      fontStyle: FontStyle.italic,
                      fontWeight: FontWeight.w700,
                      color: GlowColors.lavender,
                    ),
                  ),
                  TextButton(
                    onPressed: _complete,
                    child: const Text('Skip', style: TextStyle(color: GlowColors.muted, fontWeight: FontWeight.w600)),
                  ),
                ],
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _pageCtrl,
                itemCount: _slides.length,
                onPageChanged: (idx) => setState(() => _page = idx),
                itemBuilder: (_, idx) {
                  final slide = _slides[idx];
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(28),
                            child: Image.network(
                              slide.image,
                              width: double.infinity,
                              fit: BoxFit.cover,
                            ),
                          ),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          slide.eyebrow,
                          style: const TextStyle(
                            fontSize: 10,
                            letterSpacing: 1.8,
                            color: GlowColors.pink,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          slide.title,
                          style: const TextStyle(
                            fontSize: 32,
                            height: 1.08,
                            fontWeight: FontWeight.w600,
                            color: GlowColors.ink,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          slide.body,
                          style: const TextStyle(
                            fontSize: 13,
                            height: 1.55,
                            color: GlowColors.muted,
                          ),
                        ),
                        const SizedBox(height: 20),
                      ],
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: List.generate(
                      _slides.length,
                      (idx) => AnimatedContainer(
                        duration: const Duration(milliseconds: 240),
                        margin: const EdgeInsets.only(right: 6),
                        width: _page == idx ? 26 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: _page == idx ? GlowColors.pink : GlowColors.border,
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                  ),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: GlowColors.deep,
                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                    ),
                    onPressed: () {
                      if (_page < _slides.length - 1) {
                        _pageCtrl.nextPage(
                          duration: const Duration(milliseconds: 350),
                          curve: Curves.easeOutCubic,
                        );
                      } else {
                        _complete();
                      }
                    },
                    child: Text(_page == _slides.length - 1 ? 'Get started' : 'Next'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

