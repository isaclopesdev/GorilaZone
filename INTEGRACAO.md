# Integração local GorilaZone — 11/11/2026

> Registro hist?rico da execu??o local em 11/11/2026. Os resultados e hashes abaixo se referem ?quela etapa, anterior ao commit de entrega. Backups e evid?ncias locais n?o acompanham o reposit?rio; as verifica??es desta entrega est?o em COMPARTILHAMENTO.md.

Branch preservada: `feature/web-redesign-v1`. Commit inicial: `6ac2412`.
Sem commit, merge ou publicação.

A atualização foi localizada diretamente em `../GorilaZone_TCC_App_Swagger`, com `backend`, `mobile`, `web`, `capturas` e `LEIA_PRIMEIRO.md`, sem camada adicional de extração. Foram lidos PRODUCT.md, README.md e LEIA_PRIMEIRO.md. Não foram encontradas instruções AGENTS.md aplicáveis ao código fora das próprias skills.

## Segurança e preservação

- Backup dos arquivos anteriores: `.integration-backup/20261111-090010/`, incluindo o diff inicial e o estado do Git.
- Os arquivos `.env` existentes foram preservados. Credenciais não fazem parte deste relatório.
- A web existente manteve landing page, login, dashboard, alunos, estilos e alterações locais. Foram acrescentados módulos operacionais ausentes, carregados sob demanda, e o primeiro acesso nos detalhes do aluno.
- Os arquivos locais não rastreados anteriores foram preservados, inclusive `web/src/app/query-client.ts`, PRODUCT.md e os arquivos auxiliares em mobile.
- `demo:tcc` recusa o banco existente e aceita apenas PostgreSQL local `gorilazone_tcc` vazio; `test:api` aceita somente `gorilazone_qa` vazio. Os dois bloqueios foram exercitados contra a configuração existente, antes da execução de qualquer preparação de dados.
- Backups e arquivos temporários estão excluídos do Git pelo `.gitignore`.

## Backend e mobile

Foram incorporados ativação por código de uso único, perfil, matrícula, pagamentos, avisos, frequência com QR temporário, avaliações, execução e histórico de treinos, descanso, abertura, carregamento, animações, fotografias, fontes e recursos de abertura Android. A conta recebeu verificação de e-mail, recuperação e alteração de senha com invalidação de sessões. O Swagger interativo e o contrato OpenAPI acompanham as 78 operações.

O `intl` do Flutter foi ajustado para `^0.20.2`, compatível com Flutter 3.44.8 / Dart 3.12.2 instalado. Foram preservados os arquivos locais de configuração do SDK Android.

As correções compatíveis das dependências do backend eliminaram os alertas do `npm audit` (resultado final: zero vulnerabilidades). O cliente Prisma foi regenerado com 7.10.1. O contrato OpenAPI foi reexportado para acompanhar o padrão de e-mail da versão corrigida do Zod, e sua conferência passou novamente.

A lista detalhada dos arquivos integrados está em [INTEGRACAO-ARQUIVOS.md](INTEGRACAO-ARQUIVOS.md).

## Banco existente

O histórico tinha 15 migrações aplicadas. As diferenças de checksum encontradas foram explicadas integralmente por LF/CRLF; nenhum SQL de migração histórica foi substituído pela versão do pacote.

Antes de alterar o banco foi gerado o backup PostgreSQL custom `.integration-backup/20261111-090010/database/original.dump` (98.558 bytes), validado com `pg_restore --list` e SHA-256. O arquivo foi restaurado no banco isolado `gorilazone_integration_20261111` para o ensaio.

Somente estas duas migrações estavam pendentes e foram aplicadas depois do ensaio:

- `20261110030000_fixar_academia_na_sessao`: coluna opcional para fixar o vínculo da sessão.
- `20261110130000_codigos_conta`: verificação de e-mail e tabela de códigos temporários.

Não foi necessário excluir registros ou recriar tabelas. A contagem e os hashes de todos os registros e colunas existentes foram comparados antes/depois no ensaio e no banco original: permaneceram iguais. O diff do Prisma confirmou o schema alinhado após a aplicação. Evidências: `database/backup-validation.json`, `migration-review.json`, `rehearsal.json`, `deployment.json` dentro do backup.

A conferência final `prisma migrate status` confirmou as 17 migrações aplicadas e o banco atualizado. Também foi conferida a preservação byte a byte das 12 alterações locais anteriores da web que não precisaram de adaptação funcional; os outros três arquivos locais receberam somente a integração de rotas e ativação já descrita.

## Verificações executadas

| Componente | Verificação | Resultado |
| --- | --- | --- |
| Backend | `npm ci`, `prisma:generate`, `typecheck`, `build` | Passaram |
| Swagger | `docs:check` | 2 testes passaram; 78 operações documentadas |
| API real | Suíte `test/api.integration.mjs` em PostgreSQL QA descartável, com SMTP local | 78 operações e 12 rejeições esperadas passaram |
| Proteção dos dados | Bloqueios de `demo:tcc` e `test:api` no banco existente | Passaram |
| Web | `npm ci`, `lint`, `build` | Passaram, inclusive após alinhar permissões de professores |
| Flutter | `pub get`, `flutter analyze` | Passaram; análise sem problemas |
| Flutter | `flutter test` | 6 testes passaram |
| Android | `flutter doctor -v`, `flutter devices`, `adb devices -l` | SDK e Galaxy SM S731B disponíveis |
| Android real | `flutter run -d RXGYC06H4ZN --dart-define=API_BASE_URL=http://127.0.0.1:3333/api` | APK debug compilado, instalado e iniciado |
| Conexão Android | Requisição HTTP originada no Galaxy pelo `adb reverse` | HTTP 200; banco online |
| HTTP/navegador | Saúde, Swagger, OpenAPI, login web e rota protegida sem sessão | 200 nos recursos públicos; 401 na rota protegida |
| Git | `git diff --check` | Passou |
| Dependências backend | `npm audit fix` compatível | Zero vulnerabilidades restantes |

## Acesso local

- Painel: http://localhost:5173/login
- Site atual: http://localhost:5173/
- API: http://localhost:3333/api
- Saúde: http://localhost:3333/api/health
- Swagger: http://localhost:3333/api/docs/
- Contrato: http://localhost:3333/api/openapi.json
- Galaxy: `http://127.0.0.1:3333/api` com `adb reverse tcp:3333 tcp:3333`.

API e web foram iniciadas em processos separados, sem janelas de terminal, com registros locais em `.integration-runtime`. Identificadores estão em `.integration-runtime/processes.json`.

## Pendências de validação com o usuário

A entrada com conta real foi solicitada diretamente no navegador; não foram solicitadas senhas por mensagem. A navegação autenticada do painel e o uso autenticado no aparelho dependem dessa entrada. Não foram gerados códigos de ativação nem pagamentos fictícios no banco existente.

O SMTP real não está configurado no ambiente existente. A suíte de API validou segurança da conta com SMTP descartável; isso não confirma entrega por um provedor real. O APK instalado é de desenvolvimento; assinatura de distribuição e API HTTPS não foram solicitadas nesta integração.

Os bancos locais de ensaio e QA foram mantidos para inspeção. Eles contêm, respectivamente, uma cópia dos dados originais e dados fictícios de teste; não são usados pela API principal.
