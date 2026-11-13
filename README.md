# GorilaZone

Plataforma SaaS para gestão de academias e acompanhamento de alunos, desenvolvida pela GzSquad como Trabalho de Conclusão de Curso.

## Integrantes

- Coelho
- Isac
- Arthur
- Robson

## Estrutura

- `backend`: API em Node.js, Express e TypeScript.
- `web`: painel em React, TypeScript e Vite.
- `mobile`: aplicativo Flutter/Dart para Android, com treino, presença, avaliações, avisos, perfil e segurança.
- `CRONOGRAMA.md`: marcos de desenvolvimento até a entrega.

## Executar o backend

```bash
cd backend
npm.cmd ci
npm.cmd run prisma:generate
npm.cmd run dev
```

A API ficará disponível em `http://localhost:3333/api`.

Na primeira instalação, crie `.env` a partir de `.env.example` e configure PostgreSQL, JWT e origem web. Se já existe `.env`, preserve-o. Nunca envie ou versione configurações privadas.

Para instalar as migrações existentes em um banco de desenvolvimento escolhido, após conferir a conexão e fazer backup quando houver dados:

```bash
npx.cmd prisma migrate deploy --config prisma7.config.ts
```

## Executar o Web

Em outro terminal:

```bash
cd web
npm.cmd ci
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Na primeira instalação, configure `web/.env` a partir de `.env.example`. Abra `http://localhost:5173`. A configuração existente deve ser preservada.

## Android e verificações

Em um terceiro terminal, a partir da raiz:

```powershell
cd mobile
flutter pub get
adb devices
adb reverse tcp:3333 tcp:3333
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3333/api
```

No emulador Android padrão, use `http://10.0.2.2:3333/api`. Configure Android SDK e Java antes de compilar. A versão validada usa Flutter 3.44.8/Dart 3.12.2 e `intl ^0.20.2`.

Saúde: `http://localhost:3333/api/health`. Swagger: `http://localhost:3333/api/docs/`. Contrato: `http://localhost:3333/api/openapi.json`.

Web: `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`. Backend: `npm.cmd run db:validate`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd run docs:check`. Mobile: `flutter analyze`, `flutter test`, `flutter build apk --debug`.

As suítes `test:api` e `test:equipe` gravam dados fictícios e exigem bancos QA locais vazios e migrados. Nunca execute demonstrações, seeds ou resets no banco existente. Veja [CONSOLIDACAO.md](CONSOLIDACAO.md) para fontes, alcance das verificações e limites.

## Atualizar uma cópia de trabalho

A referência compartilhada é `main`. Antes de atualizar, confira `git status` e preserve alterações próprias com commit em branch pessoal ou backup. Com a cópia limpa, use `git fetch origin`, `git switch main` e `git pull --ff-only origin main`. Não substitua `.env`, dados locais ou configurações Android por exemplos de outro computador.
