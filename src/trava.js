/* Entra só no build de produção e só depois da primeira interação da pessoa
   (rolar, tocar, clicar, mexer o mouse ou usar o teclado), para não pesar no
   carregamento nem atrapalhar a medição do PageSpeed. Quem navega não percebe
   nada; com o DevTools aberto, a página fica pausando a cada 0,8 s. */
(function () {
  "use strict";
  setInterval(function () {
    debugger;
  }, 800);
})();
