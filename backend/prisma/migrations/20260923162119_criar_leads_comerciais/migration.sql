-- CreateEnum
CREATE TYPE "StatusLeadComercial" AS ENUM ('NOVO', 'EM_CONTATO', 'QUALIFICADO', 'CONVERTIDO', 'DESCARTADO');

-- CreateTable
CREATE TABLE "leads_comerciais" (
    "id" UUID NOT NULL,
    "nome_responsavel" VARCHAR(160) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "telefone" VARCHAR(30) NOT NULL,
    "nome_academia" VARCHAR(160) NOT NULL,
    "quantidade_alunos" INTEGER,
    "cidade" VARCHAR(120),
    "estado" CHAR(2),
    "mensagem" TEXT,
    "origem" VARCHAR(40) NOT NULL DEFAULT 'SITE_INSTITUCIONAL',
    "status" "StatusLeadComercial" NOT NULL DEFAULT 'NOVO',
    "consentimento_contato_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atendido_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "leads_comerciais_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "leads_comerciais_status_criado_em_idx" ON "leads_comerciais"("status", "criado_em");

-- CreateIndex
CREATE INDEX "leads_comerciais_email_idx" ON "leads_comerciais"("email");
