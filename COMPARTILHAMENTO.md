# Entrega para frontend web — 11/11/2026

> Registro historico. A referencia atual e main; consulte README.md e CONSOLIDACAO.md na raiz para execucao e verificacoes da consolidacao.


Repositório: https://github.com/isaclopesdev/GorilaZone
Branch de trabalho: `feature/web-redesign-v1`. A integração com `main` deve passar por pull request.

## Histórico e recuperação

Antes da preparação, HEAD era `f90cad4445f93ec90b0b22f6b77d399d05bb865f`.
Esse era o único commit não alcançável pelas branches remotas após `git fetch origin --prune`.
Seu pai, `6ac2412`, já estava publicado em `origin/feature/mobile-area-aluno`.
A branch exclusivamente local `recovery/pre-compartilhamento-20261111` conserva o commit original. Não publicar essa branch: ela contém os arquivos locais retirados da entrega.

O commit local foi corrigido para excluir ferramentas pessoais, capturas temporárias e seu lock de skills, preservando suas cópias locais. Código, assets da aplicação, manifests, lockfiles de dependências e migrações SQL foram mantidos. Nenhum histórico compartilhado foi reescrito.

## Conferências desta entrega

- Web: `npm.cmd run lint` e `npm.cmd run build` passaram.
- Backend: `npm.cmd run typecheck` e `npm.cmd run build` passaram.
- OpenAPI: `npm.cmd run docs:check`, dois testes passaram; 81 operações.
- Segurança: `node --import tsx --test test/equipe-security.test.mjs`, um teste passou.
- Flutter: `flutter analyze` sem problemas; `flutter test`, seis testes passaram.
- Busca por padrões de chaves privadas, tokens de provedores, JWTs e URLs de banco: nenhuma ocorrência suspeita em 2.067 blobs de texto do histórico disponível. Busca por padrões não garante ausência de todos os tipos de segredo.
- Exemplos de ambiente revisados: apenas placeholders e endereços locais.
- Relatórios EQUIPE e INTEGRACAO e respectivas listas de arquivos foram revisados; mantidos como registros históricos, com indicação explícita da etapa anterior à entrega.

Não foram repetidas as suítes que exigem banco de QA e SMTP, nem os testes de navegador e aparelho descritos nos relatórios históricos. Nenhuma migração ou preparação de dados foi executada nesta entrega.

## Começar a trabalhar

```sh
git clone --branch feature/web-redesign-v1 --single-branch https://github.com/isaclopesdev/GorilaZone.git
cd GorilaZone/web
npm ci
```

Copie `web/.env.example` para `web/.env`, ajuste `VITE_API_URL` para a API de desenvolvimento e execute `npm run dev`. No PowerShell com scripts bloqueados, use `npm.cmd`.

Para executar a API localmente: em `backend`, rode `npm ci`, copie `.env.example` para `.env`, configure seu PostgreSQL e gere uma chave JWT própria. Rode `npm run prisma:generate`, aplique as migrações existentes com `npx prisma migrate deploy --config prisma7.config.ts` no banco de desenvolvimento escolhido e execute `npm run dev`. Não compartilhe `.env` ou bancos reais pelo Git.

Swagger local: http://localhost:3333/api/docs/. Contrato versionado: `backend/docs/openapi.json`.
