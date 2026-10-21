-- CreateEnum
CREATE TYPE "PeriodicidadePlano" AS ENUM ('MENSAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL');

-- CreateEnum
CREATE TYPE "StatusPlano" AS ENUM ('ATIVO', 'INATIVO');

-- CreateTable
CREATE TABLE "planos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "descricao" TEXT,
    "valor_centavos" INTEGER NOT NULL,
    "periodicidade" "PeriodicidadePlano" NOT NULL,
    "status" "StatusPlano" NOT NULL DEFAULT 'ATIVO',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    "desativado_em" TIMESTAMPTZ(3),

    CONSTRAINT "planos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "planos_academia_id_status_criado_em_idx" ON "planos"("academia_id", "status", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "planos_academia_id_nome_key" ON "planos"("academia_id", "nome");

-- AddForeignKey
ALTER TABLE "planos" ADD CONSTRAINT "planos_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
