/*
  Warnings:

  - You are about to drop the column `ativa` on the `academias` table. All the data in the column will be lost.
  - You are about to drop the column `academia_id` on the `usuarios` table. All the data in the column will be lost.
  - You are about to drop the column `ativo` on the `usuarios` table. All the data in the column will be lost.
  - You are about to drop the column `papel` on the `usuarios` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[cnpj]` on the table `academias` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "StatusUsuario" AS ENUM ('PENDENTE', 'ATIVO', 'BLOQUEADO', 'DESATIVADO');

-- CreateEnum
CREATE TYPE "StatusAcademia" AS ENUM ('PENDENTE', 'ATIVA', 'SUSPENSA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "PapelMembro" AS ENUM ('PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'ALUNO');

-- CreateEnum
CREATE TYPE "StatusMembro" AS ENUM ('CONVIDADO', 'ATIVO', 'BLOQUEADO', 'INATIVO');

-- DropForeignKey
ALTER TABLE "usuarios" DROP CONSTRAINT "usuarios_academia_id_fkey";

-- DropIndex
DROP INDEX "usuarios_academia_id_idx";

-- AlterTable
ALTER TABLE "academias" DROP COLUMN "ativa",
ADD COLUMN     "cancelada_em" TIMESTAMPTZ(3),
ADD COLUMN     "cnpj" VARCHAR(18),
ADD COLUMN     "fuso_horario" VARCHAR(60) NOT NULL DEFAULT 'America/Sao_Paulo',
ADD COLUMN     "razao_social" VARCHAR(180),
ADD COLUMN     "status" "StatusAcademia" NOT NULL DEFAULT 'PENDENTE',
ALTER COLUMN "email" SET DATA TYPE VARCHAR(254);

-- AlterTable
ALTER TABLE "usuarios" DROP COLUMN "academia_id",
DROP COLUMN "ativo",
DROP COLUMN "papel",
ADD COLUMN     "desativado_em" TIMESTAMPTZ(3),
ADD COLUMN     "email_verificado_em" TIMESTAMPTZ(3),
ADD COLUMN     "status" "StatusUsuario" NOT NULL DEFAULT 'PENDENTE',
ADD COLUMN     "ultimo_login_em" TIMESTAMPTZ(3),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(254),
ALTER COLUMN "senha_hash" DROP NOT NULL;

-- DropEnum
DROP TYPE "PapelUsuario";

-- CreateTable
CREATE TABLE "membros_academias" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "papel" "PapelMembro" NOT NULL,
    "status" "StatusMembro" NOT NULL DEFAULT 'CONVIDADO',
    "entrou_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    "desativado_em" TIMESTAMPTZ(3),

    CONSTRAINT "membros_academias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "membros_academias_academia_id_papel_status_idx" ON "membros_academias"("academia_id", "papel", "status");

-- CreateIndex
CREATE INDEX "membros_academias_usuario_id_status_idx" ON "membros_academias"("usuario_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "membros_academias_academia_id_usuario_id_key" ON "membros_academias"("academia_id", "usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "academias_cnpj_key" ON "academias"("cnpj");

-- CreateIndex
CREATE INDEX "academias_status_idx" ON "academias"("status");

-- CreateIndex
CREATE INDEX "academias_cancelada_em_idx" ON "academias"("cancelada_em");

-- CreateIndex
CREATE INDEX "usuarios_status_idx" ON "usuarios"("status");

-- CreateIndex
CREATE INDEX "usuarios_desativado_em_idx" ON "usuarios"("desativado_em");

-- AddForeignKey
ALTER TABLE "membros_academias" ADD CONSTRAINT "membros_academias_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membros_academias" ADD CONSTRAINT "membros_academias_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
