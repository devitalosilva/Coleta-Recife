/* =========================================================
   COLETA RECIFE · service worker (app instalável)
   Guarda só os ARQUIVOS PÚBLICOS do site (páginas, estilos, scripts,
   fontes e imagens), para o app abrir rápido e funcionar sem internet.
   Nunca guarda dados de conta: tudo que vai para o Supabase (outro
   endereço), pedidos que não são GET e endereços com ?código ficam de fora.
   O build troca __VERSAO__ por um código novo a cada publicação, e o
   cache antigo é apagado.
   ========================================================= */
"use strict";

var VERSAO = "coleta-recife-__VERSAO__";

var ESSENCIAIS = [
  "./",
  "index.html",
  "quemsomos.html",
  "mapa.html",
  "oquefazemos.html",
  "blog.html",
  "suporte.html",
  "perfil.html",
  "privacidade.html",
  "termos.html",
  "css/style.css",
  "js/protecao.js",
  "js/site.js",
  "fontes/nunito-latin-variavel.woff2",
  "imagens/banner-coleta-recife.webp",
  "imagens/app/icone-192.png",
  "manifest.webmanifest",
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSAO)
      // no-cache: confere com o servidor, para não guardar uma cópia velha do navegador
      .then(function (cache) {
        return cache.addAll(ESSENCIAIS.map(function (u) { return new Request(u, { cache: "no-cache" }); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (nomes) {
        return Promise.all(nomes.filter(function (n) { return n.indexOf("coleta-recife-") === 0 && n !== VERSAO; })
          .map(function (n) { return caches.delete(n); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function podeGuardar(pedido, url) {
  return pedido.method === "GET" &&
    url.origin === self.location.origin &&
    !url.search &&
    !url.pathname.endsWith("/sw.js");
}

self.addEventListener("fetch", function (e) {
  var pedido = e.request;
  var url = new URL(pedido.url);
  if (!podeGuardar(pedido, url)) return;   // segue direto para a rede, sem cache

  if (pedido.mode === "navigate") {
    // Páginas: primeiro a rede (conteúdo sempre novo); sem internet, a cópia guardada
    e.respondWith(
      fetch(pedido)
        .then(function (resposta) {
          if (resposta.ok) {
            var copia = resposta.clone();
            caches.open(VERSAO).then(function (c) { c.put(pedido, copia); });
          }
          return resposta;
        })
        .catch(function () {
          return caches.match(pedido, { ignoreSearch: true })
            .then(function (r) { return r || caches.match("index.html"); });
        })
    );
    return;
  }

  // Estilos, scripts, fontes e imagens: a cópia guardada na hora, atualizada por trás
  e.respondWith(
    caches.open(VERSAO).then(function (cache) {
      return cache.match(pedido).then(function (guardada) {
        var daRede = fetch(new Request(pedido, { cache: "no-cache" })).then(function (resposta) {
          if (resposta.ok && resposta.type === "basic") cache.put(pedido, resposta.clone());
          return resposta;
        }).catch(function () { return guardada; });
        return guardada || daRede;
      });
    })
  );
});
