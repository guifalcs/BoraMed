-- Período do curso em cada deck, para o filtro da biblioteca de flashcards.
-- NULL = deck geral, aparece em qualquer período filtrado (mesma regra de material_arquivo).
ALTER TABLE public.flashcard_decks
  ADD COLUMN IF NOT EXISTS periodo smallint
  CONSTRAINT flashcard_decks_periodo_check CHECK (periodo BETWEEN 1 AND 12);

-- Sobrecargas com p_periodo (sem DEFAULT, para não ficarem ambíguas no PostgREST).
-- Toda autorização e validação continua na versão original, que elas chamam antes de
-- gravar; quem chama a versão original (MCP do aluno) não apaga o período do deck.
CREATE OR REPLACE FUNCTION public.flashcards_criar_deck(
  p_titulo text,
  p_descricao text,
  p_publico boolean,
  p_cards jsonb,
  p_periodo smallint
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_deck_id uuid := public.flashcards_criar_deck(p_titulo, p_descricao, p_publico, p_cards);
BEGIN
  UPDATE public.flashcard_decks SET periodo = p_periodo WHERE id = v_deck_id;
  RETURN v_deck_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.flashcards_criar_deck(text, text, boolean, jsonb, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flashcards_criar_deck(text, text, boolean, jsonb, smallint) TO authenticated;

CREATE OR REPLACE FUNCTION public.flashcards_atualizar_deck(
  p_deck_id uuid,
  p_titulo text,
  p_descricao text,
  p_publico boolean,
  p_cards jsonb,
  p_periodo smallint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  PERFORM public.flashcards_atualizar_deck(p_deck_id, p_titulo, p_descricao, p_publico, p_cards);
  UPDATE public.flashcard_decks SET periodo = p_periodo WHERE id = p_deck_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.flashcards_atualizar_deck(uuid, text, text, boolean, jsonb, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flashcards_atualizar_deck(uuid, text, text, boolean, jsonb, smallint) TO authenticated;

CREATE OR REPLACE FUNCTION public.flashcards_admin_salvar_deck_oficial(
  p_deck_id uuid,
  p_titulo text,
  p_descricao text,
  p_publico boolean,
  p_cards jsonb,
  p_periodo smallint
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_deck_id uuid := public.flashcards_admin_salvar_deck_oficial(p_deck_id, p_titulo, p_descricao, p_publico, p_cards);
BEGIN
  UPDATE public.flashcard_decks SET periodo = p_periodo WHERE id = v_deck_id;
  RETURN v_deck_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.flashcards_admin_salvar_deck_oficial(uuid, text, text, boolean, jsonb, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flashcards_admin_salvar_deck_oficial(uuid, text, text, boolean, jsonb, smallint) TO authenticated;

-- Feed: a lista é paginada, então o filtro é no servidor. DROP porque a assinatura muda.
DROP FUNCTION IF EXISTS public.flashcards_feed(text, int, int);
CREATE OR REPLACE FUNCTION public.flashcards_feed(
  p_ordenacao text DEFAULT 'recentes',
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0,
  p_periodo smallint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF NOT public.tem_acesso_avancado(v_user_id) THEN
    RAISE EXCEPTION 'Assinatura ativa necessaria' USING ERRCODE = 'P0011';
  END IF;
  IF p_ordenacao NOT IN ('recentes', 'curtidos') THEN
    RAISE EXCEPTION 'Ordenacao invalida' USING ERRCODE = 'P0008';
  END IF;

  WITH pagina AS (
    SELECT
      d.id,
      d.titulo,
      d.descricao,
      d.likes_count,
      d.cards_count,
      d.criado_em,
      d.periodo,
      d.user_id AS autor_id,
      coalesce(nullif(p.nome_completo, ''), split_part(p.email, '@', 1), 'Aluno') AS autor_nome,
      EXISTS (
        SELECT 1 FROM public.flashcard_deck_likes l
        WHERE l.deck_id = d.id AND l.user_id = v_user_id
      ) AS curtido_por_mim
    FROM public.flashcard_decks d
    LEFT JOIN public.profiles p ON p.id = d.user_id
    WHERE d.publico AND NOT d.oficial
      AND d.user_id IS NOT NULL
      AND NOT public.is_banned(d.user_id)
      AND (p_periodo IS NULL OR d.periodo IS NULL OR d.periodo = p_periodo)
    ORDER BY
      CASE WHEN p_ordenacao = 'curtidos' THEN d.likes_count END DESC,
      d.criado_em DESC
    OFFSET greatest(coalesce(p_offset, 0), 0)
    LIMIT least(greatest(coalesce(p_limit, 20), 1), 100)
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', pagina.id,
    'titulo', pagina.titulo,
    'descricao', pagina.descricao,
    'likes_count', pagina.likes_count,
    'cards_count', pagina.cards_count,
    'criado_em', pagina.criado_em,
    'periodo', pagina.periodo,
    'autor_id', pagina.autor_id,
    'autor_nome', pagina.autor_nome,
    'curtido_por_mim', pagina.curtido_por_mim
  ) ORDER BY
    CASE WHEN p_ordenacao = 'curtidos' THEN pagina.likes_count END DESC,
    pagina.criado_em DESC
  ), '[]'::jsonb)
  INTO v_result
  FROM pagina;

  RETURN v_result;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.flashcards_feed(text, int, int, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flashcards_feed(text, int, int, smallint) TO authenticated;
