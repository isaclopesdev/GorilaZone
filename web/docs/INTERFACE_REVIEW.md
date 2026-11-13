# Revisão da interface — GorilaZone

> Registro historico. A referencia atual e main; consulte README.md e CONSOLIDACAO.md na raiz para execucao e verificacoes da consolidacao.


Base: `isaclopesdev/GorilaZone`, commit `c8bfdf76dc1fcddc5cf3d2f9e32d202ed681c25e`.
Escopo implementado: listagem/cadastro de alunos, feedback de carregamento, entrada e rotas do portal.

## Direção e fontes

A identidade existente do repositório é a referência principal: fundo escuro, superfícies cinza, laranja nas ações principais e tipografia sem serifa. Mantidos a estrutura React + CSS Modules, serviços HTTP e contratos do backend.

| Decisão | Fonte | Aplicação |
| --- | --- | --- |
| Preservar cores e estrutura | `src/core/styles/tokens.css` e interface existente | Refinamento da lista sem substituir a identidade |
| Spinner compartilhado | [Spell UI Spinner](https://github.com/xxtomm/spell-ui/blob/main/registry/spell-ui/spinner.tsx) | Cadastro, listagem, detalhes, login e verificação da sessão |
| Copiar matrícula com confirmação | [Spell UI CopyButton](https://github.com/xxtomm/spell-ui/blob/main/registry/spell-ui/copy-button.tsx) | Ação junto à matrícula; confirmação somente após sucesso, erro visível e limpeza de timer |
| Lista adaptada para celular | Campos e ações já existentes no produto | Abaixo de 700 px, registros em blocos com rótulos; preserva os dados da tabela |
| Diálogo nativo de cadastro | Padrão já utilizado em `aluno-detalhes-modal.tsx` | Contenção nativa do foco, Escape, restauração de foco e bloqueio de rolagem |

Os componentes do Spell UI foram adaptados para CSS Modules, sem adicionar Tailwind nem dependências de produção. A licença MIT está em `SPELL_UI_LICENSE.txt`. As animações novas respeitam `prefers-reduced-motion`.

A pesquisa ao Refero retornou `NO_SUBSCRIPTION`. Nenhuma referência visual do catálogo foi consultada ou atribuída à entrega.

## Problemas corrigidos

- `/alunos` renderizava a página fora do guard de autenticação. Agora redireciona para `/app/alunos`, com autenticação e os mesmos papéis autorizados no backend. Isso corrige a navegação; o backend já protegia seus endpoints.
- `/app` não tinha página inicial; agora abre a visão geral.
- Paginação podia avançar repetidamente com dados anteriores em exibição. Os dois controles aguardam o término da consulta.
- Carregamento inicial mostrava total zero. Agora usa travessão e estado de carregamento explícito.
- Busca sem resultados e base vazia compartilhavam a mesma mensagem. Agora têm mensagens e ações próprias.
- Faltava limpeza conjunta dos filtros. Adicionados resumo dos filtros e botão de limpeza.
- Cadastro não confirmava sucesso. Adicionado aviso acessível e dispensável.
- Cadastro não possuía comportamento de diálogo nativo. Adicionado `<dialog>`, fechamento por Escape, bloqueio de fechamento durante envio e restauração de foco.
- Campos de cadastro não associavam os erros aos inputs. Adicionados nomes acessíveis estáveis, `aria-invalid` e `aria-describedby`.
- Tabela exigia rolagem horizontal no celular. Adicionada apresentação em blocos, mantendo dados e ações.
- Textos pequenos e contraste dos estados dificultavam leitura. Ajustados cabeçalhos, campos e estado ativo.
- “Esqueci minha senha” não fazia nada. Agora mostra orientação para contatar o responsável pela academia. Não foi implementado um fluxo de redefinição de senha.

## Verificação realizada

- `npm test`: 14 testes em 3 arquivos, aprovados.
- `npm run build`: aprovado, incluindo TypeScript.
- `npm run lint`: aprovado.
- `git diff --check`: aprovado.
- Testes cobrem rotas sem sessão, papel não autorizado, papel autorizado, rota inicial, loading, erro e nova tentativa, filtros, base vazia, paginação pendente, validação/cadastro, cancelamento/restauração de foco e clipboard com sucesso/erro.

Os testes usam JSDOM e serviços simulados. Não validam a API/banco reais, layout renderizado, comportamento nativo de contenção do foco nem clipboard real. O Chromium local não iniciou por restrição do ambiente e o navegador remoto não alcançou o servidor local; a conferência visual permanece pendente. O build avisa que o bundle principal supera 500 kB (aproximadamente 506 kB; 157 kB gzip); divisão de rotas é uma melhoria futura, sem mascarar o aviso.

## Como testar na máquina do projeto

Na pasta `web`, instale as dependências com `npm.cmd ci`, configure `.env.local` a partir de `.env.example` com a API de desenvolvimento e execute `npm.cmd run dev`. Para verificações: `npm.cmd test`, `npm.cmd run build` e `npm.cmd run lint`.

Conferência antes de integrar:

1. Abra `/alunos` sem sessão: deve solicitar login. Professor não deve acessar a gestão de alunos por URL direta.
2. Entre com uma conta autorizada; valide filtros e paginação com a API real.
3. Cadastre um aluno de teste na base de desenvolvimento; confirme mensagem, inclusão na listagem e persistência após recarregar.
4. Confira 1440 px, 768 px e 390 px, nomes/e-mails longos e zoom de 200%.
5. No cadastro, use Tab/Shift+Tab e Escape; o foco deve ficar no diálogo e voltar ao botão de abertura após fechar.
6. Confira copiar matrícula com permissão de clipboard e com permissão negada.
7. Ative redução de movimento e confira legibilidade dos estados de carregamento.

## Pendências identificadas, fora desta alteração

- O dashboard ainda contém indicadores sem dados e conteúdo sobre desenvolvimento. Conectar os indicadores aos serviços reais e substituir o roteiro interno por ações úteis para a academia.
- Equipe, planos, pagamentos, treinos e outros itens continuam marcados “Em breve”. Precisam de implementação funcional própria.
- Recuperação automática de senha requer fluxo de backend e envio de mensagem; a alteração atual apenas elimina o botão sem resposta.
- Revisão visual completa da landing page e dos módulos futuros permanece como próxima etapa; esta alteração não representa auditoria integral do sistema.
