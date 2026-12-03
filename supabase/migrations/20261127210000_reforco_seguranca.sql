-- =========================================================
-- Coleta Recife: reforço de segurança (revisão de 27/11/2026)
-- Já aplicada no projeto "Coleta Recife" (lnqimmppbngcpmnixihn).
--
-- 1) Limites sem "corrida": vários envios ao mesmo tempo não conseguem
--    passar do limite, porque a contagem roda com uma trava por conta.
-- 2) Contas anônimas bloqueadas no banco, mesmo que o login anônimo seja
--    ligado por engano no painel do Supabase.
-- =========================================================

-- ---------------------------------------------------------
-- 1) Relatos: trava por conta antes de contar
-- ---------------------------------------------------------
create or replace function public.validar_ponto_critico()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_hoje date := (now() at time zone 'America/Recife')::date;
begin
  -- Envios simultâneos da mesma conta esperam um pelo outro até o fim da transação
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('pontos_criticos:' || new.id_usuario::text, 0));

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

-- ---------------------------------------------------------
-- 1b) Mensagens de suporte: mesma trava
-- ---------------------------------------------------------
create or replace function public.limitar_mensagens_suporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id_usuario is distinct from auth.uid() then
    raise exception 'Mensagem só pode ser enviada em nome próprio.' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mensagens_suporte:' || new.id_usuario::text, 0));

  if (select count(*) from public.mensagens_suporte
      where id_usuario = auth.uid() and criado_em > now() - interval '24 hours') >= 5 then
    raise exception 'Você já enviou 5 mensagens nas últimas 24 horas. Nossa equipe vai responder; tente de novo amanhã.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.limitar_mensagens_suporte() from public, anon, authenticated;

-- ---------------------------------------------------------
-- 2) Contas anônimas não leem nem gravam nada
--    Políticas RESTRICTIVE somam-se às existentes: além de ser o dono,
--    o token não pode ser de uma sessão anônima.
-- ---------------------------------------------------------
create policy "Usuario: sem contas anônimas" on public.usuario
  as restrictive for all to authenticated
  using (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

create policy "Pontos: sem contas anônimas" on public.pontos_criticos
  as restrictive for all to authenticated
  using (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

create policy "Mensagens: sem contas anônimas" on public.mensagens_suporte
  as restrictive for all to authenticated
  using (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);
