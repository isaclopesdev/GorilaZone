# GorilaZone

Plataforma SaaS para gestão de academias e acompanhamento de alunos, desenvolvida pela GzSquad como Trabalho de Conclusão de Curso.

## Integrantes

- Coelho
- Isac
- Arthur
- Robson

## Estrutura inicial

- `backend`: API em Node.js, Express e TypeScript.
- `web`: painel em React, TypeScript e Vite.
- `mobile`: aplicativo Flutter, que será criado após a instalação do Flutter SDK.
- `CRONOGRAMA.md`: marcos de desenvolvimento até a entrega.

## Executar o backend

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

A API ficará disponível em `http://localhost:3333/api`.

Antes da primeira execução, substitua `SUA_SENHA` no arquivo `backend/.env` pela senha local do usuário `gorilazone_app`. Nunca envie ou versione esse arquivo.

Para criar as primeiras tabelas no PostgreSQL:

```bash
npm run db:migrate -- --name estrutura_inicial
```

## Executar o Web

Em outro terminal:

```bash
cd web
copy .env.example .env
npm install
npm run dev
```

Abra o endereço informado pelo Vite. A página inicial verificará automaticamente a conexão com o backend.

## Primeiro objetivo técnico

O primeiro marco é simples e verificável: abrir o Web, consultar `GET /api/health` e mostrar que a API GorilaZone está online.
