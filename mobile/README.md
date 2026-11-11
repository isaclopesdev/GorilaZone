# GorilaZone · Aplicativo do aluno 1.1

Aplicativo Flutter para Android integrado à API Node/TypeScript da GorilaZone.
O guia completo de instalação fica em [LEIA_PRIMEIRO.md](../LEIA_PRIMEIRO.md).

## Preparar o ambiente

A entrega foi verificada com Flutter 3.47.9 e Dart 3.13.7. Configure o SDK Android e as ferramentas de plataforma e confira com `flutter doctor -v`.

## Rodar em um Android por USB

Com a API local na porta 3333 e o aparelho autorizado para depuração USB, execute nesta pasta os comandos abaixo.

```powershell
flutter pub get
adb devices
adb reverse tcp:3333 tcp:3333
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3333/api
```

Em um emulador Android padrão, use `http://10.0.2.2:3333/api` como API_BASE_URL.

## Conferir o código

```powershell
flutter analyze
flutter test
```

Para o primeiro acesso e as contas fictícias da demonstração, siga o guia principal. O aplicativo inclui treino do dia, execução e histórico, descanso, presença por QR, avaliações, avisos, perfil, matrícula, pagamentos e segurança da conta.
