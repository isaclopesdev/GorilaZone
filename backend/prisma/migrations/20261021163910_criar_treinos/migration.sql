/*
  Warnings:

  - A unique constraint covering the columns `[academia_id,id]` on the table `alunos` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "DiaSemana" AS ENUM ('SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO', 'DOMINGO');

-- CreateEnum
CREATE TYPE "StatusTreino" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "StatusExecucaoTreino" AS ENUM ('EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO');

-- CreateTable
CREATE TABLE "treinos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "criado_por_membro_id" UUID NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "objetivo" VARCHAR(200),
    "descricao" TEXT,
    "diasSemana" "DiaSemana"[] DEFAULT ARRAY[]::"DiaSemana"[],
    "inicio_em" DATE,
    "fim_em" DATE,
    "status" "StatusTreino" NOT NULL DEFAULT 'ATIVO',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    "desativado_em" TIMESTAMPTZ(3),

    CONSTRAINT "treinos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treinos_exercicios" (
    "id" UUID NOT NULL,
    "treino_id" UUID NOT NULL,
    "ordem" INTEGER NOT NULL,
    "nome" VARCHAR(160) NOT NULL,
    "grupo_muscular" VARCHAR(100),
    "series" INTEGER NOT NULL,
    "repeticoes" VARCHAR(50) NOT NULL,
    "carga_kg" DOUBLE PRECISION,
    "descanso_segundos" INTEGER,
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "treinos_exercicios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "execucoes_treinos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "treino_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "status" "StatusExecucaoTreino" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "iniciado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalizado_em" TIMESTAMPTZ(3),
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "execucoes_treinos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "execucoes_exercicios" (
    "id" UUID NOT NULL,
    "execucao_treino_id" UUID NOT NULL,
    "treino_exercicio_id" UUID NOT NULL,
    "concluido" BOOLEAN NOT NULL DEFAULT false,
    "series_realizadas" INTEGER,
    "repeticoes_realizadas" VARCHAR(100),
    "carga_kg" DOUBLE PRECISION,
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "execucoes_exercicios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "treinos_academia_id_aluno_id_status_idx" ON "treinos"("academia_id", "aluno_id", "status");

-- CreateIndex
CREATE INDEX "treinos_academia_id_status_criado_em_idx" ON "treinos"("academia_id", "status", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "treinos_academia_id_id_key" ON "treinos"("academia_id", "id");

-- CreateIndex
CREATE INDEX "treinos_exercicios_treino_id_idx" ON "treinos_exercicios"("treino_id");

-- CreateIndex
CREATE UNIQUE INDEX "treinos_exercicios_treino_id_ordem_key" ON "treinos_exercicios"("treino_id", "ordem");

-- CreateIndex
CREATE INDEX "execucoes_treinos_academia_id_aluno_id_iniciado_em_idx" ON "execucoes_treinos"("academia_id", "aluno_id", "iniciado_em");

-- CreateIndex
CREATE INDEX "execucoes_treinos_academia_id_status_iniciado_em_idx" ON "execucoes_treinos"("academia_id", "status", "iniciado_em");

-- CreateIndex
CREATE INDEX "execucoes_treinos_treino_id_iniciado_em_idx" ON "execucoes_treinos"("treino_id", "iniciado_em");

-- CreateIndex
CREATE INDEX "execucoes_exercicios_execucao_treino_id_idx" ON "execucoes_exercicios"("execucao_treino_id");

-- CreateIndex
CREATE INDEX "execucoes_exercicios_treino_exercicio_id_idx" ON "execucoes_exercicios"("treino_exercicio_id");

-- CreateIndex
CREATE UNIQUE INDEX "execucoes_exercicios_execucao_treino_id_treino_exercicio_id_key" ON "execucoes_exercicios"("execucao_treino_id", "treino_exercicio_id");

-- CreateIndex
CREATE UNIQUE INDEX "alunos_academia_id_id_key" ON "alunos"("academia_id", "id");

-- AddForeignKey
ALTER TABLE "treinos" ADD CONSTRAINT "treinos_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treinos" ADD CONSTRAINT "treinos_academia_id_aluno_id_fkey" FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treinos" ADD CONSTRAINT "treinos_academia_id_criado_por_membro_id_fkey" FOREIGN KEY ("academia_id", "criado_por_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treinos_exercicios" ADD CONSTRAINT "treinos_exercicios_treino_id_fkey" FOREIGN KEY ("treino_id") REFERENCES "treinos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execucoes_treinos" ADD CONSTRAINT "execucoes_treinos_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execucoes_treinos" ADD CONSTRAINT "execucoes_treinos_academia_id_treino_id_fkey" FOREIGN KEY ("academia_id", "treino_id") REFERENCES "treinos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execucoes_treinos" ADD CONSTRAINT "execucoes_treinos_academia_id_aluno_id_fkey" FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execucoes_exercicios" ADD CONSTRAINT "execucoes_exercicios_execucao_treino_id_fkey" FOREIGN KEY ("execucao_treino_id") REFERENCES "execucoes_treinos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execucoes_exercicios" ADD CONSTRAINT "execucoes_exercicios_treino_exercicio_id_fkey" FOREIGN KEY ("treino_exercicio_id") REFERENCES "treinos_exercicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
