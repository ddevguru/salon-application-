import 'package:flutter/material.dart';

class GlowColors {
  static const cream = Color(0xFFFFF8FC);
  static const card = Color(0xFFFFFFFF);
  static const pink = Color(0xFFD52B83);
  static const blush = Color(0xFFF4A8CD);
  static const softPink = Color(0xFFFCE8F2);
  static const lavender = Color(0xFF672C94);
  static const deep = Color(0xFF421D65);
  static const ink = Color(0xFF24143B);
  static const muted = Color(0xFF766B7C);
  static const border = Color(0xFFEADFE8);
}

String formatInr(int amount) {
  final str = amount.toString();
  if (str.length <= 3) return '₹$str';
  final last3 = str.substring(str.length - 3);
  var rest = str.substring(0, str.length - 3);
  final parts = <String>[];
  while (rest.length > 2) {
    parts.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  if (rest.isNotEmpty) parts.insert(0, rest);
  return '₹${parts.join(',')},$last3';
}

ThemeData buildGlowTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: GlowColors.cream,
    colorScheme: ColorScheme.fromSeed(
      seedColor: GlowColors.pink,
      primary: GlowColors.deep,
      secondary: GlowColors.pink,
      surface: GlowColors.card,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: GlowColors.cream,
      foregroundColor: GlowColors.ink,
      elevation: 0,
      centerTitle: false,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: GlowColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: GlowColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: GlowColors.pink, width: 1.5),
      ),
    ),
  );
}

