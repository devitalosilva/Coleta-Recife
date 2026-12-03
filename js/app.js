/* =========================================================
   COLETA RECIFE · "Instalar o app" (Perfil > Conta)
   - A linha aparece sempre, menos quando o site já está aberto como app.
   - Android e Chrome/Edge no computador: se o navegador avisar que dá
     para instalar (beforeinstallprompt), o toque abre a instalação dele.
   - Sem esse aviso (iPhone, Samsung Internet, Firefox, primeira visita
     antes de o navegador liberar): o toque mostra os passos do menu do
     navegador, com a versão própria do iPhone e iPad.
   ========================================================= */
(function () {
  "use strict";

  var botao = document.getElementById("instalar-app");
  var bloco = document.getElementById("bloco-app") || botao;
  var janela = document.getElementById("janela-instalar");
  if (!botao) return;

  var jaInstalado = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (jaInstalado) return;

  var ua = window.navigator.userAgent;
  var ios = /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  var pedido = null;

  function esconder() {
    bloco.hidden = true;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    pedido = e;
  });

  window.addEventListener("appinstalled", function () {
    pedido = null;
    esconder();
  });

  if (janela) {
    janela.querySelectorAll("[data-passos]").forEach(function (lista) {
      lista.hidden = (lista.dataset.passos === "ios") !== ios;
    });
  }

  bloco.hidden = false;

  botao.addEventListener("click", function () {
    if (pedido) {
      pedido.prompt();
      pedido.userChoice.then(function (escolha) {
        if (escolha && escolha.outcome === "accepted") esconder();
        pedido = null;
      });
    } else if (janela && typeof janela.showModal === "function") {
      janela.showModal();
    }
  });

  if (janela) {
    janela.querySelector("[data-fechar]").addEventListener("click", function () { janela.close(); });
    janela.addEventListener("click", function (e) { if (e.target === janela) janela.close(); });
    janela.addEventListener("close", function () { botao.focus(); });
  }
})();
