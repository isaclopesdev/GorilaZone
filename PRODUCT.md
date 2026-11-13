# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Frontend web: React, TypeScript, Vite. Aplicativo Android: Flutter/Dart. Backend: Node.js, Express e TypeScript. Persistência: Prisma e PostgreSQL.

## Users

Academias pequenas e médias usam a GorilaZone para administrar o negócio e acompanhar seus alunos. Proprietário e administrador configuram e supervisionam a academia; recepcionistas operam tarefas administrativas e atendimento; professores acompanham treinos e evolução; alunos consultam e registram sua experiência pelo aplicativo Android. Cada papel tem permissões próprias.

## Product Purpose

A GorilaZone é um SaaS multiacademia que conecta gestão administrativa, operação da recepção, acompanhamento dos professores e experiência do aluno. Seu objetivo é reunir os dados da rotina para ajudar a academia a acompanhar cada aluno e apoiar sua retenção.

A classificação inicial de risco de abandono é heurística e baseada em regras explícitas. Não deve ser descrita como inteligência artificial preditiva treinada.

## Positioning

O diferencial pretendido é integrar dados administrativos, financeiros, de frequência, treino e avaliação para dar à equipe uma visão mais contínua do acompanhamento e da retenção dos alunos. Esse posicionamento é um objetivo do produto; não implica eficácia comprovada nem classificação preditiva treinada.

## Operating Context

A landing page apresenta o produto. O painel web entrega a operação da academia para proprietário, administrador, recepcionista e professor. O aplicativo Android atende a experiência do aluno. A plataforma é multiacademia, com dados e permissões associados à academia e ao papel do membro.

## Capabilities and Constraints

### Escopo do MVP — objetivo do produto

O MVP contempla cadastro e gestão de alunos e equipe; planos e matrículas; financeiro; fichas de treino; execução do treino com registro de cargas e repetições; avaliações físicas; registro de frequência manual e por QR Code; notificações; dashboard e relatórios. A integração desses dados deve apoiar o acompanhamento da atividade dos alunos e uma classificação inicial de risco de abandono baseada em regras explicáveis.

### Estado confirmado no código — fotografia da implementação

A base do repositório confirma React/TypeScript/Vite para web, Node.js/Express/TypeScript no backend, Prisma com PostgreSQL e Flutter/Dart com configuração Android. O schema Prisma define academias, membros com papéis de proprietário, administrador, recepcionista, professor e aluno, além de alunos, professores, planos, matrículas, pagamentos, treinos e execução, avaliações físicas, frequências e notificações. Há rotas e módulos de API para esses domínios, dashboard/relatórios, autenticação e leads comerciais.

A consolidação de 13/11/2026 recupera landing fotográfica, login, dashboard conectado e os módulos de alunos, Equipe, planos/matrículas, pagamentos, treinos, avaliações, frequência, Comunicação, Retenção e Relatórios. O sino abre Comunicação. O cache e os estados locais pertencem ao usuário, academia e papel; as rotas e a API aplicam permissões próprias. Em Relatórios, a recepção consulta frequência e a direção também consulta financeiro.

O aplicativo Android inclui abertura, ativação, login, treino do dia, execução/retomada/histórico, descanso, QR, avaliações/evolução, avisos, perfil, matrícula, pagamentos e segurança. Análise Flutter, seis testes e compilação APK debug passaram. Instalação e uso autenticado no aparelho continuam pendentes nesta rodada, sem Android conectado. Não há comprovação de armazenamento offline durável.

As 81 operações da API e 12 rejeições esperadas foram verificadas com PostgreSQL QA e SMTP fictício. Equipe passou em testes próprios de segurança, concorrência, isolamento e navegador. A web passou em lint/build, 16 testes Vitest e sete testes de cache/política, além de navegação com API QA. Fotografias e fontes carregaram em 390/768/1440 px. Esse alcance não confirma todos os formulários em navegador nem prontidão para produção. CONSOLIDACAO.md detalha fontes e limites.

A apresentação de risco usa regras heurísticas e fatores explicáveis. SMTP real, distribuição Android e hospedagem permanecem pendentes. Avisos são internos ao app; recebimentos não implicam gateway de cobrança automática. O PostgreSQL e os ambientes reais foram preservados e nenhum seed de demonstração foi executado no banco existente.

### Expansões futuras — além do MVP

Não foram especificadas. Registrar funcionalidades futuras quando forem priorizadas; não inferir automações, integrações ou inteligência preditiva.

## Brand Commitments

Preservar o nome GorilaZone e a identidade preta e laranja. A plataforma tem cinco papéis com permissões próprias: proprietário, administrador, recepcionista, professor e aluno.

## Evidence on Hand

Há código-fonte, schema Prisma, migrações, rotas e módulos web e Android no repositório. Ativos de marca disponíveis incluem `web/src/assets/logo_gorilazone.png` e `mobile/assets/images/logo_gorilazone.png`. Não há evidência confirmada de resultados de retenção, depoimentos, clientes, benchmarks ou desempenho da classificação; não fabricar tais alegações.

## Product Principles

- Manter os dados e operações isolados por academia.
- Dar a cada papel acesso adequado ao seu trabalho.
- Conectar gestão e acompanhamento do aluno ao longo da rotina da academia.
- Apresentar o risco inicial de abandono como heurística baseada em regras compreensíveis.
- Distinguir funcionalidades planejadas de capacidades confirmadas na implementação.
