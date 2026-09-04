-- CreateTable
CREATE TABLE "convites_academias" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "criado_por_membro_id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "papel" "PapelMembro" NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "aceito_em" TIMESTAMPTZ(3),
    "revogado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "convites_academias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessoes_usuarios" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "familia_id" UUID NOT NULL,
    "refresh_token_hash" CHAR(64) NOT NULL,
    "substituida_por_id" UUID,
    "endereco_ip" VARCHAR(45),
    "agente_usuario" VARCHAR(500),
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "ultimo_uso_em" TIMESTAMPTZ(3),
    "revogada_em" TIMESTAMPTZ(3),
    "motivo_revogacao" VARCHAR(120),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessoes_usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "convites_academias_token_hash_key" ON "convites_academias"("token_hash");

-- CreateIndex
CREATE INDEX "convites_academias_academia_id_email_idx" ON "convites_academias"("academia_id", "email");

-- CreateIndex
CREATE INDEX "convites_academias_criado_por_membro_id_idx" ON "convites_academias"("criado_por_membro_id");

-- CreateIndex
CREATE INDEX "convites_academias_expira_em_idx" ON "convites_academias"("expira_em");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_usuarios_refresh_token_hash_key" ON "sessoes_usuarios"("refresh_token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_usuarios_substituida_por_id_key" ON "sessoes_usuarios"("substituida_por_id");

-- CreateIndex
CREATE INDEX "sessoes_usuarios_usuario_id_revogada_em_idx" ON "sessoes_usuarios"("usuario_id", "revogada_em");

-- CreateIndex
CREATE INDEX "sessoes_usuarios_familia_id_idx" ON "sessoes_usuarios"("familia_id");

-- CreateIndex
CREATE INDEX "sessoes_usuarios_expira_em_idx" ON "sessoes_usuarios"("expira_em");

-- AddForeignKey
ALTER TABLE "convites_academias" ADD CONSTRAINT "convites_academias_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "convites_academias" ADD CONSTRAINT "convites_academias_criado_por_membro_id_fkey" FOREIGN KEY ("criado_por_membro_id") REFERENCES "membros_academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessoes_usuarios" ADD CONSTRAINT "sessoes_usuarios_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessoes_usuarios" ADD CONSTRAINT "sessoes_usuarios_substituida_por_id_fkey" FOREIGN KEY ("substituida_por_id") REFERENCES "sessoes_usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
