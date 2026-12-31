-- Retrato do acervo para as páginas públicas /medicina-afya (SEO).
-- Rodar só leitura em produção e passar o resultado para montar-acervo-seo.mjs.
-- Só entram temas com 3+ questões ativas: tema com 1–2 questões não sustenta página.
select json_build_object('gerado_em', now()::date, 'disciplinas', json_agg(d order by d.periodo, d.sigla)) snapshot from (
  select dd.id, dd.sigla, dd.nome, dd.periodo,
    (select count(distinct q.id) from tema t join questao_tema qt on qt.tema_id=t.id join questao q on q.id=qt.questao_id and q.status='ativa' where t.disciplina_id=dd.id) questoes,
    (select count(distinct q.id) from tema t join questao_tema qt on qt.tema_id=t.id join questao q on q.id=qt.questao_id and q.status='ativa' and q.formato='resposta_aberta_curta' where t.disciplina_id=dd.id) discursivas,
    (select count(distinct q.id) from tema t join questao_tema qt on qt.tema_id=t.id join questao q on q.id=qt.questao_id and q.status='ativa' and q.tipo_questao='laboratorio' where t.disciplina_id=dd.id) laboratorio,
    coalesce((select json_agg(json_build_object('id',x.id,'nome',x.nome,'questoes',x.qtd) order by x.qtd desc, x.nome) from (
      select t.id, t.nome, count(distinct q.id) qtd from tema t join questao_tema qt on qt.tema_id=t.id join questao q on q.id=qt.questao_id and q.status='ativa'
      where t.disciplina_id=dd.id group by t.id, t.nome having count(distinct q.id)>=3) x), '[]') temas
  from disciplina dd
) d
