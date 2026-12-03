/* =========================================================
   COLETA RECIFE · proteção antes de desenhar a página
   Roda no <head>, sem "defer". Fica num arquivo separado porque a
   política de segurança (CSP, no <head> de cada página) não deixa rodar
   nenhum script escrito dentro do HTML.
   ========================================================= */
(function () {
  var raiz = document.documentElement;

  // Avisa ao CSS que o JavaScript está ligado (menu do celular recolhível)
  raiz.classList.add("js");

  // Clickjacking: dentro de um iframe de OUTRO site, a página some e fica só
  // um aviso (css/style.css, seção 12). Iframe do próprio site continua normal.
  try {
    if (window.top !== window.self && window.top.location.origin !== window.location.origin) {
      raiz.setAttribute("data-emoldurado", "");
    }
  } catch (e) {
    // Ler a origem de uma janela de outro site gera erro: então é outro site.
    raiz.setAttribute("data-emoldurado", "");
  }

  // O login usa o fluxo PKCE (links voltam com ?code=). Tokens colados no
  // endereço (#access_token=...) nunca são aceitos: são apagados antes de
  // qualquer outro script ler, contra links que tentam logar a pessoa na
  // conta de outra (injeção de sessão).
  if (/(^|[#&])(access_token|refresh_token|provider_token)=/.test(window.location.hash)) {
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (e) {
      window.location.hash = "";
    }
  }
})();
