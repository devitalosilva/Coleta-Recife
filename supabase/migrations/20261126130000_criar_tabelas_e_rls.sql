-- =========================================================
-- Coleta Recife: estrutura do banco e segurança por linha (RLS)
--
-- E-mail e senha ficam no Supabase Auth (auth.users), com hash.
-- Nenhuma tabela do site guarda senha.
--
-- Já aplicada no projeto "Coleta Recife" (lnqimmppbngcpmnixihn).
-- Para recriar o banco em outro projeto, rode os arquivos desta pasta,
-- em ordem, no SQL Editor do Supabase.
-- =========================================================

-- ---------------------------------------------------------
-- 0) Negar por padrão
--    O Supabase dá acesso total a visitantes (anon) e usuários
--    (authenticated) em toda tabela, sequência e função nova do schema
--    public. Aqui, tudo o que for criado nasce SEM acesso: cada objeto
--    precisa de GRANT explícito e de RLS.
-- ---------------------------------------------------------
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;

-- ---------------------------------------------------------
-- 1) usuario: dados da conta (uma linha por pessoa cadastrada)
--    A linha é criada sozinha pelo gatilho do cadastro (seção 4).
-- ---------------------------------------------------------
create table public.usuario (
  id_usuario uuid primary key references auth.users (id) on delete cascade,
  nome_usuario text not null,
  email_usuario text not null,
  celular_usuario text,
  aceite_privacidade_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  constraint usuario_nome_valido
    check (char_length(nome_usuario) between 2 and 80 and btrim(nome_usuario) <> '' and nome_usuario !~ '[<>[:cntrl:]]'),
  constraint usuario_email_valido
    check (char_length(email_usuario) <= 254 and email_usuario ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint usuario_celular_valido
    check (celular_usuario is null or celular_usuario ~ '^[0-9]{10,11}$')
);
comment on table public.usuario is 'Pessoas cadastradas no Coleta Recife. A senha fica no Supabase Auth, nunca aqui.';
comment on column public.usuario.aceite_privacidade_em is 'Quando a pessoa aceitou a política de privacidade (LGPD).';

-- ---------------------------------------------------------
-- 2) pontos_criticos: relatos de lixo acumulado, entulho, descarte
--    irregular etc. Cada pessoa vê e apaga só os próprios relatos.
--    A coluna situacao só é alterada pela equipe (painel do Supabase).
--    Sem foto e sem GPS: só bairro e um ponto de referência.
-- ---------------------------------------------------------
create table public.pontos_criticos (
  id_ponto uuid primary key default gen_random_uuid(),
  id_usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null,
  bairro text not null,
  referencia text not null,
  descricao text,
  visto_em date not null default current_date,
  situacao text not null default 'recebido',
  criado_em timestamptz not null default now(),
  constraint pontos_tipo_valido
    check (tipo in ('lixo_acumulado', 'entulho', 'descarte_em_canal', 'lixeira_danificada', 'coleta_nao_passou', 'outro')),
  constraint pontos_bairro_valido
    check (char_length(bairro) between 2 and 60 and btrim(bairro) <> '' and bairro !~ '[<>[:cntrl:]]'),
  constraint pontos_referencia_valida
    check (char_length(referencia) between 5 and 160 and btrim(referencia) <> '' and referencia !~ '[<>[:cntrl:]]'),
  constraint pontos_descricao_valida
    check (descricao is null or (
      char_length(descricao) <= 600
      and descricao !~ '[<>]'
      and regexp_replace(descricao, '[\n\r\t]', '', 'g') !~ '[[:cntrl:]]'
    )),
  constraint pontos_situacao_valida
    check (situacao in ('recebido', 'em_analise', 'encaminhado', 'resolvido')),
  constraint pontos_data_valida
    check (visto_em >= date '2024-01-01')
);
comment on table public.pontos_criticos is 'Pontos críticos de resíduos relatados pelos usuários. Análises da equipe devem ser agregadas por bairro.';
create index pontos_criticos_usuario_criado_idx on public.pontos_criticos (id_usuario, criado_em desc);

-- ---------------------------------------------------------
-- 3) mensagens_suporte: dúvidas, problemas, sugestões e pedidos sobre
--    dados pessoais, enviados pela página Suporte.
--    Cada conta só insere; ninguém lê pelo site. A equipe lê no painel
--    (Table Editor > mensagens_suporte).
-- ---------------------------------------------------------
create table public.mensagens_suporte (
  id_mensagem uuid primary key default gen_random_uuid(),
  id_usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  assunto text not null,
  mensagem text not null,
  criado_em timestamptz not null default now(),
  constraint mensagens_assunto_valido
    check (assunto in ('duvida', 'problema_no_site', 'sugestao', 'privacidade_dados')),
  constraint mensagens_texto_valido
    check (
      char_length(mensagem) between 10 and 1000
      and btrim(mensagem) <> ''
      and mensagem !~ '[<>]'
      and regexp_replace(mensagem, '[\n\r\t]', '', 'g') !~ '[[:cntrl:]]'
    )
);
comment on table public.mensagens_suporte is 'Mensagens enviadas pela página Suporte. Só leitura pelo painel do Supabase.';
create index mensagens_suporte_usuario_criado_idx on public.mensagens_suporte (id_usuario, criado_em desc);

-- ---------------------------------------------------------
-- 4) Permissões mínimas (o que o site usa, e nada mais)
--    id, id_usuario, situacao e criado_em nunca podem ser alterados pelo site.
-- ---------------------------------------------------------
revoke all on table public.usuario, public.pontos_criticos, public.mensagens_suporte from anon, authenticated;

grant select on table public.usuario to authenticated;
grant update (nome_usuario, celular_usuario) on table public.usuario to authenticated;

grant select, delete on table public.pontos_criticos to authenticated;
grant insert (tipo, bairro, referencia, descricao, visto_em) on table public.pontos_criticos to authenticated;

grant insert (assunto, mensagem) on table public.mensagens_suporte to authenticated;

-- ---------------------------------------------------------
-- 5) Segurança por linha: cada pessoa só acessa o que é dela
-- ---------------------------------------------------------
alter table public.usuario enable row level security;
alter table public.pontos_criticos enable row level security;
alter table public.mensagens_suporte enable row level security;

create policy "Usuario: ler o próprio" on public.usuario
  for select to authenticated
  using ((select auth.uid()) = id_usuario);
create policy "Usuario: atualizar o próprio" on public.usuario
  for update to authenticated
  using ((select auth.uid()) = id_usuario)
  with check ((select auth.uid()) = id_usuario);

create policy "Pontos: ler os próprios" on public.pontos_criticos
  for select to authenticated
  using ((select auth.uid()) = id_usuario);
create policy "Pontos: criar em nome próprio" on public.pontos_criticos
  for insert to authenticated
  with check ((select auth.uid()) = id_usuario);
create policy "Pontos: apagar os próprios" on public.pontos_criticos
  for delete to authenticated
  using ((select auth.uid()) = id_usuario);

create policy "Mensagens: enviar em nome próprio" on public.mensagens_suporte
  for insert to authenticated
  with check ((select auth.uid()) = id_usuario);
