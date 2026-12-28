-- Notificação é curta: um título e no máximo uma linha. Encurta os textos que já
-- existiam; o corpo das funções é o de produção (27/12/2026), só o texto muda.

CREATE OR REPLACE FUNCTION public.criar_ticket(p_titulo text, p_descricao text, p_categoria text)
 RETURNS suporte_tickets
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_ticket public.suporte_tickets;
BEGIN
  INSERT INTO public.suporte_tickets (user_id, titulo, descricao, categoria)
  VALUES ((SELECT auth.uid()), p_titulo, p_descricao, p_categoria)
  RETURNING * INTO v_ticket;

  INSERT INTO public.suporte_mensagens (ticket_id, autor_id, mensagem, is_admin)
  VALUES (v_ticket.id, (SELECT auth.uid()), p_descricao, false);

  INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem)
  VALUES (
    (SELECT auth.uid()),
    'info',
    'Solicitação recebida',
    'Avisamos aqui quando responder.'
  );

  RETURN v_ticket;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_responder_ticket(p_ticket_id uuid, p_mensagem text)
 RETURNS suporte_mensagens
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_msg    public.suporte_mensagens;
  v_ticket public.suporte_tickets;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores';
  END IF;

  SELECT * INTO v_ticket FROM public.suporte_tickets WHERE id = p_ticket_id;

  INSERT INTO public.suporte_mensagens (ticket_id, autor_id, mensagem, is_admin)
  VALUES (p_ticket_id, (SELECT auth.uid()), p_mensagem, true)
  RETURNING * INTO v_msg;

  UPDATE public.suporte_tickets
  SET status = 'em_andamento'
  WHERE id = p_ticket_id AND status = 'aberto';

  INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem)
  VALUES (
    v_ticket.user_id,
    'info',
    'Resposta no seu chamado',
    left(v_ticket.titulo, 60)
  );

  RETURN v_msg;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_atualizar_status_ticket(p_ticket_id uuid, p_status text)
 RETURNS suporte_tickets
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_ticket public.suporte_tickets;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores';
  END IF;

  UPDATE public.suporte_tickets
  SET status = p_status
  WHERE id = p_ticket_id
  RETURNING * INTO v_ticket;

  IF p_status = 'resolvido' THEN
    INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem)
    VALUES (
      v_ticket.user_id,
      'info',
      'Chamado resolvido',
      left(v_ticket.titulo, 60)
    );
  END IF;

  RETURN v_ticket;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reabrir_ticket(p_ticket_id uuid)
 RETURNS suporte_tickets
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_ticket public.suporte_tickets;
  v_ticket_atualizado public.suporte_tickets;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado';
  END IF;

  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem reabrir chamados';
  END IF;

  SELECT *
  INTO v_ticket
  FROM public.suporte_tickets
  WHERE id = p_ticket_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chamado nao encontrado';
  END IF;

  IF v_ticket.status <> 'resolvido' THEN
    RAISE EXCEPTION 'Apenas chamados resolvidos podem ser reabertos';
  END IF;

  UPDATE public.suporte_tickets
  SET status = 'aberto'
  WHERE id = p_ticket_id
  RETURNING * INTO v_ticket_atualizado;

  INSERT INTO public.suporte_mensagens (ticket_id, autor_id, mensagem, is_admin)
  VALUES (p_ticket_id, v_uid, 'Chamado reaberto pela equipe de suporte.', true);

  IF v_ticket.user_id <> v_uid THEN
    INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem)
    VALUES (
      v_ticket.user_id,
      'info',
      'Chamado reaberto',
      left(v_ticket.titulo, 60)
    );
  END IF;

  RETURN v_ticket_atualizado;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notificar_nova_assinatura()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if (TG_OP = 'INSERT' and NEW.status = 'authorized') or
     (TG_OP = 'UPDATE' and NEW.status = 'authorized' and OLD.status <> 'authorized') then

    if not exists (
      select 1 from public.notificacoes
      where user_id = NEW.user_id
        and titulo = 'Bem-vindo à comunidade BoraMed!'
    ) then
      insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
      values (
        NEW.user_id,
        'info',
        'Bem-vindo à comunidade BoraMed!',
        'Troque dicas com outros alunos.',
        '{"link": "https://chat.whatsapp.com/JriNxPNzlmp3JJLTrL9rFi", "link_label": "Entrar na comunidade"}'::jsonb
      );
    end if;
  end if;

  return NEW;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_publicar_notas_regulamento(p_id uuid, p_publicar boolean, p_notificar boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_r            public.notas_regulamento%ROWTYPE;
  v_arquivado    UUID;
  v_notificados  INT := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_r FROM public.notas_regulamento WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'regulamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF p_publicar THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.notas_item i
        JOIN public.notas_dimensao d ON d.id = i.dimensao_id
        JOIN public.notas_eixo e ON e.id = d.eixo_id
       WHERE e.regulamento_id = p_id
    ) THEN
      RAISE EXCEPTION 'regulamento_vazio' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.notas_regulamento
       SET status = 'arquivado', atualizado_em = now()
     WHERE periodo = v_r.periodo AND status = 'publicado' AND id <> p_id
     RETURNING id INTO v_arquivado;

    UPDATE public.notas_regulamento
       SET status = 'publicado', publicado_em = COALESCE(publicado_em, now()), atualizado_em = now()
     WHERE id = p_id
     RETURNING * INTO v_r;

    IF p_notificar AND v_r.notificado_em IS NULL THEN
      INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem, dados)
      SELECT pr.id, 'info',
             'Suas notas do ' || v_r.periodo || 'º período, organizadas',
             'Veja quanto falta para os ' || trim_scale(v_r.nota_minima) || '.',
             jsonb_build_object('link', '/dashboard/notas')
        FROM public.profiles pr
        JOIN auth.users u ON u.id = pr.id
       WHERE pr.papel = 'aluno'
         AND pr.banido = false
         AND pr.periodo = v_r.periodo
         AND u.email_confirmed_at IS NOT NULL
         AND u.deleted_at IS NULL;
      GET DIAGNOSTICS v_notificados = ROW_COUNT;
      IF v_notificados > 0 THEN
        UPDATE public.notas_regulamento SET notificado_em = now() WHERE id = p_id
        RETURNING * INTO v_r;
      END IF;
    END IF;
  ELSE
    UPDATE public.notas_regulamento
       SET status = 'rascunho', atualizado_em = now()
     WHERE id = p_id
     RETURNING * INTO v_r;
  END IF;

  RETURN jsonb_build_object(
    'status', v_r.status,
    'publicado_em', v_r.publicado_em,
    'notificado_em', v_r.notificado_em,
    'notificados', v_notificados,
    'arquivado_id', v_arquivado
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_publicar_gabarito_prova(p_id uuid, p_publicar boolean, p_notificar boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_g           public.gabarito_prova%ROWTYPE;
  v_notificados INT := 0;
  v_nome        TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_g FROM public.gabarito_prova WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'gabarito_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF p_publicar THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.gabarito_prova_questao q
      WHERE q.gabarito_id = p_id AND (q.resposta IS NOT NULL OR q.anulada)
    ) THEN
      RAISE EXCEPTION 'gabarito_vazio' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.gabarito_prova
       SET status = 'publicado',
           -- Republicar não "renova" a data: a lista pública ordena por ela e
           -- o selo "novo" não deve voltar por uma correção de letra.
           publicado_em = COALESCE(publicado_em, now()),
           atualizado_em = now()
     WHERE id = p_id
     RETURNING * INTO v_g;

    IF p_notificar AND v_g.notificado_em IS NULL THEN
      v_nome := COALESCE(v_g.titulo, v_g.tipo_prova || ' · ' || v_g.periodo || 'º período');
      INSERT INTO public.notificacoes (user_id, tipo, titulo, mensagem, dados)
      SELECT pr.id, 'info',
             'Saiu o gabarito extraoficial: ' || v_nome,
             'Confira e calcule sua nota.',
             jsonb_build_object('link', '/dashboard/gabaritos/' || v_g.slug)
      FROM public.profiles pr
      JOIN auth.users u ON u.id = pr.id
      WHERE pr.papel = 'aluno'
        AND pr.banido = false
        AND pr.periodo = v_g.periodo
        AND u.email_confirmed_at IS NOT NULL
        AND u.deleted_at IS NULL;
      GET DIAGNOSTICS v_notificados = ROW_COUNT;

      -- Só "gasta" o aviso se alguém recebeu: publicar antes de existir aluno
      -- daquele período não pode impedir o aviso quando eles chegarem.
      IF v_notificados > 0 THEN
        UPDATE public.gabarito_prova SET notificado_em = now() WHERE id = p_id;
      END IF;
    END IF;
  ELSE
    UPDATE public.gabarito_prova
       SET status = 'rascunho', atualizado_em = now()
     WHERE id = p_id
     RETURNING * INTO v_g;
  END IF;

  RETURN jsonb_build_object(
    'status', v_g.status,
    'publicado_em', v_g.publicado_em,
    'notificados', v_notificados,
    'notificado_em', (SELECT notificado_em FROM public.gabarito_prova WHERE id = p_id)
  );
END;
$function$;
