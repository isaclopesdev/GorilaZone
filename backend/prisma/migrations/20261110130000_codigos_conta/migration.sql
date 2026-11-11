ALTER TABLE "usuarios" ADD COLUMN "email_recuperacao_verificado_em" TIMESTAMPTZ(3);
CREATE TYPE "FinalidadeCodigoConta" AS ENUM ('VERIFICAR_EMAIL', 'RECUPERAR_SENHA');
CREATE TABLE "codigos_conta" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "finalidade" "FinalidadeCodigoConta" NOT NULL,
    "codigo_hash" CHAR(64) NOT NULL,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "codigos_conta_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "codigos_conta_usuario_id_finalidade_key"
    ON "codigos_conta" ("usuario_id", "finalidade");
CREATE UNIQUE INDEX "codigos_conta_codigo_hash_key"
    ON "codigos_conta" ("codigo_hash");
ALTER TABLE "codigos_conta" ADD CONSTRAINT "codigos_conta_usuario_id_fkey"
    FOREIGN KEY ("usuario_id") REFERENCES "usuarios" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
