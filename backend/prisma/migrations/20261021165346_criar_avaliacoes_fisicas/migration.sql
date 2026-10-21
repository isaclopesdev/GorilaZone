-- CreateTable
CREATE TABLE "avaliacoes_fisicas" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "avaliado_por_membro_id" UUID NOT NULL,
    "peso_kg" DOUBLE PRECISION,
    "altura_cm" DOUBLE PRECISION,
    "imc" DOUBLE PRECISION,
    "gordura_percentual" DOUBLE PRECISION,
    "massa_muscular_kg" DOUBLE PRECISION,
    "cintura_cm" DOUBLE PRECISION,
    "quadril_cm" DOUBLE PRECISION,
    "peitoral_cm" DOUBLE PRECISION,
    "braco_direito_cm" DOUBLE PRECISION,
    "braco_esquerdo_cm" DOUBLE PRECISION,
    "coxa_direita_cm" DOUBLE PRECISION,
    "coxa_esquerda_cm" DOUBLE PRECISION,
    "panturrilha_direita_cm" DOUBLE PRECISION,
    "panturrilha_esquerda_cm" DOUBLE PRECISION,
    "observacoes" TEXT,
    "avaliado_em" DATE NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "avaliacoes_fisicas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "avaliacoes_fisicas_academia_id_aluno_id_avaliado_em_idx" ON "avaliacoes_fisicas"("academia_id", "aluno_id", "avaliado_em");

-- CreateIndex
CREATE INDEX "avaliacoes_fisicas_academia_id_avaliado_em_idx" ON "avaliacoes_fisicas"("academia_id", "avaliado_em");

-- CreateIndex
CREATE INDEX "avaliacoes_fisicas_avaliado_por_membro_id_idx" ON "avaliacoes_fisicas"("avaliado_por_membro_id");

-- AddForeignKey
ALTER TABLE "avaliacoes_fisicas" ADD CONSTRAINT "avaliacoes_fisicas_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "avaliacoes_fisicas" ADD CONSTRAINT "avaliacoes_fisicas_academia_id_aluno_id_fkey" FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "avaliacoes_fisicas" ADD CONSTRAINT "avaliacoes_fisicas_academia_id_avaliado_por_membro_id_fkey" FOREIGN KEY ("academia_id", "avaliado_por_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
