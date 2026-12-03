/* =========================================================
   COLETA RECIFE · página Suporte
   Formulário "Fale com a equipe": só para quem entrou na conta.
   As mensagens vão para a tabela mensagens_suporte do Supabase
   (cada conta só insere, até 5 por dia; a equipe lê no painel).
   Quem só lê as dúvidas não baixa nada da conta: a biblioteca do Supabase,
   o React do esqueleto e o js/conta.js só carregam quando a pessoa abre
   "Escrever para a equipe" (ou chega por um link que já abre o formulário).
   ========================================================= */
(function () {
  "use strict";

  var eu = document.currentScript;
  var SRI_SUPABASE = eu ? eu.getAttribute("data-supabase-sri") : "";
  var C = null;
  var carregamento = null;
  var $ = function (id) { return document.getElementById(id); };
  var ASSUNTOS = ["duvida", "problema_no_site", "sugestao", "privacidade_dados"];
  var logado = false;

  function mensagem(texto, tipo) {
    var el = $("suporte-msg");
    el.textContent = texto || "";
    el.dataset.tipo = texto ? (tipo || "info") : "";
  }

  function mostrar(estado) {
    logado = estado === "logado";
    if (window.ColetaEsqueleto) window.ColetaEsqueleto.parar($("suporte-carregando"));
    $("suporte-carregando").hidden = true;
    $("suporte-form").hidden = !logado;
    $("suporte-entrar").hidden = logado;
  }

  function iniciarFormulario() {
    var form = $("suporte-form");
    var texto = form.elements.mensagem;
    var contador = $("mensagem-contador");
    var contar = function () { contador.textContent = texto.value.length + " de 1000 caracteres"; };
    texto.addEventListener("input", contar);
    contar();

    // Link da política de privacidade ("pedidos sobre seus dados") já escolhe o assunto
    if (window.location.hash === "#fale-conosco-privacidade") form.elements.assunto.value = "privacidade_dados";

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!logado) return mensagem("Entre na sua conta para enviar a mensagem.", "erro");
      var assunto = form.elements.assunto.value;
      var corpo = C.limparTextoLongo(texto.value);
      if (ASSUNTOS.indexOf(assunto) === -1) return mensagem("Escolha o assunto.", "erro");
      if (/[<>]/.test(texto.value)) return mensagem("A mensagem não pode ter os sinais < e >.", "erro");
      if (corpo.length < 10) return mensagem("Escreva um pouco mais: pelo menos 10 caracteres.", "erro");
      if (corpo.length > 1000) return mensagem("A mensagem pode ter no máximo 1000 caracteres.", "erro");

      var botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      mensagem("Enviando…", "info");
      try {
        var r = await C.cliente().from("mensagens_suporte").insert({ assunto: assunto, mensagem: corpo });
        if (r.error) throw r.error;
        form.reset();
        contar();
        mensagem("Mensagem enviada. A resposta chega no e-mail da sua conta.", "ok");
      } catch (err) {
        mensagem(C.erro(err).message, "erro");
      }
      botao.disabled = false;
    });
  }

  /* Carrega um script do próprio site, na ordem, com SRI quando houver */
  function carregarScript(src, integridade) {
    return new Promise(function (ok, falha) {
      var s = document.createElement("script");
      s.src = src;
      if (integridade) s.integrity = integridade;
      s.onload = function () { ok(); };
      s.onerror = function () { falha(new Error("não carregou " + src)); };
      document.head.appendChild(s);
    });
  }

  function carregarConta() {
    if (carregamento) return carregamento;
    carregamento = carregarScript("js/skeleton.js")
      .catch(function () { /* sem o esqueleto, fica o texto "Conferindo sua sessão…" */ })
      .then(function () { return carregarScript("js/config.js"); })
      .then(function () { return carregarScript("vendor/supabase-js-2.117.3.js", SRI_SUPABASE); })
      .then(function () { return carregarScript("js/conta.js"); })
      .then(function () { C = window.Conta; return C; });
    return carregamento;
  }

  /* "Escrever para a equipe": o formulário só abre quando a pessoa pede */
  function abrirFale(abrir) {
    var botao = $("abrir-fale");
    botao.setAttribute("aria-expanded", String(abrir));
    $("fale-conteudo").hidden = !abrir;
    $("fale-conosco").classList.toggle("fale-aberto", abrir);
    if (abrir) conferirSessao();
  }

  function iniciarFale() {
    var botao = $("abrir-fale");
    botao.addEventListener("click", function () {
      abrirFale(botao.getAttribute("aria-expanded") !== "true");
    });
    // Links que já chegam querendo escrever (ex.: "pedidos sobre seus dados" na política)
    if (/^#(fale-conosco-privacidade|escrever)$/.test(window.location.hash)) abrirFale(true);
  }

  var sessaoConferida = false;

  async function conferirSessao() {
    if (sessaoConferida) return;
    sessaoConferida = true;
    try {
      await carregarConta();
      C.iniciar();
      C.aoMudarSessao(function (evento) {
        if (evento === "SIGNED_OUT" && logado) {
          $("suporte-form").reset();
          mensagem("");
          mostrar("visitante");
        }
      });
      var user = await C.usuarioConfirmado();
      mostrar(user ? "logado" : "visitante");
    } catch (err) {
      // Sem internet na hora de abrir: deixa tentar de novo na próxima vez
      if (!C) { sessaoConferida = false; carregamento = null; }
      mostrar("visitante");
    }
  }

  function iniciar() {
    iniciarFormulario();
    iniciarFale();
  }

  iniciar();
})();
