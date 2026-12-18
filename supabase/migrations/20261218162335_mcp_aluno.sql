SET local check_function_bodies = off;

CREATE TABLE "public"."mcp_aluno_uso" (
  "id"        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "criado_em" timestamp with time zone NOT NULL DEFAULT now(),
  "user_id"   uuid                     NOT NULL,
  "dia"       date                     NOT NULL,
  "pontos"    integer                  NOT NULL DEFAULT 0,
  "chamadas"  integer                  NOT NULL DEFAULT 0,
  CONSTRAINT "mcp_aluno_uso_chamadas_check" CHECK ((chamadas >= 0)),
  CONSTRAINT "mcp_aluno_uso_pkey" PRIMARY KEY (id),
  CONSTRAINT "mcp_aluno_uso_pontos_check" CHECK ((pontos >= 0)),
  CONSTRAINT "mcp_aluno_uso_user_id_dia_key" UNIQUE (user_id, dia)
);

ALTER TABLE "public"."mcp_aluno_uso"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."mcp_aluno_uso" FROM "anon";

CREATE OR REPLACE FUNCTION public.mcp_aluno_autorizar (
  p_peso integer
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public', 'pg_temp'
  AS $function$
declare
  v_uid uuid := auth.uid();
  v_nivel text;
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
  v_limite integer := public.mcp_aluno_limite_diario();
  v_usado integer;
begin
  if v_uid is null then
    raise exception 'Usuario nao autenticado' using errcode = 'P0001';
  end if;
  if p_peso is null or p_peso < 0 or p_peso > 50 then
    raise exception 'Peso invalido' using errcode = 'P0004';
  end if;
  if public.is_banned(v_uid) then
    raise exception 'mcp_aluno_banido' using errcode = 'P0009';
  end if;
  v_nivel := public.nivel_acesso(v_uid);
  if v_nivel is distinct from 'avancado' then
    raise exception 'mcp_aluno_plano_avancado' using errcode = 'P0011';
  end if;

  -- Upsert atômico: o WHERE do DO UPDATE recusa sem debitar quando estouraria o limite.
  insert into public.mcp_aluno_uso as u (user_id, dia, pontos, chamadas)
  values (v_uid, v_dia, p_peso, 1)
  on conflict (user_id, dia) do update
    set pontos = u.pontos + excluded.pontos,
        chamadas = u.chamadas + 1
    where u.pontos + excluded.pontos <= v_limite
  returning u.pontos into v_usado;

  if v_usado is null then
    -- detail leva o teto para a mensagem ao aluno não depender de número fixo no código
    raise exception 'mcp_aluno_limite_diario' using errcode = 'P0030', detail = v_limite::text;
  end if;

  return jsonb_build_object('nivel', v_nivel, 'usado', v_usado, 'limite', v_limite);
end;
$function$;

REVOKE ALL ON FUNCTION "public"."mcp_aluno_autorizar"(integer) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.mcp_aluno_limite_diario()
  RETURNS integer
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO 'public', 'pg_temp'
  AS $function$ select 200; $function$;

REVOKE ALL ON FUNCTION "public"."mcp_aluno_limite_diario"() FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.mcp_aluno_uso_hoje()
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SET search_path TO 'public', 'pg_temp'
  AS $function$
  select jsonb_build_object(
    'usado', coalesce((
      select u.pontos from public.mcp_aluno_uso u
      where u.user_id = (select auth.uid())
        and u.dia = (now() at time zone 'America/Sao_Paulo')::date
    ), 0),
    'limite', public.mcp_aluno_limite_diario()
  );
$function$;

REVOKE ALL ON FUNCTION "public"."mcp_aluno_uso_hoje"() FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.mcp_revisar_tentativa (
  p_tentativa_id uuid,
  p_offset       integer DEFAULT 0
)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'public', 'pg_temp'
  AS $function$
declare
  v_uid uuid := auth.uid();
  v_limite constant integer := 40;
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_t public.tentativa%rowtype;
  v_total integer;
  v_questoes jsonb;
begin
  if v_uid is null then
    raise exception 'Usuario nao autenticado' using errcode = 'P0001';
  end if;
  if public.is_banned(v_uid) then
    raise exception 'mcp_aluno_banido' using errcode = 'P0009';
  end if;
  -- Plano também aqui: a RPC é chamável direto pelo PostgREST, sem passar pela Edge Function.
  if public.nivel_acesso(v_uid) is distinct from 'avancado' then
    raise exception 'mcp_aluno_plano_avancado' using errcode = 'P0011';
  end if;

  select * into v_t from public.tentativa t where t.id = p_tentativa_id and t.user_id = v_uid;
  if not found then
    raise exception 'mcp_tentativa_nao_encontrada' using errcode = 'P0002';
  end if;
  if v_t.modo = 'visualizar' then
    raise exception 'mcp_tentativa_visualizar' using errcode = 'P0031';
  end if;
  if v_t.status <> 'finalizada' then
    raise exception 'mcp_tentativa_nao_finalizada' using errcode = 'P0005';
  end if;

  select count(*) into v_total from public.tentativa_resposta tr where tr.tentativa_id = v_t.id;

  select coalesce(jsonb_agg(item order by grp, ordem, resp_id), '[]'::jsonb)
  into v_questoes
  from (
    select
      pagina.grp, pagina.ordem, pagina.resp_id,
      jsonb_build_object(
        'ordem', pagina.ordem,
        'questao_id', q.id,
        'formato', q.formato,
        'disciplina', d.sigla,
        'temas', (
          select coalesce(jsonb_agg(t.nome order by t.nome), '[]'::jsonb)
          from public.questao_tema qt join public.tema t on t.id = qt.tema_id
          where qt.questao_id = q.id
        ),
        'enunciado_apoio', q.enunciado_apoio,
        'enunciado', q.enunciado,
        'tem_imagem', (q.imagem_url is not null
          or exists (select 1 from public.alternativa a where a.questao_id = q.id and a.imagem_url is not null)),
        'imagem_legenda', q.imagem_legenda,
        'anulada', (q.anulada or coalesce(pagina.anulada_usuario, false)),
        'respondida', (pagina.alternativa_id is not null or nullif(btrim(coalesce(pagina.resposta_texto, '')), '') is not null),
        'acerto', pagina.correta,
        'alternativas', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'letra', a.letra, 'texto', a.texto, 'correta', a.correta,
            'escolhida', (a.id = pagina.alternativa_id)
          ) order by a.ordem), '[]'::jsonb)
          from public.alternativa a where a.questao_id = q.id
        ),
        'resposta_texto', pagina.resposta_texto,
        'pontos', pagina.pontos,
        'resposta_modelo', q.resposta_modelo,
        'pontos_chave', coalesce(q.pontos_chave, '[]'::jsonb),
        'explicacao', q.explicacao,
        'referencia', q.referencia,
        'correcao_ia', (
          select jsonb_build_object(
            'status', rc.status, 'pontos', rc.pontos, 'feedback', rc.feedback,
            'pontos_atendidos', rc.pontos_atendidos, 'pontos_faltantes', rc.pontos_faltantes,
            'erros', rc.erros)
          from public.resposta_correcao rc where rc.tentativa_resposta_id = pagina.resp_id
        )
      ) as item
    from (
      select
        tr.id as resp_id, tr.questao_id, tr.alternativa_id, tr.resposta_texto, tr.correta,
        tr.pontos, tr.anulada_usuario,
        coalesce(tr.ordem_na_tentativa, 0) as ordem,
        case when coalesce(tr.anulada_usuario, false) then 2 when tr.correta is true then 1 else 0 end as grp
      from public.tentativa_resposta tr
      where tr.tentativa_id = v_t.id
      order by case when coalesce(tr.anulada_usuario, false) then 2 when tr.correta is true then 1 else 0 end,
        coalesce(tr.ordem_na_tentativa, 0), tr.id
      offset v_offset limit v_limite
    ) pagina
    join public.questao q on q.id = pagina.questao_id
    left join public.disciplina d on d.id = q.disciplina_id
  ) x;

  return jsonb_build_object(
    'tentativa_id', v_t.id,
    'prova_id', v_t.prova_id,
    'modo', v_t.modo,
    'nota', v_t.nota,
    'acertos', v_t.acertos,
    'total_questoes', v_t.total_questoes,
    'finalizada_em', v_t.finalizada_em,
    'total', v_total,
    'offset', v_offset,
    'limite', v_limite,
    'tem_mais', (v_offset + v_limite) < v_total,
    'questoes', v_questoes
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."mcp_revisar_tentativa"(uuid, integer) FROM PUBLIC, "anon";

ALTER TABLE "public"."mcp_aluno_uso"
  ADD CONSTRAINT "mcp_aluno_uso_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE POLICY "mcp_aluno_uso_select_own" ON "public"."mcp_aluno_uso"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

COMMENT ON TABLE "public"."mcp_aluno_uso" IS 'Pontos consumidos por dia (America/Sao_Paulo) pelo MCP do aluno. Escrita só via mcp_aluno_autorizar.';

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_autorizar"(integer) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."mcp_aluno_autorizar"(integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_autorizar"(integer) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_autorizar"(integer) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_limite_diario"() TO "authenticated";

REVOKE ALL ON FUNCTION "public"."mcp_aluno_limite_diario"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_limite_diario"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_limite_diario"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_uso_hoje"() TO "authenticated";

REVOKE ALL ON FUNCTION "public"."mcp_aluno_uso_hoje"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_uso_hoje"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_aluno_uso_hoje"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."mcp_revisar_tentativa"(uuid, integer) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."mcp_revisar_tentativa"(uuid, integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_revisar_tentativa"(uuid, integer) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."mcp_revisar_tentativa"(uuid, integer) TO "service_role";

REVOKE ALL ON TABLE "public"."mcp_aluno_uso" FROM "authenticated";

GRANT SELECT ON TABLE "public"."mcp_aluno_uso" TO "authenticated";

REVOKE ALL ON TABLE "public"."mcp_aluno_uso" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."mcp_aluno_uso" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."mcp_aluno_uso" TO "service_role";

