-- Ranking de cidades por taxa de acerto nos simulados finalizados (histórico todo).
-- Só agregados: nunca ids, nomes, número de estudantes ou de questões.
-- Para entrar no ranking a cidade precisa de:
--   * v_min_estudantes: estudantes distintos com simulado finalizado (evita expor o aproveitamento de uma pessoa só);
--   * v_min_questoes: questões respondidas em tentativas finalizadas (evita taxa de amostra minúscula).
-- As demais cidades (com ao menos 1 perfil) voltam em `outras`, só como códigos, ordenados por nº de perfis.

CREATE OR REPLACE FUNCTION public.get_ranking_cidades()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_user_id uuid;
  v_min_estudantes constant int := 2;
  v_min_questoes constant int := 50;
  v_ranking jsonb;
  v_outras jsonb;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Usuário não autenticado' using errcode = 'P0001';
  end if;

  with taxa as (
    select p.faculdade_unidade as unidade,
           round(100.0 * sum(t.acertos) / sum(t.total_questoes), 1)::numeric(4,1) as taxa_acerto
    from public.tentativa t
    join public.profiles p on p.id = t.user_id
    where t.status = 'finalizada' and t.modo <> 'visualizar' and t.total_questoes > 0 and p.faculdade_unidade is not null
    group by p.faculdade_unidade
    having count(distinct t.user_id) >= v_min_estudantes and sum(t.total_questoes) >= v_min_questoes
  )
  select coalesce(jsonb_agg(jsonb_build_object('unidade', unidade, 'taxa_acerto', taxa_acerto)
                            order by taxa_acerto desc, unidade), '[]'::jsonb)
  into v_ranking
  from taxa;

  select coalesce(jsonb_agg(c.unidade order by c.perfis desc, c.unidade), '[]'::jsonb)
  into v_outras
  from (
    select p.faculdade_unidade as unidade, count(*) as perfis
    from public.profiles p
    where p.faculdade_unidade is not null
      and not (v_ranking @> jsonb_build_array(jsonb_build_object('unidade', p.faculdade_unidade)))
    group by p.faculdade_unidade
  ) c;

  return jsonb_build_object(
    'total_cidades', (
      select count(distinct p.faculdade_unidade) from public.profiles p where p.faculdade_unidade is not null
    ),
    'minha_unidade', (select p.faculdade_unidade from public.profiles p where p.id = v_user_id),
    'ranking', v_ranking,
    'outras', v_outras
  );
end;
$function$;

REVOKE ALL ON FUNCTION public.get_ranking_cidades() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_ranking_cidades() TO authenticated;
