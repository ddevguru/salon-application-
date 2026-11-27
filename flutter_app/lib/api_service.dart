import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'models.dart';

class ApiService {
  static const _envUrl = String.fromEnvironment('API_URL', defaultValue: '');

  static String get baseUrl {
    if (_envUrl.isNotEmpty) return _envUrl;
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:4000';
    }
    return 'http://localhost:4000';
  }

  static const _tokenKey = 'glow_token';
  static const _userKey = 'glow_user';

  Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  Future<void> saveSession(String token, SalonUser user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    await prefs.setString(_userKey, jsonEncode(user.toJson()));
  }

  Future<SalonUser?> getSavedUser() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_userKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return SalonUser.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_userKey);
  }

  Future<dynamic> _request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
  }) async {
    final token = await getToken();
    final headers = <String, String>{
      if (body != null) 'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
    final uri = Uri.parse('$baseUrl$path');
    final encoded = body != null ? jsonEncode(body) : null;

    http.Response res;
    switch (method) {
      case 'POST':
        res = await http.post(uri, headers: headers, body: encoded);
        break;
      case 'PATCH':
        res = await http.patch(uri, headers: headers, body: encoded);
        break;
      default:
        res = await http.get(uri, headers: headers);
    }

    final decoded = res.body.isNotEmpty ? jsonDecode(res.body) : {};
    if (res.statusCode >= 400) {
      final msg = decoded is Map ? decoded['error']?.toString() : null;
      throw Exception(msg ?? 'Request failed (${res.statusCode})');
    }
    return decoded;
  }

  Future<List<SalonService>> fetchServices() async {
    final data = await _request('/api/services') as List<dynamic>;
    return data.map((e) => SalonService.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<List<SalonStaff>> fetchStaff() async {
    final data = await _request('/api/staff') as List<dynamic>;
    return data.map((e) => SalonStaff.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<List<String>> fetchAvailability(String date, String expert) async {
    final data = await _request(
      '/api/appointments/availability?date=${Uri.encodeQueryComponent(date)}&expert=${Uri.encodeQueryComponent(expert)}',
    ) as Map<String, dynamic>;
    return (data['busySlots'] as List?)?.map((e) => e.toString()).toList() ?? [];
  }

  Future<SalonUser> login(String email, String password) async {
    final data = await _request(
      '/api/auth/login',
      method: 'POST',
      body: {'email': email, 'password': password},
    ) as Map<String, dynamic>;
    final user = SalonUser.fromJson(data['user'] as Map<String, dynamic>);
    await saveSession(data['token'].toString(), user);
    return user;
  }

  Future<SalonUser> signup({
    required String name,
    required String email,
    String phone = '',
    required String password,
  }) async {
    final data = await _request(
      '/api/auth/signup',
      method: 'POST',
      body: {'name': name, 'email': email, 'phone': phone, 'password': password},
    ) as Map<String, dynamic>;
    final user = SalonUser.fromJson(data['user'] as Map<String, dynamic>);
    await saveSession(data['token'].toString(), user);
    return user;
  }

  Future<SalonUser> updateProfile(String name, String phone) async {
    final data = await _request(
      '/api/auth/profile',
      method: 'PATCH',
      body: {'name': name, 'phone': phone},
    ) as Map<String, dynamic>;
    final user = SalonUser.fromJson(data['user'] as Map<String, dynamic>);
    final token = await getToken();
    if (token != null) await saveSession(token, user);
    return user;
  }

  Future<List<SalonAppointment>> fetchAppointments() async {
    final data = await _request('/api/appointments') as List<dynamic>;
    return data.map((e) => SalonAppointment.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<SalonAppointment> createAppointment({
    required String recipient,
    required String phone,
    required List<String> services,
    required String expert,
    required String date,
    required String time,
  }) async {
    final data = await _request(
      '/api/appointments',
      method: 'POST',
      body: {
        'recipient': recipient,
        'phone': phone,
        'services': services,
        'expert': expert,
        'date': date,
        'time': time,
      },
    ) as Map<String, dynamic>;
    return SalonAppointment.fromJson(data);
  }

  Future<SalonAppointment> updateAppointment(
    String id, {
    String? status,
    String? date,
    String? time,
  }) async {
    final data = await _request(
      '/api/appointments/$id',
      method: 'PATCH',
      body: {
        if (status != null) 'status': status,
        if (date != null) 'date': date,
        if (time != null) 'time': time,
      },
    ) as Map<String, dynamic>;
    return SalonAppointment.fromJson(data);
  }

  Future<void> sendContact({
    required String name,
    required String email,
    required String message,
  }) async {
    await _request(
      '/api/contact',
      method: 'POST',
      body: {'name': name, 'email': email, 'message': message},
    );
  }
}

