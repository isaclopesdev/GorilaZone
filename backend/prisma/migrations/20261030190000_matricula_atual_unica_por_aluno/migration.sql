-- Garante no banco que cada aluno tenha no máximo uma matrícula atual.
-- A migração interrompe se encontrar dados conflitantes para evitar cancelar
-- contratos existentes automaticamente.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "matriculas"
        WHERE "status" IN ('ATIVA', 'TRANCADA')
        GROUP BY "academia_id", "aluno_id"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Existem alunos com mais de uma matrícula ativa/trancada. Corrija os registros antes de aplicar esta migração.';
    END IF;
END;
$$;

CREATE UNIQUE INDEX "matriculas_uma_atual_por_aluno_key"
    ON "matriculas" ("academia_id", "aluno_id")
    WHERE "status" IN ('ATIVA', 'TRANCADA');
