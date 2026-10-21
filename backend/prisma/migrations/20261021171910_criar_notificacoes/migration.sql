-- CreateEnum
CREATE TYPE "TipoNotificacao" AS ENUM ('GERAL', 'TREINO', 'PAGAMENTO', 'MATRICULA', 'FREQUENCIA', 'AVALIACAO', 'SISTEMA');

-- CreateTable
CREATE TABLE "notificacoes" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "criada_por_membro_id" UUID NOT NULL,
    "tipo" "TipoNotificacao" NOT NULL DEFAULT 'GERAL',
    "titulo" VARCHAR(120) NOT NULL,
    "mensagem" TEXT NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "notificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificacoes_destinatarios" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "notificacao_id" UUID NOT NULL,
    "membro_id" UUID NOT NULL,
    "lida_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificacoes_destinatarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notificacoes_academia_id_tipo_criado_em_idx" ON "notificacoes"("academia_id", "tipo", "criado_em");

-- CreateIndex
CREATE INDEX "notificacoes_academia_id_criado_em_idx" ON "notificacoes"("academia_id", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "notificacoes_academia_id_id_key" ON "notificacoes"("academia_id", "id");

-- CreateIndex
CREATE INDEX "notificacoes_destinatarios_academia_id_membro_id_lida_em_cr_idx" ON "notificacoes_destinatarios"("academia_id", "membro_id", "lida_em", "criado_em");

-- CreateIndex
CREATE INDEX "notificacoes_destinatarios_academia_id_notificacao_id_idx" ON "notificacoes_destinatarios"("academia_id", "notificacao_id");

-- CreateIndex
CREATE UNIQUE INDEX "notificacoes_destinatarios_notificacao_id_membro_id_key" ON "notificacoes_destinatarios"("notificacao_id", "membro_id");

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_academia_id_criada_por_membro_id_fkey" FOREIGN KEY ("academia_id", "criada_por_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes_destinatarios" ADD CONSTRAINT "notificacoes_destinatarios_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes_destinatarios" ADD CONSTRAINT "notificacoes_destinatarios_academia_id_notificacao_id_fkey" FOREIGN KEY ("academia_id", "notificacao_id") REFERENCES "notificacoes"("academia_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes_destinatarios" ADD CONSTRAINT "notificacoes_destinatarios_academia_id_membro_id_fkey" FOREIGN KEY ("academia_id", "membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
