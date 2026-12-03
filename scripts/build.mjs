// =========================================================
// Coleta Recife · build de produção
//
// Gera a pasta dist/, que é a única coisa que vai para o servidor:
// - HTML, CSS e JS minificados e sem nenhum comentário;
// - JS próprio ofuscado (configuração leve, sem eval, compatível com a CSP);
// - {{SITE_URL}} trocado pelo endereço publicado (canonical, Open Graph, JSON-LD);
// - versão do sistema (Perfil > Conta) tirada do campo "version" do package.json;
// - bloqueios de clique direito, atalhos e seleção (src/bloqueios.*);
// - trava do DevTools (src/trava.js), carregada só depois da primeira interação;
// - conferências: nenhum comentário, nenhum rastro de ferramenta, SRI válido.
//
// Uso:  SITE_URL=https://usuario.github.io/Coleta_Recife/ npm run build
// =========================================================
import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify as minificarHtml } from "html-minifier-terser";
import CleanCSS from "clean-css";
import { minify as minificarJs } from "terser";
import JavaScriptObfuscator from "javascript-obfuscator";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(RAIZ, "dist");
const de = (...p) => path.join(RAIZ, ...p);
const para = (...p) => path.join(DIST, ...p);

function falhar(msg) {
  console.error("\n[build] " + msg + "\n");
  process.exit(1);
}

// ---------- Endereço publicado ----------
let SITE_URL = (process.env.SITE_URL || "").trim();
if (!SITE_URL) falhar("Defina SITE_URL, por exemplo: SITE_URL=https://usuario.github.io/Coleta_Recife/ npm run build");
if (!/^https?:\/\//.test(SITE_URL)) falhar("SITE_URL precisa começar com https://");
if (!SITE_URL.endsWith("/")) SITE_URL += "/";

// ---------- Opções ----------
const TERSER = {
  compress: { drop_console: true, drop_debugger: false, passes: 2 },
  mangle: true,
  format: { comments: false },
};

const OFUSCAR = {
  compact: true,
  target: "browser",
  stringArray: true,
  stringArrayThreshold: 0.75,
  identifierNamesGenerator: "hexadecimal",
  renameGlobals: false,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  selfDefending: false,
  disableConsoleOutput: false,
  sourceMap: false,
  unicodeEscapeSequence: false,
};

const HTML = {
  removeComments: true,
  collapseWhitespace: true,
  conservativeCollapse: false,
  removeRedundantAttributes: true,
  removeScriptTypeAttributes: true,
  removeStyleLinkTypeAttributes: true,
  minifyCSS: true,
  minifyJS: { compress: { drop_console: true }, mangle: true, format: { comments: false } },
  sortAttributes: false,
};

// JS de terceiros: não ofuscar (React já vem minificado; supabase-js fica idêntico por causa do SRI)
const SEM_OFUSCAR = new Set(["skeleton.js"]);

// ---------- Começo ----------
await rm(DIST, { recursive: true, force: true });
await mkdir(para("css"), { recursive: true });
await mkdir(para("js"), { recursive: true });

// Arquivos copiados como estão
await cp(de("imagens"), para("imagens"), { recursive: true });
await cp(de("vendor"), para("vendor"), { recursive: true });
// CSS de terceiros (Leaflet) também vai sem espaços nem comentários; o JS deles já vem minificado
for (const f of await readdir(de("vendor"))) {
  if (!f.endsWith(".css")) continue;
  const min = new CleanCSS({ level: { 1: { specialComments: 0 } }, returnPromise: false }).minify(await readFile(de("vendor", f), "utf8"));
  if (min.errors.length) falhar(`vendor/${f}: ${min.errors.join("; ")}`);
  await writeFile(para("vendor", f), min.styles);
}
await mkdir(para("fontes"), { recursive: true });
for (const f of await readdir(de("fontes"))) {
  if (f.endsWith(".woff2")) await cp(de("fontes", f), para("fontes", f));
}
await cp(de("favicon.ico"), para("favicon.ico"));
if (existsSync(de(".nojekyll"))) await cp(de(".nojekyll"), para(".nojekyll"));

// ---------- CSS ----------
const css = (await readFile(de("css", "style.css"), "utf8")) + "\n" + (await readFile(de("src", "bloqueios.css"), "utf8"));
const cssMin = new CleanCSS({ level: { 1: { specialComments: 0 } }, returnPromise: false }).minify(css);
if (cssMin.errors.length) falhar("CSS: " + cssMin.errors.join("; "));
await writeFile(para("css", "style.css"), cssMin.styles);

// ---------- JS ----------
async function processarJs(origem, destino, nome, trocas = []) {
  let codigo = await readFile(origem, "utf8");
  for (const [de_, para_] of trocas) {
    if (!codigo.includes(de_)) falhar(`${nome}: não achei "${de_}" para trocar`);
    codigo = codigo.replace(de_, para_);
  }
  const min = await minificarJs(codigo, TERSER);
  let saida = min.code;
  if (!SEM_OFUSCAR.has(nome)) {
    saida = JavaScriptObfuscator.obfuscate(saida, OFUSCAR).getObfuscatedCode();
  }
  await writeFile(destino, saida);
}
// No site publicado, o service worker (app instalável) fica ligado
const TROCAS = { "site.js": [["var APP_INSTALAVEL = false;", "var APP_INSTALAVEL = true;"]] };
for (const f of await readdir(de("js"))) {
  if (!f.endsWith(".js")) continue;
  await processarJs(de("js", f), para("js", f), f, TROCAS[f] || []);
}
await processarJs(de("src", "bloqueios.js"), para("js", "bloqueios.js"), "bloqueios.js");
await processarJs(de("src", "trava.js"), para("js", "trava.js"), "trava.js");
if (!(await readFile(para("js", "trava.js"), "utf8")).includes("debugger")) falhar("a trava do DevTools perdeu o debugger na minificação");

// ---------- Manifesto do app (JSON numa linha) ----------
await writeFile(para("manifest.webmanifest"), JSON.stringify(JSON.parse(await readFile(de("manifest.webmanifest"), "utf8"))));

// ---------- Licenças de terceiros (OFL e MIT pedem que o aviso acompanhe os arquivos) ----------
const licencas = [
  "Fonte Nunito\n" + (await readFile(de("fontes", "OFL-Nunito.txt"), "utf8")),
  existsSync(de("js", "skeleton.js.LEGAL.txt")) ? "React (em js/skeleton.js)\n" + (await readFile(de("js", "skeleton.js.LEGAL.txt"), "utf8")) : "",
  "supabase-js (em vendor/)\nCopyright (c) Supabase. Licença MIT: https://github.com/supabase/supabase-js/blob/master/LICENSE",
  "Leaflet 1.9.4 (em vendor/)\n" + (await readFile(de("vendor", "leaflet-LICENSE.txt"), "utf8")),
].filter(Boolean).join("\n\n----------------------------------------\n\n");
await writeFile(para("licencas-de-terceiros.txt"), licencas);

// ---------- HTML ----------
const vendorSri = "sha384-" + createHash("sha384").update(await readFile(de("vendor", "supabase-js-2.117.3.js"))).digest("base64");

const VERSAO = JSON.parse(await readFile(de("package.json"), "utf8")).version;

for (const f of await readdir(RAIZ)) {
  if (!f.endsWith(".html")) continue;
  let html = await readFile(de(f), "utf8");
  html = html.replaceAll("{{SITE_URL}}", SITE_URL);
  html = html.replace(/(<p class="versao-sistema">)Versão [^<]*(<\/p>)/, `$1Versão ${VERSAO}$2`);

  // JSON-LD numa linha só
  html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (_, json) =>
    `<script type="application/ld+json">${JSON.stringify(JSON.parse(json))}</script>`);

  // Bloqueios de produção logo depois do site.js
  const tagSite = '<script src="js/site.js" defer></script>';
  if (!html.includes(tagSite)) falhar(`${f}: não achei o site.js para incluir os bloqueios`);
  html = html.replace(tagSite, tagSite + '\n  <script src="js/bloqueios.js" defer></script>');

  // SRI do supabase-js tem que bater com o arquivo
  const sri = html.match(/vendor\/supabase-js-[\d.]+\.js" integrity="([^"]+)"/);
  if (sri && sri[1] !== vendorSri) falhar(`${f}: o SRI do supabase-js não confere com o arquivo de vendor/`);
  // Suporte carrega o supabase-js sob demanda: o SRI vai num atributo do js/suporte.js
  const sriSobDemanda = html.match(/data-supabase-sri="([^"]+)"/);
  if (sriSobDemanda && sriSobDemanda[1] !== vendorSri) falhar(`${f}: o data-supabase-sri não confere com o arquivo de vendor/`);

  const min = await minificarHtml(html, HTML);
  await writeFile(para(f), min);
}

// ---------- Service worker: versão nova a cada build (o cache antigo é apagado) ----------
{
  const hash = createHash("sha256");
  const todos = [];
  async function juntar(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await juntar(p); else todos.push(p);
    }
  }
  await juntar(DIST);
  todos.sort();
  for (const p of todos) hash.update(path.relative(DIST, p)).update(await readFile(p));
  const versao = hash.digest("hex").slice(0, 12);
  await processarJs(de("sw.js"), para("sw.js"), "sw.js", [["__VERSAO__", versao]]);
}

// ---------- Conferências (checklist 5.1 e 5.4) ----------
async function listar(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listar(p)));
    else out.push(p);
  }
  return out;
}
const arquivos = (await listar(DIST)).filter((p) => /\.(html|css|js)$/.test(p));
const problemas = [];
const RASTROS_FERRAMENTA = /claude|chatgpt|openai|copilot|anthropic|lovable|bolt\.new|cursor\.sh|sourceMappingURL/i;
const RASTROS = /claude|chatgpt|openai|\bgpt\b|copilot|anthropic|\bv0\b|lovable|bolt\.new|cursor\.sh|generated by|created with|artifact|lorem|example\.com|your company|john doe|sourceMappingURL|name="generator"|\{\{SITE_URL\}\}/i;
for (const p of arquivos) {
  const texto = await readFile(p, "utf8");
  const rel = path.relative(DIST, p);
  const terceiro = rel.startsWith("vendor") || rel === path.join("js", "skeleton.js");
  if (/<!--/.test(texto)) problemas.push(`${rel}: comentário HTML`);
  if (!terceiro && /\/\*/.test(texto)) problemas.push(`${rel}: comentário /* */`);
  if (texto.split("\n").some((l) => /^\s*\/\//.test(l))) problemas.push(`${rel}: comentário //`);
  // Nos arquivos de terceiros só se procura nome de ferramenta: frases como "created with"
  // aparecem em mensagens de erro da própria biblioteca
  const regra = terceiro ? RASTROS_FERRAMENTA : RASTROS;
  if (regra.test(texto)) problemas.push(`${rel}: rastro "${texto.match(regra)[0]}"`);
  if (/TODO|FIXME|XXX/.test(texto) && !terceiro) problemas.push(`${rel}: TODO/FIXME/XXX`);
  if (/console\.(log|warn|info)/.test(texto) && !terceiro) problemas.push(`${rel}: console.*`);
}
if (problemas.length) falhar("Conferência falhou:\n  " + problemas.join("\n  "));

console.log(`[build] dist/ pronto para ${SITE_URL} (${arquivos.length} arquivos de código conferidos)`);
