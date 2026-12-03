// =========================================================
// Coleta Recife · Edge Function "excluir-conta"
//
// Exclui a conta de quem está logado (direito de eliminação da LGPD).
// - Só aceita POST com o token do usuário (verify_jwt ligado na plataforma).
// - Confere o token no Supabase Auth (getUser) antes de qualquer coisa.
// - Exige senha digitada nos últimos 10 minutos, lida do claim "amr" do
//   token. Um token roubado antigo, mesmo válido, não apaga a conta.
// - Apaga pela API administrativa do Auth. A linha de "usuario", os relatos
//   e as mensagens saem junto (on delete cascade).
// A chave secreta (service_role) só existe aqui, no servidor; nunca no site.
// =========================================================
import { createClient } from "npm:@supabase/supabase-js@2.117.3";

// Endereços do site que podem chamar esta função, separados por vírgula, no
// segredo ORIGENS_PERMITIDAS (ex.: "https://usuario.github.io"). Sem o segredo,
// qualquer origem é aceita; o token do usuário continua obrigatório.
const ORIGENS = (Deno.env.get("ORIGENS_PERMITIDAS") ?? "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function origemPermitida(origem: string | null): boolean {
  if (ORIGENS.length === 0) return true;
  return origem !== null && ORIGENS.includes(origem);
}

function cabecalhosCors(origem: string | null): Record<string, string> {
  const base: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (ORIGENS.length === 0) base["Access-Control-Allow-Origin"] = "*";
  else if (origem && ORIGENS.includes(origem)) base["Access-Control-Allow-Origin"] = origem;
  return base;
}

const SENHA_RECENTE_SEGUNDOS = 600;

function responder(cors: Record<string, string>, status: number, corpo: Record<string, unknown>) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// Lê o payload do JWT (já validado pela plataforma e pelo getUser abaixo)
function lerPayload(token: string): Record<string, unknown> | null {
  try {
    const parte = token.split(".")[1];
    const base64 = parte.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(parte.length / 4) * 4, "=");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

// Momento (em segundos) do último login com senha, ou 0
function ultimoLoginComSenha(payload: Record<string, unknown> | null): number {
  const amr = payload && Array.isArray(payload.amr) ? payload.amr : [];
  let maior = 0;
  for (const item of amr) {
    if (item && typeof item === "object" && (item as Record<string, unknown>).method === "password") {
      const ts = Number((item as Record<string, unknown>).timestamp);
      if (Number.isFinite(ts) && ts > maior) maior = ts;
    }
  }
  return maior;
}

function chaveAdministrativa(): string {
  try {
    const chaves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof chaves.default === "string" && chaves.default) return chaves.default;
  } catch { /* usa a chave legada abaixo */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

Deno.serve(async (req: Request) => {
  const origem = req.headers.get("Origin");
  const cors = cabecalhosCors(origem);
  const responda = (status: number, corpo: Record<string, unknown>) => responder(cors, status, corpo);

  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (origem !== null && !origemPermitida(origem)) return responda(403, { erro: "Origem não permitida." });
  if (req.method !== "POST") return responda(405, { erro: "Método não permitido." });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return responda(401, { erro: "Entre na sua conta para excluí-la." });

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", chaveAdministrativa(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return responda(401, { erro: "Sua sessão terminou. Entre de novo para excluir a conta." });

  const agora = Math.floor(Date.now() / 1000);
  if (ultimoLoginComSenha(lerPayload(token)) < agora - SENHA_RECENTE_SEGUNDOS) {
    return responda(403, { erro: "Por segurança, digite sua senha de novo para excluir a conta." });
  }

  const { error: erroExcluir } = await admin.auth.admin.deleteUser(data.user.id);
  if (erroExcluir) {
    console.error("excluir-conta:", erroExcluir.message);
    return responda(500, { erro: "Não deu para excluir a conta agora. Tente de novo em instantes." });
  }
  return responda(200, { ok: true });
});
