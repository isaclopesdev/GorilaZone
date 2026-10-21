-- CreateEnum
CREATE TYPE "StatusPagamento" AS ENUM ('CONFIRMADO', 'ESTORNADO');

-- CreateEnum
CREATE TYPE "FormaPagamento" AS ENUM ('DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO', 'TRANSFERENCIA', 'BOLETO', 'OUTRO');

-- CreateTable
CREATE TABLE "pagamentos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "matricula_id" UUID NOT NULL,
    "registrado_por_membro_id" UUID NOT NULL,
    "estornado_por_membro_id" UUID,
    "valor_centavos" INTEGER NOT NULL,
    "forma_pagamento" "FormaPagamento" NOT NULL,
    "status" "StatusPagamento" NOT NULL DEFAULT 'CONFIRMADO',
    "competencia_em" DATE,
    "pago_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referencia" VARCHAR(120),
    "observacoes" TEXT,
    "estornado_em" TIMESTAMPTZ(3),
    "motivo_estorno" VARCHAR(500),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pagamentos_academia_id_status_pago_em_idx" ON "pagamentos"("academia_id", "status", "pago_em");

-- CreateIndex
CREATE INDEX "pagamentos_academia_id_forma_pagamento_pago_em_idx" ON "pagamentos"("academia_id", "forma_pagamento", "pago_em");

-- CreateIndex
CREATE INDEX "pagamentos_matricula_id_pago_em_idx" ON "pagamentos"("matricula_id", "pago_em");

-- CreateIndex
CREATE INDEX "pagamentos_competencia_em_idx" ON "pagamentos"("competencia_em");

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_matricula_id_fkey" FOREIGN KEY ("matricula_id") REFERENCES "matriculas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_registrado_por_membro_id_fkey" FOREIGN KEY ("registrado_por_membro_id") REFERENCES "membros_academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_estornado_por_membro_id_fkey" FOREIGN KEY ("estornado_por_membro_id") REFERENCES "membros_academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
