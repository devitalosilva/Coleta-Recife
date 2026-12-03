// =========================================================
// Coleta Recife · servidor local do site publicado (dist/)
//
//   npm run servir            -> http://127.0.0.1:8000
//   node scripts/servir.mjs dist 8080
//
// Serve os arquivos como um servidor de produção:
// - compacta HTML, CSS, JS, JSON, SVG e TXT com brotli ou gzip, conforme o
//   navegador aceita (cabeçalho Accept-Encoding), e guarda a versão compactada
//   na memória para não refazer a cada pedido;
// - páginas e o service worker sempre conferem se há versão nova (no-cache);
//   o resto pode ficar uma hora no cache do navegador;
// - não deixa sair da pasta servida (nada de ../).
// Sem dependências: só módulos do próprio Node.
// =========================================================
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
import path from "node:path";

const RAIZ = path.resolve(process.argv[2] || "dist");
const PORTA = Number(process.argv[3] || process.env.PORT || 8000);
const HOST = process.env.HOST || "127.0.0.1";

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};
const COMPACTAVEL = new Set([".html", ".css", ".js", ".json", ".webmanifest", ".svg", ".txt"]);
const cache = new Map();

function escolherCodificacao(aceita) {
  const a = String(aceita || "");
  if (/\bbr\b/.test(a)) return "br";
  if (/\bgzip\b/.test(a)) return "gzip";
  return null;
}

async function versao(arquivo, codificacao) {
  const info = await stat(arquivo);
  const chave = arquivo + "|" + (codificacao || "") + "|" + info.mtimeMs;
  if (cache.has(chave)) return cache.get(chave);
  let corpo = await readFile(arquivo);
  if (codificacao === "br") {
    corpo = brotliCompressSync(corpo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
  } else if (codificacao === "gzip") {
    corpo = gzipSync(corpo, { level: 9 });
  }
  cache.set(chave, corpo);
  return corpo;
}

const servidor = createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    let caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho.endsWith("/")) caminho += "index.html";
    const arquivo = path.resolve(RAIZ, "." + caminho);
    if (arquivo !== RAIZ && !arquivo.startsWith(RAIZ + path.sep)) {
      res.writeHead(403).end("Proibido");
      return;
    }
    const ext = path.extname(arquivo).toLowerCase();
    const codificacao = COMPACTAVEL.has(ext) ? escolherCodificacao(req.headers["accept-encoding"]) : null;
    const corpo = await versao(arquivo, codificacao);
    const cabecalhos = {
      "Content-Type": TIPOS[ext] || "application/octet-stream",
      "Content-Length": corpo.length,
      "Cache-Control": ext === ".html" || caminho.endsWith("/sw.js") ? "no-cache" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    };
    if (COMPACTAVEL.has(ext)) cabecalhos.Vary = "Accept-Encoding";
    if (codificacao) cabecalhos["Content-Encoding"] = codificacao;
    res.writeHead(200, cabecalhos);
    res.end(req.method === "HEAD" ? undefined : corpo);
  } catch (erro) {
    const naoAchou = erro && erro.code === "ENOENT";
    res.writeHead(naoAchou ? 404 : 500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(naoAchou ? "Página não encontrada" : "Erro no servidor");
  }
});

servidor.listen(PORTA, HOST, () => {
  process.stdout.write(`[servir] ${RAIZ} em http://${HOST}:${PORTA} (brotli e gzip ligados)\n`);
});
