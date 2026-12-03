-- =========================================================
-- Coleta Recife: o site não pede mais número de celular
-- Já aplicada no projeto "Coleta Recife" (lnqimmppbngcpmnixihn).
--
-- 1) O gatilho do cadastro deixa de ler o celular.
-- 2) A coluna celular_usuario sai da tabela usuario (junto saem a regra
--    de formato e a permissão de editar). Na data da mudança não havia
--    nenhum celular salvo.
-- =========================================================

create or replace function public.criar_usuario_no_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'nome', ''), '[<>[:cntrl:]]', '', 'g')), 80);
begin
  if coalesce(new.raw_user_meta_data ->> 'aceite_privacidade', '') <> 'true' then
    raise exception 'Para criar a conta, aceite a política de privacidade.' using errcode = 'P0001';
  end if;

  insert into public.usuario (id_usuario, nome_usuario, email_usuario)
  values (
    new.id,
    case when char_length(v_nome) >= 2 then v_nome else 'Morador(a)' end,
    lower(new.email)
  );
  return new;
end;
$$;
revoke execute on function public.criar_usuario_no_cadastro() from public, anon, authenticated;

alter table public.usuario drop column celular_usuario;
