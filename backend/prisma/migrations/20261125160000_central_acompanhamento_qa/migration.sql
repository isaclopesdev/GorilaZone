BEGIN;
-- CreateEnum
CREATE TYPE "CategoriaTarefa" AS ENUM ('ADMINISTRATIVA', 'TECNICA');

-- CreateEnum
CREATE TYPE "PrioridadeTarefa" AS ENUM ('BAIXA', 'NORMAL', 'ALTA');

-- CreateEnum
CREATE TYPE "SituacaoTarefa" AS ENUM ('ABERTA', 'EM_ANDAMENTO', 'AGUARDANDO_RETORNO', 'CONCLUIDA', 'CANCELADA');

-- CreateTable
CREATE TABLE "tarefas_acompanhamento" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID,
    "criador_id" UUID NOT NULL,
    "responsavel_id" UUID,
    "categoria" "CategoriaTarefa" NOT NULL,
    "titulo" VARCHAR(140) NOT NULL,
    "prioridade" "PrioridadeTarefa" NOT NULL DEFAULT 'NORMAL',
    "situacao" "SituacaoTarefa" NOT NULL DEFAULT 'ABERTA',
    "prazo" DATE NOT NULL,
    "proxima_acao" VARCHAR(500),
    "proxima_data" DATE,
    "episodio" VARCHAR(100),
    "nivel_risco" VARCHAR(10),
    "evidencia" JSONB,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tarefas_acompanhamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eventos_acompanhamento" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "tarefa_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "operacao_id" UUID NOT NULL,
    "assinatura" CHAR(64) NOT NULL,
    "proxima_acao" VARCHAR(500),
    "data_prevista" DATE,
    "versao" INTEGER NOT NULL,
    "acao" VARCHAR(24) NOT NULL,
    "resultado" VARCHAR(500) NOT NULL,
    "observacao" VARCHAR(1500),
    "canal" VARCHAR(16),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eventos_acompanhamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tarefas_acompanhamento_academia_id_responsavel_id_situacao__idx" ON "tarefas_acompanhamento"("academia_id", "responsavel_id", "situacao", "prazo");

-- CreateIndex
CREATE INDEX "tarefas_acompanhamento_academia_id_categoria_prazo_priorida_idx" ON "tarefas_acompanhamento"("academia_id", "categoria", "prazo", "prioridade", "id");

-- CreateIndex
CREATE UNIQUE INDEX "tarefas_acompanhamento_academia_id_id_key" ON "tarefas_acompanhamento"("academia_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "tarefa_episodio_unico" ON "tarefas_acompanhamento"("academia_id", "aluno_id", "categoria", "episodio");

-- CreateIndex
CREATE UNIQUE INDEX "evento_operacao_unica" ON "eventos_acompanhamento"("academia_id", "autor_id", "operacao_id");

-- CreateIndex
CREATE UNIQUE INDEX "evento_versao_unica" ON "eventos_acompanhamento"("academia_id", "tarefa_id", "versao");

-- AddForeignKey
ALTER TABLE "tarefas_acompanhamento" ADD CONSTRAINT "tarefas_acompanhamento_academia_id_aluno_id_fkey" FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas_acompanhamento" ADD CONSTRAINT "tarefas_acompanhamento_academia_id_criador_id_fkey" FOREIGN KEY ("academia_id", "criador_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas_acompanhamento" ADD CONSTRAINT "tarefas_acompanhamento_academia_id_responsavel_id_fkey" FOREIGN KEY ("academia_id", "responsavel_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos_acompanhamento" ADD CONSTRAINT "eventos_acompanhamento_academia_id_autor_id_fkey" FOREIGN KEY ("academia_id", "autor_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos_acompanhamento" ADD CONSTRAINT "eventos_acompanhamento_academia_id_tarefa_id_fkey" FOREIGN KEY ("academia_id", "tarefa_id") REFERENCES "tarefas_acompanhamento"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tarefas_acompanhamento" ADD CONSTRAINT "tarefa_estado_valido" CHECK (
    ("situacao" <> 'EM_ANDAMENTO' OR "responsavel_id" IS NOT NULL) AND
    ("situacao" <> 'AGUARDANDO_RETORNO' OR ("responsavel_id" IS NOT NULL AND "proxima_acao" IS NOT NULL AND "proxima_data" IS NOT NULL))
);
COMMIT;
