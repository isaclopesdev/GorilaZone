import 'package:flutter_test/flutter_test.dart';
import 'package:gorilazone_app/app/app.dart';

void main() {
  testWidgets('deve exibir as opções iniciais da GorilaZone', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const GorilaZoneApp());

    expect(find.text('GORILAZONE'), findsOneWidget);
    expect(find.text('Entrar'), findsOneWidget);
    expect(find.text('Ativar meu acesso'), findsOneWidget);
  });
}
