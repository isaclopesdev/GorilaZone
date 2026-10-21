-- CreateEnum
CREATE TYPE "StatusMatricula" AS ENUM ('ATIVA', 'TRANCADA', 'CANCELADA', 'ENCERRADA');

-- CreateTable
CREATE TABLE "matriculas" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "plano_id" UUID NOT NULL,
    "criada_por_membro_id" UUID NOT NULL,
    "status" "StatusMatricula" NOT NULL DEFAULT 'ATIVA',
    "valor_centavos" INTEGER NOT NULL,
    "periodicidade" "PeriodicidadePlano" NOT NULL,
    "inicio_em" DATE NOT NULL,
    "proxima_cobranca_em" DATE NOT NULL,
    "observacoes" TEXT,
    "trancada_em" TIMESTAMPTZ(3),
    "cancelada_em" TIMESTAMPTZ(3),
    "encerrada_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "matriculas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "matriculas_academia_id_status_criado_em_idx" ON "matriculas"("academia_id", "status", "criado_em");

-- CreateIndex
CREATE INDEX "matriculas_academia_id_aluno_id_status_idx" ON "matriculas"("academia_id", "aluno_id", "status");

-- CreateIndex
CREATE INDEX "matriculas_academia_id_plano_id_status_idx" ON "matriculas"("academia_id", "plano_id", "status");

-- CreateIndex
CREATE INDEX "matriculas_proxima_cobranca_em_idx" ON "matriculas"("proxima_cobranca_em");

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_aluno_id_fkey" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_plano_id_fkey" FOREIGN KEY ("plano_id") REFERENCES "planos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_criada_por_membro_id_fkey" FOREIGN KEY ("criada_por_membro_id") REFERENCES "membros_academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
