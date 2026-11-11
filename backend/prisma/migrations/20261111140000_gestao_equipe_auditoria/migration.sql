-- Additive audit history. Existing memberships and professional history are preserved.
CREATE TABLE "operacoes_equipe" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "autor_membro_id" UUID NOT NULL,
    "alvo_membro_id" UUID NOT NULL,
    "convite_id" UUID,
    "acao" VARCHAR(40) NOT NULL,
    "detalhes" JSONB NOT NULL DEFAULT '{}',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "operacoes_equipe_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "operacoes_equipe_academia_id_alvo_membro_id_criado_em_idx" ON "operacoes_equipe"("academia_id", "alvo_membro_id", "criado_em");
CREATE INDEX "operacoes_equipe_academia_id_autor_membro_id_idx" ON "operacoes_equipe"("academia_id", "autor_membro_id");
CREATE INDEX "sessoes_usuarios_membro_academia_id_revogada_em_idx" ON "sessoes_usuarios"("membro_academia_id", "revogada_em");
ALTER TABLE "operacoes_equipe" ADD CONSTRAINT "operacoes_equipe_academia_id_autor_membro_id_fkey" FOREIGN KEY ("academia_id", "autor_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "operacoes_equipe" ADD CONSTRAINT "operacoes_equipe_academia_id_alvo_membro_id_fkey" FOREIGN KEY ("academia_id", "alvo_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
