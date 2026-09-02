import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gorilazone_app/app/app.dart';

void main() {
  testWidgets('deve exibir a tela inicial da GorilaZone', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const GorilaZoneApp());

    expect(find.text('GorilaZone'), findsOneWidget);
    expect(find.text('Entrar'), findsOneWidget);
    expect(find.byIcon(Icons.fitness_center_rounded), findsOneWidget);
  });
}
