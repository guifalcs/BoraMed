-- Cupom na assinatura mensal do cartão (Asaas): o desconto vale pelos N
-- primeiros meses e depois a assinatura volta ao preço cheio. N é por cupom
-- (padrão 1). Em compra única (Pix, semestral) o cupom segue valendo sobre o
-- valor da compra, como antes: esta coluna não muda nada ali.
alter table public.cupom
  add column if not exists meses_desconto integer not null default 1
  check (meses_desconto between 1 and 12);

comment on column public.cupom.meses_desconto is
  'Assinatura mensal no cartão: quantas cobranças saem com desconto (e contam para comissão).';

-- Escrita do admin (a tabela só aceita escrita via RPC). Separada de
-- admin_salvar_cupom para não recriar a função inteira por um campo.
create or replace function public.admin_definir_meses_cupom(p_id uuid, p_meses integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'permission_denied' using errcode = 'P0001';
  end if;
  if p_meses is null or p_meses < 1 or p_meses > 12 then
    raise exception 'meses_invalidos' using errcode = 'P0001';
  end if;
  update public.cupom set meses_desconto = p_meses where id = p_id;
  if not found then
    raise exception 'cupom_nao_encontrado' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.admin_definir_meses_cupom(uuid, integer) from public, anon;
grant execute on function public.admin_definir_meses_cupom(uuid, integer) to authenticated;

-- Leitura para o checkout mostrar "desconto nos N primeiros meses". Só expõe
-- esse número, e só de cupom ativo; a validação continua em validar_cupom.
create or replace function public.cupom_meses_desconto(p_codigo text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select c.meses_desconto
  from public.cupom c
  where c.codigo = upper(btrim(coalesce(p_codigo, ''))) and c.ativo;
$$;

revoke all on function public.cupom_meses_desconto(text) from public, anon;
grant execute on function public.cupom_meses_desconto(text) to authenticated;
