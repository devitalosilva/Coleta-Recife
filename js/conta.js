/* =========================================================
   COLETA RECIFE · núcleo da conta (Supabase Auth)
   Usado pelas páginas Perfil (js/perfil.js) e Suporte (js/suporte.js).

   Segurança (mesmo modelo do site Ritmo):
   - Login, senha (com hash), tokens e renovação ficam no Supabase Auth.
     Nenhuma tabela do site guarda senha.
   - Fluxo PKCE: links de e-mail voltam com ?code=, que só vale no
     navegador que fez o pedido. Tokens no endereço são recusados.
   - Sessão confirmada no servidor (auth.getUser), não só no navegador.
   - Só a chave pública do Supabase é aceita (chavePublica).
   - Depois de 5 senhas erradas, o site pede uma espera que dobra a cada
     novo bloqueio e não zera ao recarregar. O limite de verdade é o do
     Supabase (Authentication > Rate Limits); este ajuda na tela.
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.COLETA_CONFIG || {};

  /* Erro com mensagem pronta para mostrar na tela */
  class ErroAmigavel extends Error {}

  /* ---------- Textos e validações ---------- */

  /* Tira < > e caracteres de controle e junta espaços */
  function limparTexto(texto) {
    return String(texto == null ? "" : texto)
      .replace(/[<>\u0000-\u001F\u007F]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Mesmo que limparTexto, mas mantém as quebras de linha (descrições e mensagens) */
  function limparTextoLongo(texto) {
    return String(texto == null ? "" : texto)
      .replace(/\r\n?/g, "\n")
      .replace(/[<>\u0000-\u0009\u000B-\u001F\u007F]/g, "")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function emailValido(email) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length <= 254;
  }

  function soDigitos(valor) {
    return String(valor || "").replace(/\D/g, "");
  }

  /* Recusa chaves administrativas: sb_secret_... ou JWT com role diferente de "anon" */
  function chavePublica(chave) {
    var k = String(chave || "");
    if (!k || /^sb_secret_/i.test(k)) return false;
    if (/^eyJ/.test(k)) {
      try {
        var dados = JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        return dados.role === "anon";
      } catch (e) {
        return false;
      }
    }
    return /^sb_publishable_/.test(k);
  }

  /* ---------- Armazenamento local (com proteção para navegadores que bloqueiam) ---------- */
  var armazenamento = {
    ler: function (chave, padrao) {
      try {
        var v = window.localStorage.getItem(chave);
        return v == null ? padrao : JSON.parse(v);
      } catch (e) {
        return padrao;
      }
    },
    gravar: function (chave, valor) {
      try { window.localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem armazenamento */ }
    },
    remover: function (chave) {
      try { window.localStorage.removeItem(chave); } catch (e) { /* sem armazenamento */ }
    },
  };

  /* ---------- Limite de tentativas de senha ---------- */
  var TENTATIVAS = { antesDeEsperar: 5, esperaSegundos: 30, chave: "coleta_tentativas_senha" };

  function lerTentativas() {
    var t = armazenamento.ler(TENTATIVAS.chave, {});
    return {
      falhas: Number.isFinite(t.falhas) ? t.falhas : 0,
      bloqueios: Number.isFinite(t.bloqueios) ? Math.min(t.bloqueios, 10) : 0,
      liberaEm: Number.isFinite(t.liberaEm) ? t.liberaEm : 0,
    };
  }

  function segundosDeEspera() {
    return Math.max(0, Math.ceil((lerTentativas().liberaEm - Date.now()) / 1000));
  }

  function registrarFalhaSenha() {
    var t = lerTentativas();
    t.falhas += 1;
    if (t.falhas >= TENTATIVAS.antesDeEsperar) {
      t.falhas = 0;
      t.bloqueios += 1;
      t.liberaEm = Date.now() + TENTATIVAS.esperaSegundos * 1000 * Math.pow(2, t.bloqueios - 1);
    }
    armazenamento.gravar(TENTATIVAS.chave, t);
  }

  function zerarTentativas() {
    armazenamento.remover(TENTATIVAS.chave);
  }

  /* ---------- Tradução das mensagens do Supabase ---------- */
  function erro(e) {
    if (e instanceof ErroAmigavel) return e;
    var m = (e && e.message) || "";
    var codigo = (e && e.code) || "";
    var status = (e && e.status) || 0;

    if (/error sending .*email|email address not authorized/i.test(m)) {
      return new ErroAmigavel("Não conseguimos enviar o e-mail agora. Tente de novo mais tarde.");
    }
    if (/failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(m) ||
        (e && e.name === "AuthRetryableFetchError" && !(status >= 500))) {
      var semRede = new ErroAmigavel("Parece que você está sem internet agora. Confira a conexão e tente de novo.");
      semRede.rede = true;
      return semRede;
    }
    if (status >= 500 && /database error saving new user/i.test(m)) {
      return new ErroAmigavel("Não deu para criar a conta. Confira se marcou o aceite da política de privacidade e tente de novo.");
    }
    if (codigo === "P0001" && m) return new ErroAmigavel(m); // mensagens das regras do banco, já em português
    if (codigo === "23514") return new ErroAmigavel("Algum campo ficou com um valor que não dá para aceitar. Revise e tente de novo.");
    if (codigo === "42501") return new ErroAmigavel("Sua sessão não permite isso agora. Entre de novo na sua conta.");
    if (/invalid login credentials/i.test(m)) return new ErroAmigavel("E-mail ou senha não conferem. Confira e tente de novo.");
    if (/email not confirmed/i.test(m)) return new ErroAmigavel("Falta confirmar o seu e-mail: abra o link que enviamos e depois entre.");
    if (/already registered|already exists|user_already_exists/i.test(m + codigo)) return new ErroAmigavel("Esse e-mail já tem uma conta. Use a aba Entrar.");
    if (/signups? not allowed|signup is disabled/i.test(m)) return new ErroAmigavel("O cadastro de novas contas está pausado no momento.");
    if (/rate limit|too many/i.test(m) || status === 429) return new ErroAmigavel("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
    var esperar = m.match(/only request this after (\d+) seconds?/i);
    if (esperar) return new ErroAmigavel("Por segurança, espere " + esperar[1] + " segundos para pedir outro link.");
    if (codigo === "same_password" || /should be different/i.test(m)) return new ErroAmigavel("A senha nova precisa ser diferente da atual.");
    if (codigo === "weak_password" && /pwned|leak/i.test(m)) return new ErroAmigavel("Essa senha já apareceu em vazamentos de dados. Escolha outra.");
    if (/password/i.test(m)) return new ErroAmigavel("Essa senha não foi aceita. Tente uma mais longa, com letras e números.");
    return new ErroAmigavel("Algo não funcionou agora. Tente de novo em instantes.");
  }

  /* ---------- Cliente do Supabase ---------- */
  var cliente = null;
  var ouvintes = [];
  var recuperacaoPorLink = null;
  var CHAVE_RECUPERACAO = "coleta_recuperacao_pendente";

  function iniciar() {
    if (cliente) return cliente;
    if (!window.supabase || !window.supabase.createClient) {
      throw new ErroAmigavel("Não deu para carregar o sistema de contas. Recarregue a página.");
    }
    if (!CFG.url || !chavePublica(CFG.chave)) {
      // Segurança: uma chave administrativa no navegador daria acesso a todos os dados
      console.error("Coleta Recife: a chave em js/config.js não é pública. Use a chave publishable/anon do Supabase.");
      throw new ErroAmigavel("O sistema de contas está indisponível no momento.");
    }
    cliente = window.supabase.createClient(CFG.url, CFG.chave, {
      auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
    });
    cliente.auth.onAuthStateChange(function (evento, sessao) {
      // Link do e-mail "Esqueci minha senha": a sessão serve só para criar a senha nova
      if (evento === "PASSWORD_RECOVERY" && sessao && sessao.user) {
        recuperacaoPorLink = { email: sessao.user.email || "" };
        armazenamento.gravar(CHAVE_RECUPERACAO, true);
      }
      ouvintes.forEach(function (fn) {
        setTimeout(function () { fn(evento, sessao); }, 0);
      });
    });
    return cliente;
  }

  function aoMudarSessao(fn) {
    ouvintes.push(fn);
  }

  /* Erro devolvido por um link de e-mail vencido ou já usado (?error_description=...) */
  function erroDoEndereco() {
    var busca = new URLSearchParams(window.location.search);
    var hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    var descricao = busca.get("error_description") || hash.get("error_description");
    var codigo = busca.get("error_code") || hash.get("error_code") || "";
    if (!descricao && !codigo) return "";
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch (e) { /* segue */ }
    if (/expired|otp_expired/i.test(codigo + descricao)) return "Esse link venceu ou já foi usado. Peça um novo.";
    return "Não deu para usar esse link. Peça um novo.";
  }

  /* Limpa ?code= do endereço depois que a biblioteca usou */
  function limparEndereco() {
    if (/[?&](code|type|token_hash)=/.test(window.location.search)) {
      try { window.history.replaceState(null, "", window.location.pathname + window.location.hash); } catch (e) { /* segue */ }
    }
  }

  /* Sessão válida = guardada no navegador E confirmada pelo Supabase Auth (getUser vai ao servidor).
     Token vencido, revogado ou de conta excluída: sai neste aparelho e volta como visitante. */
  async function usuarioConfirmado() {
    var c = iniciar();
    var resposta = await c.auth.getSession();
    limparEndereco();
    if (!resposta.data.session) return null;
    var confirmado = await c.auth.getUser();
    if (confirmado.error || !confirmado.data || !confirmado.data.user) {
      var falha = erro(confirmado.error || {});
      if (falha.rede) throw falha;
      try { await c.auth.signOut({ scope: "local" }); } catch (e) { /* já não há sessão */ }
      return null;
    }
    return confirmado.data.user;
  }

  /* Estado do link de recuperação de senha.
     - "ativa": o link foi aberto agora; mostrar "Crie uma senha nova".
     - "abandonada": abriu o link antes e saiu sem salvar; a sessão do link é encerrada. */
  async function estadoRecuperacao() {
    if (recuperacaoPorLink) return { tipo: "ativa", email: recuperacaoPorLink.email };
    if (armazenamento.ler(CHAVE_RECUPERACAO, false)) {
      armazenamento.remover(CHAVE_RECUPERACAO);
      try { await iniciar().auth.signOut({ scope: "local" }); } catch (e) { /* segue */ }
      return { tipo: "abandonada" };
    }
    return null;
  }

  function encerrarRecuperacao() {
    recuperacaoPorLink = null;
    armazenamento.remover(CHAVE_RECUPERACAO);
  }

  function urlDoPerfil() {
    var url = new URL(CFG.paginaPerfil || "perfil.html", window.location.href);
    url.search = "";
    url.hash = "";
    return url.href;
  }

  async function entrar(email, senha) {
    var r = await iniciar().auth.signInWithPassword({ email: email, password: senha });
    if (r.error) throw erro(r.error);
    return r.data.user;
  }

  async function cadastrar(dados, senha) {
    var r = await iniciar().auth.signUp({
      email: dados.email,
      password: senha,
      options: {
        data: { nome: dados.nome, aceite_privacidade: true },
        emailRedirectTo: urlDoPerfil(),
      },
    });
    if (r.error) throw erro(r.error);
    // Com a confirmação de e-mail ligada, um e-mail já cadastrado volta sem identidades.
    // A resposta na tela é a mesma dos dois casos, para ninguém usar o cadastro
    // para descobrir quais e-mails têm conta.
    return { usuario: r.data.session ? r.data.user : null, precisaConfirmar: !r.data.session };
  }

  async function sair(escopo) {
    try {
      await iniciar().auth.signOut({ scope: escopo || "local" });
    } catch (e) {
      // Sem internet: a sessão local é apagada mesmo assim
      try { await iniciar().auth.signOut({ scope: "local" }); } catch (e2) { /* segue */ }
    }
  }

  async function recuperarSenha(email) {
    var r = await iniciar().auth.resetPasswordForEmail(email, { redirectTo: urlDoPerfil() });
    if (r.error) throw erro(r.error);
  }

  /* Salva a senha nova do link de recuperação e encerra a sessão em todos os aparelhos */
  async function redefinirSenha(senha) {
    var c = iniciar();
    var r = await c.auth.updateUser({ password: senha });
    if (r.error) throw erro(r.error);
    encerrarRecuperacao();
    await sair("global");
  }

  /* Confere a senha atual (usada antes de trocar a senha e de excluir a conta).
     Conta no mesmo limite de tentativas do login. */
  async function confirmarSenha(email, senha) {
    var espera = segundosDeEspera();
    if (espera) throw new ErroAmigavel("Muitas tentativas de senha. Aguarde " + espera + " s para tentar de novo.");
    var r = await iniciar().auth.signInWithPassword({ email: email, password: senha });
    if (r.error) {
      var falha = erro(r.error);
      if (!falha.rede) registrarFalhaSenha();
      if (/não conferem/.test(falha.message)) throw new ErroAmigavel("A senha atual não confere.");
      throw falha;
    }
    zerarTentativas();
    return r.data.user;
  }

  async function mudarSenha(email, senhaAtual, senhaNova) {
    await confirmarSenha(email, senhaAtual);
    var c = iniciar();
    var r = await c.auth.updateUser({ password: senhaNova });
    if (r.error) throw erro(r.error);
    // Os outros aparelhos saem; este continua conectado
    try { await c.auth.signOut({ scope: "others" }); } catch (e) { /* segue */ }
  }

  /* Exclui a conta pela Edge Function (o servidor confere a senha recente) */
  async function excluirConta(email, senha) {
    await confirmarSenha(email, senha);
    var c = iniciar();
    var r = await c.functions.invoke(CFG.funcaoExcluirConta || "excluir-conta", { method: "POST", body: {} });
    if (r.error) {
      var texto = "";
      try {
        var corpo = r.error.context && typeof r.error.context.json === "function" ? await r.error.context.json() : null;
        texto = corpo && typeof corpo.erro === "string" ? limparTexto(corpo.erro) : "";
      } catch (e) { /* sem corpo */ }
      throw new ErroAmigavel(texto || "Não deu para excluir a conta agora. Tente de novo em instantes.");
    }
    await sair("local");
  }

  window.Conta = Object.freeze({
    ErroAmigavel: ErroAmigavel,
    erro: erro,
    limparTexto: limparTexto,
    limparTextoLongo: limparTextoLongo,
    emailValido: emailValido,
    soDigitos: soDigitos,
    chavePublica: chavePublica,
    segundosDeEspera: segundosDeEspera,
    registrarFalhaSenha: registrarFalhaSenha,
    zerarTentativas: zerarTentativas,
    iniciar: iniciar,
    cliente: function () { return iniciar(); },
    aoMudarSessao: aoMudarSessao,
    erroDoEndereco: erroDoEndereco,
    usuarioConfirmado: usuarioConfirmado,
    estadoRecuperacao: estadoRecuperacao,
    encerrarRecuperacao: encerrarRecuperacao,
    entrar: entrar,
    cadastrar: cadastrar,
    sair: sair,
    recuperarSenha: recuperarSenha,
    redefinirSenha: redefinirSenha,
    mudarSenha: mudarSenha,
    excluirConta: excluirConta,
  });
})();
