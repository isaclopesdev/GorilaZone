import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/welcome_page.dart';

class GorilaZoneApp extends StatelessWidget {
  const GorilaZoneApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'GorilaZone',
      theme: AppTheme.light,
      home: const WelcomePage(),
    );
  }
}
