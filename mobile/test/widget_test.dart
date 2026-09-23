import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/welcome_page.dart';

void main() {
  testWidgets('deve exibir as opções iniciais da GorilaZone', (tester) async {
    final tokenStorage = TokenStorage();

    final authService = AuthService(
      ApiClient(tokenStorage: tokenStorage),
      tokenStorage,
    );

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark,
        home: WelcomePage(authService: authService, onLoginSuccess: () {}),
      ),
    );

    expect(find.text('GORILAZONE'), findsOneWidget);
    expect(find.text('Entrar'), findsOneWidget);
    expect(find.text('Ativar meu acesso'), findsOneWidget);
    expect(
      find.text('Ainda não é aluno? Conheça as academias'),
      findsOneWidget,
    );
  });
}
