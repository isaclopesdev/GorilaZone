/*
  Warnings:

  - A unique constraint covering the columns `[academia_id,id]` on the table `membros_academias` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "StatusAluno" AS ENUM ('ATIVO', 'TRANCADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "alunos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "membro_id" UUID NOT NULL,
    "matricula" VARCHAR(30) NOT NULL,
    "status" "StatusAluno" NOT NULL DEFAULT 'ATIVO',
    "cpf" CHAR(11),
    "telefone" VARCHAR(20),
    "data_nascimento" DATE,
    "matriculado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "alunos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "alunos_academia_id_status_criado_em_idx" ON "alunos"("academia_id", "status", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "alunos_academia_id_membro_id_key" ON "alunos"("academia_id", "membro_id");

-- CreateIndex
CREATE UNIQUE INDEX "alunos_academia_id_matricula_key" ON "alunos"("academia_id", "matricula");

-- CreateIndex
CREATE UNIQUE INDEX "alunos_academia_id_cpf_key" ON "alunos"("academia_id", "cpf");

-- CreateIndex
CREATE UNIQUE INDEX "membros_academias_academia_id_id_key" ON "membros_academias"("academia_id", "id");

-- AddForeignKey
ALTER TABLE "alunos" ADD CONSTRAINT "alunos_academia_id_membro_id_fkey" FOREIGN KEY ("academia_id", "membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
