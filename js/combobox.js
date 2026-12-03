/* =========================================================
   COLETA RECIFE · lista de escolha com busca (bairros do Recife)
   Campo de texto que abre uma lista PARA BAIXO, com altura limitada.
   A lista mostra 20 bairros por vez e vai mostrando mais conforme a
   pessoa rola. Digitar filtra (sem diferença de acento ou maiúscula).
   Dá para escrever um bairro que não está na lista.

   Teclado: seta para baixo abre e anda pela lista, seta para cima volta,
   Enter escolhe, Esc fecha. Segue o padrão "combobox" da WAI-ARIA.
   Uso: <div class="combo" data-combo="id-do-json"> com input[role=combobox],
   ul[role=listbox] e <script type="application/json" id="id-do-json">.
   ========================================================= */
(function () {
  "use strict";

  var LOTE = 20;          // quantos itens aparecem de cada vez
  var ALTURA_MAX = 240;   // cerca de 5 itens; o resto aparece rolando
  var ALTURA_MIN = 144;

  function normalizar(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  }

  function iniciar(caixa) {
    var fonte = document.getElementById(caixa.dataset.combo);
    var campo = caixa.querySelector("[role=combobox]");
    var lista = caixa.querySelector("[role=listbox]");
    var botao = caixa.querySelector(".combo-botao");
    var aviso = caixa.querySelector("[role=status]");
    if (!fonte || !campo || !lista) return;

    var itens;
    try { itens = JSON.parse(fonte.textContent); } catch (e) { return; }
    itens = itens.map(function (nome) { return { nome: nome, chave: normalizar(nome) }; });

    var filtrados = itens;
    var desenhados = 0;
    var ativo = -1;
    var aberta = false;

    function filtrar() {
      var q = normalizar(campo.value);
      if (!q) { filtrados = itens; return; }
      var comeca = [], contem = [];
      itens.forEach(function (i) {
        var pos = i.chave.indexOf(q);
        if (pos === 0) comeca.push(i);
        else if (pos > 0) contem.push(i);
      });
      filtrados = comeca.concat(contem);
    }

    function opcao(item, indice) {
      var li = document.createElement("li");
      li.id = lista.id + "-" + indice;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.dataset.indice = String(indice);
      // Destaca o trecho digitado
      var q = normalizar(campo.value);
      var pos = q ? item.chave.indexOf(q) : -1;
      if (pos >= 0) {
        li.append(document.createTextNode(item.nome.slice(0, pos)));
        var forte = document.createElement("strong");
        forte.textContent = item.nome.slice(pos, pos + q.length);
        li.append(forte, document.createTextNode(item.nome.slice(pos + q.length)));
      } else {
        li.textContent = item.nome;
      }
      return li;
    }

    function desenharMais() {
      var fim = Math.min(filtrados.length, desenhados + LOTE);
      var pedaco = document.createDocumentFragment();
      for (var i = desenhados; i < fim; i++) pedaco.appendChild(opcao(filtrados[i], i));
      lista.appendChild(pedaco);
      desenhados = fim;
    }

    function redesenhar() {
      filtrar();
      lista.replaceChildren();
      desenhados = 0;
      ativo = -1;
      campo.removeAttribute("aria-activedescendant");
      if (!filtrados.length) {
        var vazio = document.createElement("li");
        vazio.className = "combo-vazio";
        vazio.setAttribute("role", "option");
        vazio.setAttribute("aria-disabled", "true");
        vazio.setAttribute("aria-selected", "false");
        vazio.textContent = "Nenhum bairro com esse nome. Pode escrever mesmo assim.";
        lista.appendChild(vazio);
      } else {
        desenharMais();
      }
      lista.scrollTop = 0;
      if (aviso) {
        aviso.textContent = filtrados.length === 1 ? "1 bairro na lista." :
          filtrados.length ? filtrados.length + " bairros na lista. Use as setas para escolher." : "Nenhum bairro encontrado.";
      }
    }

    /* A lista fica presa logo abaixo do campo, por cima do resto da página,
       com a altura que cabe até o fim da tela (descontando o teclado). */
    function posicionar() {
      if (!aberta) return;
      var r = campo.getBoundingClientRect();
      var vv = window.visualViewport;
      var alturaTela = vv ? vv.height + vv.offsetTop : window.innerHeight;
      var fundo = alturaTela;
      var topoBarra = window.ColetaSite && window.ColetaSite.topoDaBarra ? window.ColetaSite.topoDaBarra() : null;
      if (topoBarra !== null) fundo = Math.min(fundo, topoBarra);
      if (r.bottom < 0 || r.top > fundo) { fechar(); return; }
      var espaco = fundo - r.bottom - 12;
      var largura = Math.max(r.width, Math.min(260, window.innerWidth - 16));
      var esquerda = Math.min(r.left, window.innerWidth - largura - 8);
      lista.style.top = Math.round(r.bottom + 4) + "px";
      lista.style.left = Math.round(Math.max(8, esquerda)) + "px";
      lista.style.width = Math.round(largura) + "px";
      lista.style.maxHeight = Math.round(Math.max(ALTURA_MIN, Math.min(ALTURA_MAX, espaco))) + "px";
    }

    function abrir() {
      if (aberta) return;
      aberta = true;
      redesenhar();
      lista.hidden = false;
      campo.setAttribute("aria-expanded", "true");
      if (botao) botao.setAttribute("aria-expanded", "true");
      caixa.classList.add("combo-aberta");
      posicionar();
    }

    function fechar() {
      if (!aberta) return;
      aberta = false;
      lista.hidden = true;
      ativo = -1;
      campo.setAttribute("aria-expanded", "false");
      campo.removeAttribute("aria-activedescendant");
      if (botao) botao.setAttribute("aria-expanded", "false");
      caixa.classList.remove("combo-aberta");
    }

    function marcar(indice) {
      if (!filtrados.length) return;
      indice = Math.max(0, Math.min(filtrados.length - 1, indice));
      while (indice >= desenhados) desenharMais();
      var antigo = lista.querySelector("[aria-selected=true]");
      if (antigo) antigo.setAttribute("aria-selected", "false");
      var li = document.getElementById(lista.id + "-" + indice);
      li.setAttribute("aria-selected", "true");
      campo.setAttribute("aria-activedescendant", li.id);
      li.scrollIntoView({ block: "nearest" });
      ativo = indice;
    }

    function escolher(indice) {
      var item = filtrados[indice];
      if (!item) return;
      campo.value = item.nome;
      fechar();
      campo.dispatchEvent(new Event("change", { bubbles: true }));
    }

    campo.addEventListener("input", function () {
      if (!aberta) abrir(); else redesenhar();
    });

    // Tocar ou clicar no campo abre a lista (Tab só foca, sem abrir de surpresa)
    campo.addEventListener("pointerdown", function () {
      if (!aberta) setTimeout(abrir, 0);
    });

    if (botao) {
      botao.addEventListener("pointerdown", function (e) { e.preventDefault(); });
      botao.addEventListener("click", function () {
        if (aberta) fechar(); else { abrir(); }
        campo.focus();
      });
    }

    campo.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!aberta) abrir();
        marcar(ativo + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (aberta) marcar(ativo <= 0 ? 0 : ativo - 1);
      } else if (e.key === "Enter") {
        if (aberta) {
          e.preventDefault();
          if (ativo >= 0) escolher(ativo); else fechar();
        }
      } else if (e.key === "Escape") {
        if (aberta) { e.preventDefault(); e.stopPropagation(); fechar(); }
      } else if (e.key === "Tab") {
        fechar();
      }
    });

    // Escolher com toque ou mouse sem tirar o foco do campo
    lista.addEventListener("pointerdown", function (e) { e.preventDefault(); });
    lista.addEventListener("click", function (e) {
      var li = e.target.closest("[role=option]");
      if (!li || li.getAttribute("aria-disabled") === "true") return;
      escolher(Number(li.dataset.indice));
      campo.focus();
    });

    // Rolando a lista, aparecem mais bairros
    lista.addEventListener("scroll", function () {
      if (desenhados < filtrados.length && lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 48) desenharMais();
    }, { passive: true });

    campo.addEventListener("blur", function () {
      setTimeout(function () { if (document.activeElement !== campo) fechar(); }, 120);
    });

    document.addEventListener("pointerdown", function (e) {
      if (aberta && !caixa.contains(e.target)) fechar();
    });

    // Página, tela do celular ou teclado se mexeram: a lista acompanha o campo
    window.addEventListener("resize", posicionar);
    window.addEventListener("scroll", function (e) {
      if (!aberta || e.target === lista) return;
      // Deslizar para outra tela do celular fecha a lista
      if (e.target.classList && e.target.classList.contains("telas")) { fechar(); return; }
      posicionar();
    }, { passive: true, capture: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", posicionar);
      window.visualViewport.addEventListener("scroll", posicionar);
    }

    var form = campo.form;
    if (form) form.addEventListener("reset", fechar);
  }

  document.querySelectorAll("[data-combo]").forEach(iniciar);
})();
