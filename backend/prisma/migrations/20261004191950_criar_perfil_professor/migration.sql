-- CreateTable
CREATE TABLE "professores" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "membro_id" UUID NOT NULL,
    "cref" VARCHAR(30),
    "especialidades" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "professores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "professores_academia_id_criado_em_idx" ON "professores"("academia_id", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "professores_academia_id_membro_id_key" ON "professores"("academia_id", "membro_id");

-- CreateIndex
CREATE UNIQUE INDEX "professores_academia_id_cref_key" ON "professores"("academia_id", "cref");

-- AddForeignKey
ALTER TABLE "professores" ADD CONSTRAINT "professores_academia_id_membro_id_fkey" FOREIGN KEY ("academia_id", "membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
