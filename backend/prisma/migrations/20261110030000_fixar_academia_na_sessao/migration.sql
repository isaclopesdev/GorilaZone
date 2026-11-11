-- Preserve the selected membership across refresh-token rotations.
-- Old sessions stay valid until the next refresh, which requires sign-in.
ALTER TABLE "sessoes_usuarios"
    ADD COLUMN "membro_academia_id" UUID;
