/* =========================================================
   COLETA RECIFE · leitor de artigos do blog
   Os artigos completos ficam no HTML (blog.html), em .artigos-completos.
   Tocar num cartão abre o artigo numa janela:
   - no computador, o texto rola dentro da janela;
   - no celular, o texto é dividido em páginas que passam para o lado,
     com botões Anterior e Próxima e o contador "1 de 3" (como num leitor
     de livros), para a tela não precisar rolar.
   ========================================================= */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var leitor = $("leitor");
  if (!leitor || typeof leitor.showModal !== "function") return;

  var paginas = $("leitor-paginas");
  var titulo = $("leitor-titulo");
  var categoria = $("leitor-categoria");
  var contador = $("leitor-contador");
  var anterior = $("leitor-anterior");
  var proxima = $("leitor-proxima");
  var site = window.ColetaSite;
  var artigoAtual = null;
  var origem = null;
  var total = 1;

  function noApp() { return site ? site.noApp() : window.matchMedia("(max-width: 760px) and (min-height: 480px)").matches; }

  function blocosDoArtigo(artigo) {
    var corpo = artigo.querySelector(".artigo-corpo");
    return Array.prototype.slice.call(corpo.children).map(function (el) { return el.cloneNode(true); });
  }

  function novaPagina() {
    var p = document.createElement("div");
    p.className = "leitor-pagina";
    paginas.appendChild(p);
    return p;
  }

  /* Divide o texto em páginas do tamanho da tela. Um título nunca fica
     sozinho no fim de uma página: ele desce junto com o parágrafo seguinte. */
  function paginar() {
    if (!artigoAtual) return;
    var blocos = blocosDoArtigo(artigoAtual);
    paginas.replaceChildren();
    var pagina = novaPagina();
    if (!noApp()) {
      blocos.forEach(function (b) { pagina.appendChild(b); });
      total = 1;
      atualizarContador(0);
      return;
    }
    blocos.forEach(function (bloco) {
      pagina.appendChild(bloco);
      if (pagina.scrollHeight > pagina.clientHeight + 1 && pagina.children.length > 1) {
        pagina.removeChild(bloco);
        var ultimo = pagina.lastElementChild;
        var levar = ultimo && /^H[2-4]$/.test(ultimo.tagName) && pagina.children.length > 1 ? ultimo : null;
        pagina = novaPagina();
        if (levar) pagina.appendChild(levar);
        pagina.appendChild(bloco);
      }
    });
    total = paginas.children.length;
    Array.prototype.forEach.call(paginas.children, function (p, i) {
      p.setAttribute("role", "group");
      p.setAttribute("aria-label", "Página " + (i + 1) + " de " + total);
    });
    paginas.scrollLeft = 0;
    atualizarContador(0);
  }

  function paginaAtual() {
    var largura = paginas.clientWidth || 1;
    return Math.min(total - 1, Math.max(0, Math.round(paginas.scrollLeft / largura)));
  }

  function atualizarContador(n) {
    contador.textContent = total > 1 ? "Página " + (n + 1) + " de " + total : "";
    anterior.disabled = n <= 0;
    proxima.disabled = n >= total - 1;
    proxima.querySelector("span").textContent = n >= total - 1 ? "Fim" : "Próxima";
  }

  function irPagina(n) {
    n = Math.min(total - 1, Math.max(0, n));
    var reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paginas.scrollTo({ left: n * paginas.clientWidth, behavior: reduzir ? "auto" : "smooth" });
    atualizarContador(n);
  }

  var espera = null;
  paginas.addEventListener("scroll", function () {
    clearTimeout(espera);
    espera = setTimeout(function () { atualizarContador(paginaAtual()); }, 80);
  });
  anterior.addEventListener("click", function () { irPagina(paginaAtual() - 1); });
  proxima.addEventListener("click", function () { irPagina(paginaAtual() + 1); });
  paginas.addEventListener("keydown", function (e) {
    if (!noApp()) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); irPagina(paginaAtual() + 1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); irPagina(paginaAtual() - 1); }
  });

  function abrir(id, quem) {
    var artigo = document.getElementById(id);
    if (!artigo || !artigo.classList.contains("artigo")) return false;
    artigoAtual = artigo;
    titulo.textContent = artigo.querySelector("h2").textContent;
    categoria.textContent = artigo.querySelector(".categoria").textContent;
    if (quem) origem = quem;
    if (!leitor.open) leitor.showModal();
    paginar();
    paginas.focus({ preventScroll: true });
    try { history.replaceState(null, "", "#" + id); } catch (e) { /* segue */ }
    return true;
  }

  leitor.addEventListener("close", function () {
    artigoAtual = null;
    paginas.replaceChildren();
    try { history.replaceState(null, "", location.pathname); } catch (e) { /* segue */ }
    if (origem && origem.isConnected) origem.focus();
  });
  leitor.querySelector("[data-fechar]").addEventListener("click", function () { leitor.close(); });
  leitor.addEventListener("click", function (e) { if (e.target === leitor) leitor.close(); });

  // Links de um artigo para outro abrem dentro do próprio leitor
  paginas.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    abrir(a.getAttribute("href").slice(1));
  });

  document.querySelectorAll("[data-artigo]").forEach(function (cartao) {
    cartao.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      abrir(cartao.dataset.artigo, cartao);
    });
  });

  var refazer = null;
  window.addEventListener("resize", function () {
    if (!leitor.open) return;
    clearTimeout(refazer);
    refazer = setTimeout(function () {
      var antes = paginaAtual() / Math.max(1, total);
      paginar();
      irPagina(Math.round(antes * total));
    }, 150);
  });

  // Endereço com #artigo (ex.: vindo da busca) abre o leitor direto
  function abrirPeloEndereco(id) {
    if (!id) return;
    var cartao = document.querySelector('[data-artigo="' + CSS.escape(id) + '"]');
    abrir(id, cartao);
  }
  window.addEventListener("load", function () { abrirPeloEndereco(location.hash.slice(1)); });
  window.addEventListener("hashchange", function () { abrirPeloEndereco(location.hash.slice(1)); });
  window.addEventListener("coleta:ancora", function (e) { abrirPeloEndereco(e.detail); });
})();
