# Módulo Equipe

> Registro hist?rico da execu??o local em 11/11/2026. Os resultados e hashes abaixo se referem ?quela etapa, anterior ao commit de entrega. Backups e evid?ncias locais n?o acompanham o reposit?rio; as verifica??es desta entrega est?o em COMPARTILHAMENTO.md.

Implementação local de 11/11/2026 na branch `feature/web-redesign-v1`, sem commit, merge ou publicação.

## Funcionalidades

- Pesquisa por nome, e-mail ou CREF; filtros por cargo e situação; paginação e detalhes.
- Convite de administrador pelo proprietário; convite de recepcionista e professor pelo proprietário ou administrador.
- Convites pendentes, aceitos, expirados e revogados, com histórico separado da situação do funcionário.
- Link de aceite disponível em todas as emissões, inclusive em produção. O segredo fica no fragmento da URL, é removido do histórico da página e mantido somente em memória durante o aceite. Consulta e aceite enviam o token no corpo POST; nenhum token é incluído na auditoria ou nos diagnósticos.
- E-mail opcional: resultado distingue não solicitado, SMTP indisponível, aceito pelo SMTP e falha. Aceite pelo SMTP não é confirmação de entrega na caixa do destinatário. Uma falha no envio não invalida o link manual.
- Reemissão invalida o link anterior. Revogação repetida é idempotente. Criação, reemissão, revogação e aceite são serializados por academia/e-mail.
- Conta nova define e confirma senha forte. Conta existente confirma sua senha atual, sem substituir a senha, o nome ou os demais vínculos durante o aceite.
- O login após o aceite recebe a academia do convite; o professor segue para treinos e os demais funcionários para sua área administrativa permitida.
- Edição de nome e perfil profissional. O nome pertence à conta global; cargo, situação, CREF, especialidades e observações pertencem ao vínculo da academia. Essa diferença aparece no formulário.
- Bloqueio e inativação encerram sessões do vínculo. Reativação exige novo login; sessões e perfis de outras academias são preservados. Sessões antigas sem vínculo persistido são verificadas pelo contexto do token e pela auditoria, sem revogar os acessos de outras academias.
- Ações de convite, aceite, edição e situação registram autor e data. Os detalhes exibem as 50 operações e os 50 convites mais recentes. Históricos anteriores à criação da auditoria não são inventados retroativamente.

## Banco e backups

Backup dos arquivos antes das edições: `.integration-backup/equipe-20261111-094857/`. Inclui código anterior, estado do Git e diff das alterações locais já existentes.

Backup do PostgreSQL: `database/before-equipe.dump`, dentro desse diretório. Foi validado com `pg_restore --list` e SHA-256 e efetivamente restaurado em uma cópia isolada para o ensaio. A comparação dos registros e colunas existentes antes/depois confirmou preservação dos dados no ensaio e na aplicação real.

Somente a migração aditiva `20261111140000_gestao_equipe_auditoria` foi aplicada: tabela `operacoes_equipe`, índices e chaves estrangeiras. Não houve exclusão de registros ou recriação de tabelas. Os arquivos `.env` permaneceram intactos. Os bancos de ensaio e testes foram mantidos separadamente para inspeção; a API principal continua usando sua configuração existente.

## Verificações realizadas

| Verificação | Resultado |
| --- | --- |
| Web: `npm run lint` | Passou, sem avisos finais |
| Web: `npm run build` | Passou |
| Backend: `npm run typecheck` e `npm run build` | Passaram |
| Swagger: `docs:export` e `docs:check` | Contrato sincronizado; dois testes passaram; 81 operações documentadas |
| Regressão completa em PostgreSQL QA descartável | 81 operações e 12 rejeições esperadas passaram com validação OpenAPI e SMTP local |
| `node --import tsx --test test/equipe-security.test.mjs` | Passou: tokens ausentes dos logs, das respostas de erro e do diagnóstico de desenvolvimento |
| Suíte específica `test/equipe.integration.mjs` | Passou: 81 requisições de API, mais os fluxos de navegador |
| Concorrência | Criação duplicada, aceite duplicado, reemissão simultânea e revogação repetida conferidos |
| Permissões | Proprietário, administrador, recepcionista e professor conferidos; proprietário e outros administradores protegidos |
| Isolamento | Nome global, perfil local, acesso de outra academia, bloqueio, inativação, reativação e sessões antigas conferidos |
| SMTP | Aceite, rejeição e indisponibilidade testados com destinatários fictícios |
| Playwright em Chrome | Listagem, vazio, pesquisa, paginação, convite, senha e confirmação, aceite novo e existente, login por academia/papel, edição, bloqueio, reativação, reemissão, revogação, expiração, link inválido e troca de convite na mesma aba passaram |
| Responsividade | Capturas inspecionadas em 390 e 1440 pixels; sem transbordamento horizontal em 390 |

As evidências de execução e capturas com dados fictícios estão em `.integration-runtime/equipe/`. Nenhum convite ou funcionário fictício foi criado no banco principal.

A relação dos 34 arquivos alterados nesta tarefa está em [EQUIPE-ARQUIVOS.md](EQUIPE-ARQUIVOS.md). A checagem final de whitespace passou. A branch e o commit continuaram `feature/web-redesign-v1` e `6ac2412`.

## Acesso e testes futuros

- Equipe: http://localhost:5173/app/equipe
- Página pública: `/convites/equipe`, aberta pelo link completo emitido no painel.
- Swagger: http://localhost:3333/api/docs/

`npm run test:equipe` recusa o banco principal: exige `NODE_ENV=test`, PostgreSQL local e banco vazio cujo nome corresponda a `gorilazone_equipe_test_<números>`, com as migrações aplicadas. O teste inicia a API em 3344 e a web em 5174; essas portas devem estar livres. Playwright deve estar instalado ou apontado por `PLAYWRIGHT_MODULE`; a execução realizada usou o Playwright já disponível nas ferramentas locais. Não habilitar traces ou diagnósticos que capturem tokens e senhas.

## Limites restantes

O SMTP real do ambiente atual não está configurado; portanto, o uso real começa pelo compartilhamento manual. O envio foi validado com SMTP de teste, sem presumir entrega por provedor externo. Nenhuma publicação ou configuração de domínio foi feita.

O driver PostgreSQL emitiu aviso de depreciação sobre consultas simultâneas durante os testes; não houve falha. A eventual atualização para pg 9 deverá rever esse comportamento. A API principal foi reiniciada com o build final; saúde e banco responderam online, e Swagger e rota web responderam HTTP 200.
