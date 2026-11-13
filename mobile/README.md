# GorilaZone · Aplicativo do aluno 1.1

Aplicativo Flutter para Android integrado à API Node/TypeScript da GorilaZone.
O guia de execução fica no [README da plataforma](../README.md).

## Preparar o ambiente

A consolidação foi verificada com Flutter 3.44.8 e Dart 3.12.2, mantendo `intl ^0.20.2`. Configure o SDK Android e confira com `flutter doctor -v`. O APK debug compilou; instalação e uso no aparelho dependem de Android conectado.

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
