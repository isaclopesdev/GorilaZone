-- Ativação segura de alunos com código de uso único.
CREATE TABLE "ativacoes_alunos" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "criado_por_membro_id" UUID NOT NULL,
    "codigo_hash" CHAR(64) NOT NULL,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "utilizado_em" TIMESTAMPTZ(3),
    "revogado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "ativacoes_alunos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ativacoes_alunos_codigo_hash_key"
    ON "ativacoes_alunos"("codigo_hash");

CREATE INDEX "ativacoes_alunos_academia_id_aluno_id_expira_em_idx"
    ON "ativacoes_alunos"("academia_id", "aluno_id", "expira_em");

CREATE INDEX "ativacoes_alunos_criado_por_membro_id_idx"
    ON "ativacoes_alunos"("criado_por_membro_id");

ALTER TABLE "ativacoes_alunos"
    ADD CONSTRAINT "ativacoes_alunos_academia_id_fkey"
    FOREIGN KEY ("academia_id") REFERENCES "academias"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ativacoes_alunos"
    ADD CONSTRAINT "ativacoes_alunos_academia_id_aluno_id_fkey"
    FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ativacoes_alunos"
    ADD CONSTRAINT "ativacoes_alunos_academia_id_criado_por_membro_id_fkey"
    FOREIGN KEY ("academia_id", "criado_por_membro_id") REFERENCES "membros_academias"("academia_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- Registra explicitamente o encerramento de execuções canceladas.
ALTER TABLE "execucoes_treinos"
    ADD COLUMN "cancelado_em" TIMESTAMPTZ(3),
    ADD COLUMN "motivo_cancelamento" VARCHAR(500);

-- Em bases antigas, preserva a execução mais recente e encerra as demais abertas.
WITH execucoes_ordenadas AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (
            PARTITION BY "academia_id", "aluno_id"
            ORDER BY "iniciado_em" DESC, "criado_em" DESC, "id" DESC
        ) AS "posicao"
    FROM "execucoes_treinos"
    WHERE "status" = 'EM_ANDAMENTO'
)
UPDATE "execucoes_treinos" AS execucao
SET
    "status" = 'CANCELADO',
    "cancelado_em" = COALESCE(execucao."atualizado_em", CURRENT_TIMESTAMP),
    "motivo_cancelamento" = 'Execução encerrada automaticamente durante a migração para permitir apenas um treino em andamento por aluno.'
FROM execucoes_ordenadas
WHERE
    execucoes_ordenadas."id" = execucao."id"
    AND execucoes_ordenadas."posicao" > 1;

-- A regra é garantida no banco, inclusive sob requisições concorrentes.
CREATE UNIQUE INDEX "execucoes_treinos_uma_em_andamento_por_aluno_key"
    ON "execucoes_treinos"("academia_id", "aluno_id")
    WHERE "status" = 'EM_ANDAMENTO';

-- Corrige vínculos de alunos que já possuíam conta ativa antes desta migração.
UPDATE "membros_academias" AS membro
SET
    "status" = 'ATIVO',
    "entrou_em" = COALESCE(membro."entrou_em", CURRENT_TIMESTAMP),
    "desativado_em" = NULL
FROM "alunos" AS aluno
WHERE
    membro."id" = aluno."membro_id"
    AND membro."academia_id" = aluno."academia_id"
    AND membro."status" = 'CONVIDADO'
    AND aluno."status" = 'ATIVO'
    AND EXISTS (
        SELECT 1
        FROM "usuarios" AS usuario
        WHERE
            usuario."id" = membro."usuario_id"
            AND usuario."status" = 'ATIVO'
            AND usuario."senha_hash" IS NOT NULL
    );
