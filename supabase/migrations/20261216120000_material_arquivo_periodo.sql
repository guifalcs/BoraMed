-- Período do curso em cada material, para o filtro da tela do aluno.
-- NULL = material geral, aparece em qualquer período filtrado.
ALTER TABLE public.material_arquivo
  ADD COLUMN IF NOT EXISTS periodo smallint
  CONSTRAINT material_arquivo_periodo_check CHECK (periodo BETWEEN 1 AND 12);

-- Os resumos APG publicados até aqui são todos do 1º período.
UPDATE public.material_arquivo SET periodo = 1 WHERE periodo IS NULL;
