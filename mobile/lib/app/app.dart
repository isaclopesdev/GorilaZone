import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/welcome_page.dart';

class GorilaZoneApp extends StatefulWidget {
  const GorilaZoneApp({super.key});

  @override
  State<GorilaZoneApp> createState() => _GorilaZoneAppState();
}

class _GorilaZoneAppState extends State<GorilaZoneApp> {
  late final AuthService _authService;

  @override
  void initState() {
    super.initState();

    _authService = AuthService(ApiClient(), TokenStorage());
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'GorilaZone',
      theme: AppTheme.dark,
      home: WelcomePage(authService: _authService),
    );
  }
}
