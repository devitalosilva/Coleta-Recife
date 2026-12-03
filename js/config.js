/* =========================================================
   COLETA RECIFE · configuração do Supabase
   ---------------------------------------------------------
   - url: endereço do projeto "Coleta Recife" no Supabase.
   - chave: só a chave PÚBLICA (sb_publishable_... ou a legada "anon").
     Ela pode ficar no código: as regras do banco (RLS) só deixam cada
     pessoa ver e alterar os próprios dados.
     NUNCA coloque aqui a chave secreta (sb_secret_... / service_role):
     o site se recusa a funcionar com ela (js/conta.js, chavePublica).
   Se trocar de projeto, troque url e chave aqui e o endereço do
   connect-src na CSP do <head> de perfil.html e suporte.html.
   ========================================================= */
window.COLETA_CONFIG = Object.freeze({
  url: "https://lnqimmppbngcpmnixihn.supabase.co",
  chave: "sb_publishable_cvTA8tQ35Z1WRWG2BNGRGw_xrXNMIRP",
  // Edge Function que exclui a conta (supabase/functions/excluir-conta)
  funcaoExcluirConta: "excluir-conta",
  // Página para onde voltam os links de e-mail (confirmação e senha nova)
  paginaPerfil: "perfil.html",
});
