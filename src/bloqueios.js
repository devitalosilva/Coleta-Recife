/* Entra só no build de produção (dist/). Desanima quem quer copiar o site:
   bloqueia clique direito fora dos campos, Ctrl+U, Ctrl+S, F12, os atalhos
   do DevTools e arrastar imagens. Não mexe em Tab, Enter, Espaço, Esc nem
   setas, para a navegação por teclado continuar funcionando. */
(function () {
  "use strict";
  var CAMPOS = "input, textarea, select, [contenteditable]";

  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && e.target.closest(CAMPOS)) return;
    e.preventDefault();
  });

  document.addEventListener("keydown", function (e) {
    var c = e.code;
    var mod = e.ctrlKey || e.metaKey;
    if (c === "F12" ||
        (mod && (e.shiftKey || e.altKey) && (c === "KeyI" || c === "KeyJ" || c === "KeyC")) ||
        (mod && (c === "KeyU" || c === "KeyS"))) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  document.addEventListener("dragstart", function (e) {
    if (e.target.tagName === "IMG") e.preventDefault();
  });

  // Trava do DevTools (js/trava.js): só depois da primeira interação
  var EVENTOS = ["scroll", "pointerdown", "touchstart", "mousemove", "keydown", "wheel"];
  var carregada = false;
  function carregarTrava() {
    if (carregada) return;
    carregada = true;
    EVENTOS.forEach(function (ev) { window.removeEventListener(ev, carregarTrava, { passive: true, capture: true }); });
    var s = document.createElement("script");
    s.src = "js/trava.js";
    s.defer = true;
    document.body.appendChild(s);
  }
  EVENTOS.forEach(function (ev) { window.addEventListener(ev, carregarTrava, { passive: true, capture: true }); });
})();
