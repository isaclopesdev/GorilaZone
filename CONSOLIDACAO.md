# Consolidação — 13/11/2026

A integração reúne o trabalho local em `55a7f17`, três pacotes e as melhorias específicas da branch Spell UI. Os relatórios INTEGRACAO.md e EQUIPE.md continuam como registros históricos; as verificações abaixo pertencem a esta execução.

## Fontes e decisões

| Fonte | Conteúdo e decisão |
| --- | --- |
| Local/Git `55a7f17` | Base preservada de API, conta, Equipe, auditoria e aplicativo; sem alterações locais staged/unstaged no início. |
| TCC App Swagger | App e API já incorporados e posteriormente corrigidos. Mantidas as 81 operações atuais, as migrações, `intl ^0.20.2`, testes e Equipe mais recentes. |
| App Aluno | Referência anterior contida no TCC; fluxos comparados, sem reaplicar arquivos antigos. |
| Recuperação Web | Fotografias WebP, fontes Manrope/Barlow Condensed e OFL, landing, login, dashboard, navegação, Relatórios, Retenção, cache por contexto e barreiras de erro recuperados por arquivo. |
| `codex/interface-alunos-spell-ui` | Lista/cadastro/filtros/paginação acessíveis, Spinner, CopyButton, licença MIT e testes portados. Mantidos o primeiro acesso no detalhe do aluno, a academia do convite e as permissões atuais. |
| `feature/backend-area-aluno` | Ativação, vínculo, unicidade e execução já portados na base recente; mantidas extensões posteriores. |
| `feature/frontend-integracoes`, `feature/finalizar-equipe` | Módulos operacionais recuperados pelo pacote Web e pela integração anterior; Equipe antiga substituída pela implementação atual com auditoria. |
| `feature/gestao-equipe-web`, `backup/equipe-computador-b-2026-10-23` | Histórias antigas da listagem/modais de Equipe, superadas pela gestão atual; preservar as pontas para recuperação. |
| Demais branches de funcionalidades | Ancestrais da base local; o histórico e as funcionalidades já estão incorporados. |
| `recovery/pre-compartilhamento-20261111` | Recuperação exclusivamente privada, com ferramentas pessoais. Não publicar essa branch ou tags que a exponham. |

A seleção evita sobrescrever migrações, primeiro acesso, conta e Equipe com versões anteriores dos pacotes. O GET de Equipe registra somente leitura; reemissão e revogação permanecem nas respectivas rotas POST.

## Interface, sessão e permissões

As capturas do pacote Web são a referência visual: fundo preto/grafite, laranja, fotografias de profissionais e alunos e fontes locais. Fotografias e fontes foram carregadas no Chrome em 390, 768 e 1440 px, com capturas inspecionadas e sem overflow horizontal nessas verificações.

Um QueryClient é criado por usuário, academia e papel. Trocar contexto remonta a árvore e limpa formulários, modais e seleções. O cache anterior é cancelado e descartado; respostas e renovações atrasadas não substituem a sessão atual. A busca de alunos encaminha AbortSignal. `/alunos` redireciona para a rota protegida.

Professor inicia em Treinos e acessa Comunicação, Avaliações e Risco. A leitura de alunos necessária aos serviços técnicos permanece na API. Proprietário/administrador gerem Equipe. Recepção opera alunos, planos/matrículas, pagamentos e frequência. Em Relatórios, a recepção consulta somente frequência; o bloco financeiro e seu retry exigem proprietário/administrador. As rotas da API continuam conferindo academia, vínculo e papel.

## Verificações desta execução

| Área | Estado e evidência |
| --- | --- |
| API/Swagger | INTEGRADA E VERIFICADA: instalação, Prisma generate/validate, tipos, build, dois testes de contrato; 81 operações HTTP e 12 rejeições esperadas em PostgreSQL QA e SMTP fictício. |
| Equipe | INTEGRADA E VERIFICADA: segurança e 82 requisições, concorrência, conta existente, isolamento, auditoria e fluxos de navegador de convite, aceite, login por academia, edição, bloqueio, reativação, reemissão e revogação. GET conferido sem nova auditoria. |
| Web | INTEGRADA E VERIFICADA no alcance executado: lint, build, 16 testes Vitest e sete testes de cache/política; navegação dos dez módulos operacionais e Equipe com API QA; contato inválido; fotografias/fontes nas três larguras. |
| Android | INTEGRADA COM VERIFICAÇÃO PENDENTE: pub get, analyze sem problemas, seis testes Flutter e build APK debug concluídos; nenhum aparelho Android conectado para instalação nesta rodada. |
| PostgreSQL existente | INTEGRADA E VERIFICADA: backup custom restaurado em banco separado e registros comparados; 18 migrações já aplicadas, nenhuma pendente, diferenças históricas apenas de LF/CRLF. Nenhuma migração ou dado de demonstração aplicado ao principal. |
| Dependências | Audit web/backend com zero alertas após correções compatíveis. Não é garantia de ausência de vulnerabilidades. |

Os testes de componentes usam simulações; os testes API/Equipe usam PostgreSQL real separado. A navegação dos demais módulos não equivale a verificar todos os seus formulários no navegador. A suíte API verifica persistência e contratos das operações. Não foi criada uma suíte adicional de integração Flutter com API real nesta rodada.

## Limites

SMTP real requer configuração; entrega por provedor externo permanece pendente. Os testes enviaram apenas a destinatários fictícios em SMTP local. Instalação/abertura nativa em Android, fluxo autenticado no aparelho, assinatura de distribuição e API HTTPS permanecem pendentes. O APK produzido é debug. Não houve hospedagem nem publicação na Play Store.

Risco é heurístico e explicável; não há modelo preditivo treinado. Avisos pertencem ao aplicativo; não representam WhatsApp/push. Recebimentos são registros financeiros; não há gateway de cobrança automática. Retomada do servidor não comprova armazenamento offline durável. Configurações e demais expansões não implementadas seguem pendentes.

Backups, dumps, ambientes privados, credenciais, configurações de máquina e capturas QA ficam fora do Git. O relatório privado contém os locais de recuperação, resultados e estado de publicação.
