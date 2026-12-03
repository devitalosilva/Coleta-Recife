-- =========================================================
-- Coleta Recife: gatilhos e limites por conta
-- Já aplicada no projeto "Coleta Recife" (lnqimmppbngcpmnixihn).
--
-- Todas as funções rodam com search_path fixo ('') e nenhuma pode ser
-- chamada pela API. A exclusão de conta fica na Edge Function
-- supabase/functions/excluir-conta (usa a API administrativa do Auth
-- no servidor e exige senha digitada há menos de 10 minutos).
-- =========================================================

-- ---------------------------------------------------------
-- 1) Cadastro: cria a linha em public.usuario
--    Nome e celular vêm de options.data do signUp. O nome perde < > e
--    caracteres de controle; celular inválido vira nulo.
--    Sem o aceite da política de privacidade, o cadastro é recusado.
-- ---------------------------------------------------------
create function public.criar_usuario_no_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'nome', ''), '[<>[:cntrl:]]', '', 'g')), 80);
  v_celular text := regexp_replace(coalesce(new.raw_user_meta_data ->> 'celular', ''), '\D', '', 'g');
begin
  if coalesce(new.raw_user_meta_data ->> 'aceite_privacidade', '') <> 'true' then
    raise exception 'Para criar a conta, aceite a política de privacidade.' using errcode = 'P0001';
  end if;

  insert into public.usuario (id_usuario, nome_usuario, email_usuario, celular_usuario)
  values (
    new.id,
    case when char_length(v_nome) >= 2 then v_nome else 'Morador(a)' end,
    lower(new.email),
    case when v_celular ~ '^[0-9]{10,11}$' then v_celular end
  );
  return new;
end;
$$;
revoke execute on function public.criar_usuario_no_cadastro() from public, anon, authenticated;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_usuario_no_cadastro();

-- Se o e-mail da conta mudar no Supabase Auth, a tabela acompanha
create function public.sincronizar_email_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.usuario set email_usuario = lower(new.email) where id_usuario = new.id;
  return new;
end;
$$;
revoke execute on function public.sincronizar_email_usuario() from public, anon, authenticated;

create trigger ao_mudar_email_usuario
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email and new.email is not null)
  execute function public.sincronizar_email_usuario();

-- ---------------------------------------------------------
-- 2) Pontos críticos: data coerente e limite por conta
--    (contra quem tenta encher o banco). Roda com as permissões de quem
--    insere, então a contagem só enxerga os relatos da própria pessoa.
-- ---------------------------------------------------------
create function public.validar_ponto_critico()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_hoje date := (now() at time zone 'America/Recife')::date;
begin
  if new.visto_em > v_hoje or new.visto_em < v_hoje - 365 then
    raise exception 'A data precisa ser de hoje ou de até um ano atrás.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.pontos_criticos
      where id_usuario = new.id_usuario and criado_em > now() - interval '24 hours') >= 10 then
    raise exception 'Você já enviou 10 relatos nas últimas 24 horas. Tente de novo amanhã.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.pontos_criticos where id_usuario = new.id_usuario) >= 300 then
    raise exception 'Sua conta chegou ao limite de 300 relatos. Apague os antigos para enviar novos.' using errcode = 'P0001';
  end if;
  new.situacao := 'recebido';
  return new;
end;
$$;
revoke execute on function public.validar_ponto_critico() from public, anon, authenticated;

create trigger validar_ponto_critico
  before insert on public.pontos_criticos
  for each row execute function public.validar_ponto_critico();

-- ---------------------------------------------------------
-- 3) Mensagens de suporte: até 5 por conta a cada 24 horas.
--    A pessoa não lê a tabela (sem SELECT), então a contagem precisa
--    rodar como dono da função; ela só conta as mensagens de auth.uid().
-- ---------------------------------------------------------
create function public.limitar_mensagens_suporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id_usuario is distinct from auth.uid() then
    raise exception 'Mensagem só pode ser enviada em nome próprio.' using errcode = '42501';
  end if;
  if (select count(*) from public.mensagens_suporte
      where id_usuario = auth.uid() and criado_em > now() - interval '24 hours') >= 5 then
    raise exception 'Você já enviou 5 mensagens nas últimas 24 horas. Nossa equipe vai responder; tente de novo amanhã.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.limitar_mensagens_suporte() from public, anon, authenticated;

create trigger limitar_mensagens_suporte
  before insert on public.mensagens_suporte
  for each row execute function public.limitar_mensagens_suporte();
