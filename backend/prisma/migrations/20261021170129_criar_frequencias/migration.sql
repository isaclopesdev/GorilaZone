-- CreateEnum
CREATE TYPE "TipoFrequencia" AS ENUM ('QR', 'MANUAL');

-- CreateTable
CREATE TABLE "frequencias" (
    "id" UUID NOT NULL,
    "academia_id" UUID NOT NULL,
    "aluno_id" UUID NOT NULL,
    "registrado_por_membro_id" UUID NOT NULL,
    "tipo" "TipoFrequencia" NOT NULL,
    "entrada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacoes" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "frequencias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "frequencias_academia_id_entrada_em_idx" ON "frequencias"("academia_id", "entrada_em");

-- CreateIndex
CREATE INDEX "frequencias_academia_id_aluno_id_entrada_em_idx" ON "frequencias"("academia_id", "aluno_id", "entrada_em");

-- CreateIndex
CREATE INDEX "frequencias_academia_id_tipo_entrada_em_idx" ON "frequencias"("academia_id", "tipo", "entrada_em");

-- AddForeignKey
ALTER TABLE "frequencias" ADD CONSTRAINT "frequencias_academia_id_fkey" FOREIGN KEY ("academia_id") REFERENCES "academias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frequencias" ADD CONSTRAINT "frequencias_academia_id_aluno_id_fkey" FOREIGN KEY ("academia_id", "aluno_id") REFERENCES "alunos"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frequencias" ADD CONSTRAINT "frequencias_academia_id_registrado_por_membro_id_fkey" FOREIGN KEY ("academia_id", "registrado_por_membro_id") REFERENCES "membros_academias"("academia_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
