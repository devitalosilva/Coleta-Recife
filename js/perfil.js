/* =========================================================
   COLETA RECIFE · página Perfil
   ---------------------------------------------------------
   Visitante: Entrar, Criar conta, Esqueci minha senha e Senha nova
   (aberta pelo link do e-mail).
   Com login (confirmado no servidor), nesta ordem: Seus dados, Relatar,
   Meus relatos e Conta (Mudar senha e Excluir conta ficam fechados até a
   pessoa tocar no botão; Sair da conta é sempre o último item).

   Onde editar:
   - TIPOS_PONTO e SITUACOES: nomes mostrados na tela (os valores precisam
     ser os mesmos do banco, em supabase/migrations).
   - avaliarSenha(), SENHAS_COMUNS e PALAVRAS_COMUNS: medidor de força.
   - Todo texto vindo do banco entra na tela por textContent (sem HTML),
     contra injeção de código (XSS).
   ========================================================= */
(function () {
  "use strict";

  var C = window.Conta;
  var $ = function (id) { return document.getElementById(id); };

  var TIPOS_PONTO = {
    lixo_acumulado: "Lixo acumulado na rua",
    entulho: "Entulho ou móveis descartados",
    descarte_em_canal: "Lixo em canal, rio ou mangue",
    lixeira_danificada: "Lixeira ou contêiner cheio ou quebrado",
    coleta_nao_passou: "A coleta não passou",
    outro: "Outro problema",
  };

  var SITUACOES = {
    recebido: "Recebido",
    em_analise: "Em análise",
    encaminhado: "Encaminhado",
    resolvido: "Resolvido",
  };

  var estado = { usuario: null, perfil: null, recuperacao: null, carregandoRelatos: false, relatos: [], paginaRelatos: 0 };

  /* ---------- Utilidades de tela ---------- */

  function mensagem(id, texto, tipo) {
    var el = $(id);
    if (!el) return;
    el.textContent = texto || "";
    el.dataset.tipo = texto ? (tipo || "info") : "";
  }

  function ocupado(form, sim) {
    form.setAttribute("aria-busy", String(sim));
    form.querySelectorAll("button, input, select, textarea").forEach(function (campo) {
      if (sim) {
        campo.dataset.estavaDesativado = String(campo.disabled);
        campo.disabled = true;
      } else {
        campo.disabled = campo.dataset.estavaDesativado === "true";
        delete campo.dataset.estavaDesativado;
      }
    });
  }

  function textoErro(e, padrao) {
    var amigavel = C.erro(e);
    return amigavel.message || padrao;
  }

  function primeiroNome(nome) {
    return String(nome || "").split(" ")[0] || "";
  }

  function dataBr(iso) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + "/" + m[2] + "/" + m[1] : "";
  }

  function hojeRecife() {
    // Data de hoje no fuso do Recife (aaaa-mm-dd), igual à regra do banco
    var partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    return partes;
  }

  function somarDias(iso, dias) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
  }

  /* =========================================================
     FORÇA DA SENHA (mesmas regras do Ritmo)
     Nota de 0 a 6: tamanho (+1 com 8, 12 e 16 caracteres) e variedade
     (+1 por tipo além do primeiro: minúsculas, maiúsculas, números e
     símbolos). Descontos: senha ou palavra comum (-2), nome ou e-mail na
     senha (-2), sequência como 1234 ou abcd (-1), repetição como aaa (-1).
     Fraca até 2 pontos (ou fora das regras), moderada com 3 ou 4, forte
     com 5 ou mais. Senha fraca não é aceita.
     ========================================================= */
  var SENHA = { minima: 8, maxima: 72 };
  var NIVEIS = { 0: "Digite uma senha", 1: "Senha fraca", 2: "Senha moderada", 3: "Senha forte" };
  var SENHAS_COMUNS = [
    "12345678", "123456789", "1234567890", "senha123", "senha1234", "password", "password1", "qwerty123",
    "abc12345", "abcd1234", "11111111", "00000000", "a1b2c3d4", "q1w2e3r4", "iloveyou", "admin123",
    "mudar123", "teste123", "brasil123", "recife123", "coleta123",
  ];
  var PALAVRAS_COMUNS = [
    "senha", "password", "qwerty", "admin", "teste", "coleta", "recife", "brasil", "amor", "deus", "jesus",
    "iloveyou", "sport", "nautico", "santacruz", "flamengo", "corinthians", "palmeiras", "vasco",
  ];

  function validarSenha(senha, email) {
    if (senha.length < SENHA.minima) return "A senha precisa ter pelo menos " + SENHA.minima + " caracteres.";
    if (senha.length > SENHA.maxima) return "A senha pode ter no máximo " + SENHA.maxima + " caracteres.";
    if (!/\p{L}/u.test(senha) || !/\d/.test(senha)) return "Use letras e números na senha.";
    var usuarioEmail = String(email || "").split("@")[0].toLowerCase();
    if (usuarioEmail.length >= 4 && senha.toLowerCase().indexOf(usuarioEmail) !== -1) return "A senha não pode conter o seu e-mail.";
    return "";
  }

  function temSequencia(texto) {
    var t = texto.toLowerCase();
    for (var i = 0; i + 3 < t.length; i += 1) {
      var d = t.charCodeAt(i + 1) - t.charCodeAt(i);
      if ((d === 1 || d === -1) && t.charCodeAt(i + 2) - t.charCodeAt(i + 1) === d && t.charCodeAt(i + 3) - t.charCodeAt(i + 2) === d) return true;
    }
    return false;
  }

  function avaliarSenha(senha, dados) {
    dados = dados || {};
    var criterios = {
      tamanho: senha.length >= SENHA.minima,
      letrasNumeros: /\p{L}/u.test(senha) && /\d/.test(senha),
      maiusculaMinuscula: /\p{Ll}/u.test(senha) && /\p{Lu}/u.test(senha),
      simbolo: /[^\p{L}\d]/u.test(senha),
    };
    if (!senha) return { nivel: 0, criterios: criterios, avisos: [], erro: "" };

    var nota = [8, 12, 16].filter(function (n) { return senha.length >= n; }).length;
    var tipos = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter(function (r) { return r.test(senha); }).length;
    nota += Math.max(0, tipos - 1);

    var avisos = [];
    var minuscula = senha.toLowerCase();
    var soLetras = minuscula.replace(/[^\p{L}]/gu, "");
    var comum = SENHAS_COMUNS.indexOf(minuscula) !== -1 ||
      PALAVRAS_COMUNS.some(function (p) { return soLetras === p || (p.length >= 5 && minuscula.indexOf(p) !== -1); });
    if (comum) { nota -= 2; avisos.push("Evite senhas e palavras muito comuns."); }
    var pedacos = String(dados.nome || "").toLowerCase().split(/\s+/)
      .concat([String(dados.email || "").toLowerCase().split("@")[0]])
      .filter(function (p) { return p.length >= 3; });
    if (pedacos.some(function (p) { return minuscula.indexOf(p) !== -1; })) { nota -= 2; avisos.push("Não use seu nome ou e-mail na senha."); }
    if (temSequencia(senha)) { nota -= 1; avisos.push("Evite sequências como 1234 ou abcd."); }
    if (/(.)\1\1/u.test(senha)) { nota -= 1; avisos.push("Evite repetir o mesmo caractere, como aaa."); }

    var erroRegra = validarSenha(senha, dados.email);
    var nivel = erroRegra || nota <= 2 ? 1 : nota <= 4 ? 2 : 3;
    return { nivel: nivel, criterios: criterios, avisos: avisos, erro: erroRegra };
  }

  function problemaSenhaNova(senha, dados) {
    var problema = validarSenha(senha, (dados || {}).email);
    if (problema) return problema;
    var forca = avaliarSenha(senha, dados);
    if (forca.nivel < 2) return "Essa senha é fraca. " + (forca.avisos[0] || "Use 12 ou mais caracteres e misture maiúsculas, minúsculas, números e símbolos.");
    return "";
  }

  /* Liga o medidor ao campo "senha" de um formulário.
     Não há campo "repita a senha": o botão de mostrar deixa conferir o que foi digitado. */
  function ligarMedidor(form, medidor, dados) {
    function atualizar() {
      var senha = form.elements.senha.value;
      var r = avaliarSenha(senha, dados());
      medidor.dataset.nivel = String(r.nivel);
      medidor.querySelector(".forca-rotulo").textContent = NIVEIS[r.nivel];
      medidor.querySelectorAll("[data-criterio]").forEach(function (item) {
        var ok = Boolean(r.criterios[item.dataset.criterio]);
        item.dataset.ok = String(ok);
        item.querySelector("use").setAttribute("href", ok ? "#ic-check" : "#ic-traco");
      });
      var aviso = medidor.querySelector(".forca-aviso");
      aviso.textContent = senha ? (r.erro || r.avisos[0] || (r.nivel < 3 ? "Para deixar mais forte, use 12 ou mais caracteres e um símbolo." : "")) : "";
      aviso.hidden = !aviso.textContent;
    }
    form.elements.senha.addEventListener("input", atualizar);
    form.addEventListener("reset", function () { setTimeout(atualizar, 0); });
    atualizar();
    return atualizar;
  }

  /* ---------- Ver ou esconder a senha ---------- */
  function mostrarSenha(botao, mostrar) {
    var campo = $(botao.getAttribute("aria-controls"));
    if (!campo) return;
    campo.type = mostrar ? "text" : "password";
    botao.setAttribute("aria-pressed", String(mostrar));
    botao.setAttribute("aria-label", mostrar ? "Esconder senha" : "Mostrar senha");
    botao.querySelector("use").setAttribute("href", mostrar ? "#ic-olho-fechado" : "#ic-olho");
  }

  function esconderSenhas() {
    document.querySelectorAll(".ver-senha").forEach(function (b) { mostrarSenha(b, false); });
  }

  function iniciarVerSenha() {
    document.querySelectorAll(".ver-senha").forEach(function (botao) {
      botao.addEventListener("click", function () {
        mostrarSenha(botao, botao.getAttribute("aria-pressed") !== "true");
      });
      var form = botao.closest("form");
      if (form) form.addEventListener("reset", function () { mostrarSenha(botao, false); });
    });
  }

  /* =========================================================
     ÁREA DO VISITANTE: abas e formulários
     ========================================================= */
  var MODOS = ["entrar", "criar", "recuperar", "redefinir"];

  function trocarModo(modo, focar) {
    MODOS.forEach(function (m) { $("form-" + m).hidden = m !== modo; });
    // Entrar e Criar conta ficam dentro dos painéis das abas
    ["entrar", "criar"].forEach(function (m) { $("painel-" + m).hidden = m !== modo; });
    var comAbas = modo === "entrar" || modo === "criar";
    $("abas-conta").hidden = !comAbas;
    document.querySelectorAll("#abas-conta [role=tab]").forEach(function (aba) {
      var ativa = aba.dataset.modo === modo;
      aba.setAttribute("aria-selected", String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
    });
    esconderSenhas();
    mensagem("conta-msg", "");
    if (focar) {
      var primeiro = $("form-" + modo).querySelector("input:not([type=hidden]):not([hidden])");
      if (primeiro) primeiro.focus();
    }
  }

  function iniciarAbas() {
    var abas = Array.prototype.slice.call(document.querySelectorAll("#abas-conta [role=tab]"));
    abas.forEach(function (aba, i) {
      aba.addEventListener("click", function () { trocarModo(aba.dataset.modo, false); });
      aba.addEventListener("keydown", function (e) {
        var alvo = null;
        if (e.key === "ArrowRight") alvo = abas[(i + 1) % abas.length];
        if (e.key === "ArrowLeft") alvo = abas[(i - 1 + abas.length) % abas.length];
        if (e.key === "Home") alvo = abas[0];
        if (e.key === "End") alvo = abas[abas.length - 1];
        if (alvo) {
          e.preventDefault();
          trocarModo(alvo.dataset.modo, false);
          alvo.focus();
        }
      });
    });
  }

  function iniciarEntrar() {
    var form = $("form-entrar");
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim().toLowerCase();
      var senha = form.elements.senha.value;
      if (!email || !senha) return mensagem("conta-msg", "Preencha e-mail e senha.", "erro");
      if (!C.emailValido(email)) return mensagem("conta-msg", "Esse e-mail parece incompleto. Confira e tente de novo.", "erro");
      var espera = C.segundosDeEspera();
      if (espera) return mensagem("conta-msg", "Muitas tentativas seguidas. Aguarde " + espera + " s para tentar de novo.", "erro");
      ocupado(form, true);
      mensagem("conta-msg", "Entrando…", "info");
      try {
        var user = await C.entrar(email, senha);
        C.zerarTentativas();
        form.reset();
        await abrirAreaUsuario(user);
      } catch (err) {
        var amigavel = C.erro(err);
        if (!amigavel.rede) C.registrarFalhaSenha();
        var esperaAgora = C.segundosDeEspera();
        mensagem("conta-msg", amigavel.message + (esperaAgora ? " Por segurança, aguarde " + esperaAgora + " s antes de tentar de novo." : ""), "erro");
      }
      ocupado(form, false);
    });

    $("btn-esqueci").addEventListener("click", function () {
      var email = form.elements.email.value.trim();
      trocarModo("recuperar", true);
      $("form-recuperar").elements.email.value = email;
    });
  }

  /* "Repita a senha": avisa enquanto a pessoa digita se as duas batem */
  function ligarConfirmacao(form, aviso) {
    function atualizar() {
      var senha = form.elements.senha.value;
      var confirmar = form.elements.confirmar.value;
      var iguais = confirmar === senha;
      aviso.hidden = !confirmar;
      aviso.dataset.ok = String(iguais);
      aviso.textContent = iguais ? "As senhas são iguais." : "As senhas ainda estão diferentes.";
      form.elements.confirmar.setAttribute("aria-invalid", String(Boolean(confirmar) && !iguais));
    }
    ["senha", "confirmar"].forEach(function (nome) { form.elements[nome].addEventListener("input", atualizar); });
    form.addEventListener("reset", function () { setTimeout(atualizar, 0); });
    atualizar();
  }

  function iniciarCriar() {
    var form = $("form-criar");
    var dados = function () { return { email: form.elements.email.value, nome: form.elements.nome.value }; };
    var atualizar = ligarMedidor(form, $("forca-criar"), dados);
    ["email", "nome"].forEach(function (nome) { form.elements[nome].addEventListener("input", atualizar); });
    ligarConfirmacao(form, $("confirmar-criar-msg"));

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var nome = C.limparTexto(form.elements.nome.value);
      var email = form.elements.email.value.trim().toLowerCase();
      var senha = form.elements.senha.value;
      if (nome.length < 2) return mensagem("conta-msg", "Escreva seu nome, com pelo menos 2 letras.", "erro");
      if (/[<>]/.test(form.elements.nome.value)) return mensagem("conta-msg", "O nome não pode ter os sinais < e >.", "erro");
      if (!C.emailValido(email)) return mensagem("conta-msg", "Esse e-mail parece incompleto. Confira e tente de novo.", "erro");
      var problema = problemaSenhaNova(senha, { email: email, nome: nome });
      if (problema) return mensagem("conta-msg", problema, "erro");
      if (form.elements.confirmar.value !== senha) {
        form.elements.confirmar.focus();
        return mensagem("conta-msg", "As duas senhas ficaram diferentes. Digite de novo em Repita a senha.", "erro");
      }
      if (!form.elements.aceite.checked) return mensagem("conta-msg", "Para criar a conta, marque que leu e aceita a política de privacidade.", "erro");

      ocupado(form, true);
      mensagem("conta-msg", "Criando sua conta…", "info");
      try {
        var r = await C.cadastrar({ nome: nome, email: email }, senha);
        form.reset();
        if (r.precisaConfirmar) {
          trocarModo("entrar", false);
          $("form-entrar").elements.email.value = email;
          mensagem("conta-msg", "Pronto. Se " + email + " ainda não tinha conta, mandamos para ele um link de confirmação: abra neste mesmo navegador e depois entre com sua senha. Se já tinha, é só entrar ou usar Esqueci minha senha.", "ok");
        } else {
          await abrirAreaUsuario(r.usuario, "Conta criada. Que bom ter você no Coleta Recife!");
        }
      } catch (err) {
        mensagem("conta-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  var ESPERA_LINK_MS = 60000;
  var CHAVE_ULTIMO_LINK = "coleta_ultimo_link_senha";

  function iniciarRecuperar() {
    var form = $("form-recuperar");
    $("btn-voltar-entrar").addEventListener("click", function () {
      var email = form.elements.email.value.trim();
      trocarModo("entrar", true);
      $("form-entrar").elements.email.value = email;
    });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim().toLowerCase();
      if (!C.emailValido(email)) return mensagem("conta-msg", "Esse e-mail parece incompleto. Confira e tente de novo.", "erro");
      var ultimo = 0;
      try { ultimo = Number(window.localStorage.getItem(CHAVE_ULTIMO_LINK)) || 0; } catch (err) { /* segue */ }
      var falta = Math.ceil((ultimo + ESPERA_LINK_MS - Date.now()) / 1000);
      if (falta > 0) return mensagem("conta-msg", "Acabamos de mandar um link. Espere " + falta + " s para pedir outro.", "erro");
      ocupado(form, true);
      mensagem("conta-msg", "Enviando o link…", "info");
      try {
        await C.recuperarSenha(email);
        try { window.localStorage.setItem(CHAVE_ULTIMO_LINK, String(Date.now())); } catch (err) { /* segue */ }
        // A resposta é a mesma exista ou não a conta: ninguém descobre quais e-mails estão cadastrados
        mensagem("conta-msg", "Se existir uma conta com " + email + ", o link chega em instantes. Abra no mesmo navegador. Se não achar o e-mail, olhe o spam.", "ok");
      } catch (err) {
        mensagem("conta-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  function iniciarRedefinir() {
    var form = $("form-redefinir");
    ligarMedidor(form, $("forca-redefinir"), function () {
      return { email: (estado.recuperacao || {}).email || "", nome: "" };
    });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!estado.recuperacao) return mensagem("conta-msg", "Esse link não vale mais. Peça um novo em Esqueci minha senha.", "erro");
      var problema = problemaSenhaNova(form.elements.senha.value, { email: estado.recuperacao.email });
      if (problema) return mensagem("conta-msg", problema, "erro");
      ocupado(form, true);
      mensagem("conta-msg", "Salvando a senha nova…", "info");
      try {
        var email = estado.recuperacao.email;
        await C.redefinirSenha(form.elements.senha.value);
        estado.recuperacao = null;
        form.reset();
        C.zerarTentativas();
        trocarModo("entrar", false);
        $("form-entrar").elements.email.value = email;
        mensagem("conta-msg", "Senha nova salva. Por segurança, sua conta saiu de todos os aparelhos. Entre com a senha nova.", "ok");
        $("form-entrar").elements.senha.focus();
      } catch (err) {
        mensagem("conta-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  /* O subtítulo da faixa muda conforme a pessoa entrou ou não */
  var SUBTITULO = {
    visitante: "Entre para relatar pontos críticos e acompanhar seus relatos.",
    usuario: "Seus dados, seus relatos e as opções da sua conta.",
  };

  function trocarSubtitulo(qual) {
    var p = document.querySelector(".faixa-titulo > p");
    if (p) p.textContent = SUBTITULO[qual];
  }

  /* Tira o esqueleto de "Conferindo sua sessão". Com texto, mostra o texto no lugar. */
  function fimCarregando(texto) {
    var el = $("perfil-carregando");
    if (window.ColetaEsqueleto) window.ColetaEsqueleto.parar(el);
    if (texto) {
      el.textContent = texto;
      el.setAttribute("role", "status");
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  function mostrarVisitante(modo) {
    trocarSubtitulo("visitante");
    estado.usuario = null;
    estado.perfil = null;
    fimCarregando();
    $("area-usuario").hidden = true;
    $("area-visitante").hidden = false;
    trocarModo(modo || "entrar", false);
  }

  /* =========================================================
     ÁREA DA CONTA (com login)
     ========================================================= */
  async function carregarPerfil(user) {
    var r = await C.cliente().from("usuario")
      .select("nome_usuario, email_usuario, criado_em")
      .eq("id_usuario", user.id)
      .maybeSingle();
    if (r.error) throw C.erro(r.error);
    var linha = r.data || {};
    return {
      id: user.id,
      email: user.email || linha.email_usuario || "",
      nome: C.limparTexto(linha.nome_usuario || (user.user_metadata || {}).nome || ""),
      criadoEm: linha.criado_em || user.created_at || "",
    };
  }

  async function abrirAreaUsuario(user, recado) {
    estado.usuario = user;
    try {
      estado.perfil = await carregarPerfil(user);
    } catch (err) {
      estado.perfil = { id: user.id, email: user.email || "", nome: "", criadoEm: user.created_at || "" };
    }
    fimCarregando();
    $("area-visitante").hidden = true;
    $("area-usuario").hidden = false;
    trocarSubtitulo("usuario");
    mensagem("conta-msg", "");
    desenharSaudacao();
    preencherDados();
    mensagem("usuario-msg", recado || "", recado ? "ok" : "");
    var destino = { "#relatar": "relatar", "#relatos": "relatos", "#conta": "conta" }[window.location.hash] || "dados";
    irParaTela(destino);
    if (destino === "relatar") $("form-relato").elements.tipo.focus({ preventScroll: true });
    else if (destino === "dados") $("ola").focus({ preventScroll: true });
    await carregarRelatos();
  }

  /* Leva até uma parte da página (no celular, troca a tela; no computador, rola até ela) */
  function irParaTela(id) {
    if (window.ColetaSite) window.ColetaSite.irPara(id, false);
  }

  function desenharSaudacao() {
    var p = estado.perfil || {};
    var nome = primeiroNome(p.nome);
    $("ola").textContent = nome ? "Olá, " + nome + "!" : "Olá!";
    $("ola-email").textContent = p.email ? "Conectado como " + p.email : "";
  }

  function preencherDados() {
    var p = estado.perfil || {};
    var form = $("form-dados");
    form.elements.nome.value = p.nome || "";
    form.elements.email.value = p.email || "";
    $("dados-desde").textContent = p.criadoEm ? "Conta criada em " + dataBr(p.criadoEm) + "." : "";
  }

  /* Apaga da tela e dos formulários tudo o que é da conta (ao sair ou se a sessão terminar) */
  function limparAreaUsuario() {
    ["form-relato", "form-dados", "form-senha", "form-excluir", "form-entrar", "form-criar", "form-recuperar", "form-redefinir"].forEach(function (id) {
      $(id).reset();
    });
    $("lista-relatos").replaceChildren();
    $("relatos-vazio").hidden = true;
    ["usuario-msg", "relato-msg", "relatos-msg", "dados-msg", "senha-msg", "excluir-msg"].forEach(function (id) { mensagem(id, ""); });
    $("ola").textContent = "Olá!";
    $("ola-email").textContent = "";
    $("dados-desde").textContent = "";
    $("relatos-paginacao").hidden = true;
    estado.relatos = [];
    estado.paginaRelatos = 0;
    fecharRecolhiveis();
    esconderSenhas();
  }

  /* ---------- Relatar ponto crítico ---------- */
  function iniciarRelato() {
    var form = $("form-relato");
    var data = form.elements.visto_em;
    var hoje = hojeRecife();
    data.max = hoje;
    data.min = somarDias(hoje, -365);
    data.value = hoje;
    form.addEventListener("reset", function () { setTimeout(function () { data.value = hojeRecife(); }, 0); });

    var descricao = form.elements.descricao;
    var contador = $("descricao-contador");
    var contar = function () { contador.textContent = descricao.value.length + " de 600 caracteres"; };
    descricao.addEventListener("input", contar);
    form.addEventListener("reset", function () { setTimeout(contar, 0); });
    contar();

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!estado.usuario) return mensagem("relato-msg", "Entre na sua conta para enviar o relato.", "erro");
      var tipo = form.elements.tipo.value;
      var bairro = C.limparTexto(form.elements.bairro.value);
      var referencia = C.limparTexto(form.elements.referencia.value);
      var texto = C.limparTextoLongo(form.elements.descricao.value);
      var visto = form.elements.visto_em.value;
      var bruto = form.elements.bairro.value + form.elements.referencia.value + form.elements.descricao.value;

      if (!Object.prototype.hasOwnProperty.call(TIPOS_PONTO, tipo)) return mensagem("relato-msg", "Escolha o tipo do problema.", "erro");
      if (bairro.length < 2) return mensagem("relato-msg", "Informe o bairro.", "erro");
      if (referencia.length < 5) return mensagem("relato-msg", "Escreva a rua e um ponto de referência, com pelo menos 5 letras.", "erro");
      if (/[<>]/.test(bruto)) return mensagem("relato-msg", "Os campos não podem ter os sinais < e >.", "erro");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(visto) || visto > hojeRecife() || visto < somarDias(hojeRecife(), -365)) {
        return mensagem("relato-msg", "A data precisa ser de hoje ou de até um ano atrás.", "erro");
      }
      if (!form.elements.consentimento.checked) return mensagem("relato-msg", "Marque a caixa confirmando que o relato não traz dados pessoais de ninguém.", "erro");

      ocupado(form, true);
      mensagem("relato-msg", "Enviando o relato…", "info");
      try {
        var r = await C.cliente().from("pontos_criticos").insert({
          tipo: tipo,
          bairro: bairro.slice(0, 60),
          referencia: referencia.slice(0, 160),
          descricao: texto ? texto.slice(0, 600) : null,
          visto_em: visto,
        });
        if (r.error) throw r.error;
        form.reset();
        mensagem("relato-msg", "Relato enviado. Obrigado! Você acompanha a situação em Meus relatos.", "ok");
        estado.paginaRelatos = 0;
        await carregarRelatos();
      } catch (err) {
        mensagem("relato-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  /* ---------- Meus relatos ---------- */
  async function carregarRelatos() {
    if (!estado.usuario || estado.carregandoRelatos) return;
    estado.carregandoRelatos = true;
    var esqueleto = $("relatos-esqueleto");
    var comEsqueleto = Boolean(window.ColetaEsqueleto) && !estado.relatos.length;
    if (comEsqueleto) {
      $("relatos-vazio").hidden = true;
      esqueleto.hidden = false;
      window.ColetaEsqueleto.mostrar(esqueleto, "relatos", "Carregando seus relatos…");
    } else {
      mensagem("relatos-msg", "Carregando seus relatos…", "info");
    }
    try {
      var r = await C.cliente().from("pontos_criticos")
        .select("id_ponto, tipo, bairro, referencia, descricao, visto_em, situacao, criado_em")
        .order("criado_em", { ascending: false })
        .limit(50);
      if (r.error) throw r.error;
      estado.relatos = (Array.isArray(r.data) ? r.data : []).filter(function (item) { return item && typeof item.id_ponto === "string"; });
      desenharRelatos();
      mensagem("relatos-msg", "");
    } catch (err) {
      mensagem("relatos-msg", textoErro(err), "erro");
    }
    if (comEsqueleto) {
      window.ColetaEsqueleto.parar(esqueleto);
      esqueleto.hidden = true;
    }
    estado.carregandoRelatos = false;
  }

  function criar(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }

  /* Três relatos por vez, para a lista caber na tela do celular sem rolar */
  var POR_PAGINA = 3;

  function desenharRelatos() {
    var lista = estado.relatos || [];
    var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    estado.paginaRelatos = Math.min(Math.max(0, estado.paginaRelatos || 0), paginas - 1);
    var inicio = estado.paginaRelatos * POR_PAGINA;
    var trecho = lista.slice(inicio, inicio + POR_PAGINA);
    var ul = $("lista-relatos");
    ul.replaceChildren();
    $("relatos-vazio").hidden = lista.length > 0;
    $("relatos-paginacao").hidden = lista.length <= POR_PAGINA;
    $("relatos-anteriores").disabled = estado.paginaRelatos === 0;
    $("relatos-proximos").disabled = estado.paginaRelatos >= paginas - 1;
    $("relatos-contador").textContent = lista.length
      ? (inicio + 1) + "–" + (inicio + trecho.length) + " de " + lista.length
      : "";
    trecho.forEach(function (item) {
      var li = criar("li", "relato");
      var topo = criar("div", "relato-topo");
      topo.append(criar("strong", "", TIPOS_PONTO[item.tipo] || "Relato"));
      var selo = criar("span", "selo", SITUACOES[item.situacao] || "Recebido");
      selo.dataset.situacao = SITUACOES[item.situacao] ? item.situacao : "recebido";
      topo.append(selo);
      li.append(topo);
      li.append(criar("p", "", C.limparTexto(item.bairro) + ": " + C.limparTexto(item.referencia)));
      if (item.descricao) li.append(criar("p", "", C.limparTextoLongo(item.descricao)));
      li.append(criar("p", "meta", "Visto em " + dataBr(item.visto_em) + ", enviado em " + dataBr(item.criado_em) + "."));
      var apagar = criar("button", "link-acao", "Apagar relato");
      apagar.type = "button";
      apagar.addEventListener("click", function () { confirmarApagar(apagar, item.id_ponto); });
      li.append(apagar);
      ul.append(li);
    });
  }

  /* Apagar pede um segundo toque (sem janelas do navegador) */
  function confirmarApagar(botao, id) {
    if (botao.dataset.confirmar !== "1") {
      botao.dataset.confirmar = "1";
      botao.textContent = "Toque de novo para apagar";
      setTimeout(function () {
        if (botao.isConnected && botao.dataset.confirmar === "1") {
          botao.dataset.confirmar = "";
          botao.textContent = "Apagar relato";
        }
      }, 5000);
      return;
    }
    apagarRelato(botao, id);
  }

  async function apagarRelato(botao, id) {
    botao.disabled = true;
    botao.textContent = "Apagando…";
    try {
      var r = await C.cliente().from("pontos_criticos").delete().eq("id_ponto", id);
      if (r.error) throw r.error;
      mensagem("relatos-msg", "Relato apagado.", "ok");
      estado.relatos = (estado.relatos || []).filter(function (item) { return item.id_ponto !== id; });
      await carregarRelatos();
    } catch (err) {
      botao.disabled = false;
      botao.textContent = "Apagar relato";
      botao.dataset.confirmar = "";
      mensagem("relatos-msg", textoErro(err), "erro");
    }
  }

  function iniciarPaginacaoRelatos() {
    $("relatos-anteriores").addEventListener("click", function () {
      estado.paginaRelatos -= 1;
      desenharRelatos();
    });
    $("relatos-proximos").addEventListener("click", function () {
      estado.paginaRelatos += 1;
      desenharRelatos();
    });
  }

  /* ---------- Mudar senha e Excluir conta: abrem só ao tocar no botão ---------- */
  var RECOLHIVEIS = [["abrir-senha", "form-senha"], ["abrir-excluir", "form-excluir"]];

  function abrirRecolhivel(idBotao, abrir) {
    RECOLHIVEIS.forEach(function (par) {
      var botao = $(par[0]);
      var form = $(par[1]);
      var este = par[0] === idBotao && abrir;
      if (!este && !form.hidden) { form.reset(); mensagem(form.querySelector(".mensagem").id, ""); }
      botao.setAttribute("aria-expanded", String(este));
      form.hidden = !este;
    });
    if (abrir) {
      var form = $(RECOLHIVEIS.filter(function (p) { return p[0] === idBotao; })[0][1]);
      var primeiro = form.querySelector("input:not([hidden])");
      if (primeiro) primeiro.focus();
    }
  }

  function fecharRecolhiveis() {
    RECOLHIVEIS.forEach(function (par) {
      $(par[0]).setAttribute("aria-expanded", "false");
      $(par[1]).hidden = true;
    });
  }

  function iniciarRecolhiveis() {
    RECOLHIVEIS.forEach(function (par) {
      $(par[0]).addEventListener("click", function () {
        abrirRecolhivel(par[0], $(par[0]).getAttribute("aria-expanded") !== "true");
      });
    });
  }

  /* ---------- Seus dados ---------- */
  function iniciarDados() {
    var form = $("form-dados");
    form.addEventListener("reset", function () { setTimeout(function () { if (estado.perfil) preencherDados(); }, 0); });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!estado.usuario) return;
      var nome = C.limparTexto(form.elements.nome.value);
      if (nome.length < 2 || nome.length > 80) return mensagem("dados-msg", "O nome precisa ter entre 2 e 80 letras.", "erro");
      if (/[<>]/.test(form.elements.nome.value)) return mensagem("dados-msg", "O nome não pode ter os sinais < e >.", "erro");
      ocupado(form, true);
      mensagem("dados-msg", "Salvando…", "info");
      try {
        var r = await C.cliente().from("usuario")
          .update({ nome_usuario: nome })
          .eq("id_usuario", estado.usuario.id);
        if (r.error) throw r.error;
        estado.perfil.nome = nome;
        preencherDados();
        desenharSaudacao();
        mensagem("dados-msg", "Alterações salvas.", "ok");
      } catch (err) {
        mensagem("dados-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  /* ---------- Mudar senha ---------- */
  function iniciarMudarSenha() {
    var form = $("form-senha");
    ligarMedidor(form, $("forca-mudar"), function () {
      return { email: (estado.perfil || {}).email || "", nome: (estado.perfil || {}).nome || "" };
    });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!estado.perfil) return;
      var atual = form.elements.atual.value;
      if (!atual) return mensagem("senha-msg", "Digite a sua senha atual.", "erro");
      var problema = problemaSenhaNova(form.elements.senha.value, estado.perfil);
      if (problema) return mensagem("senha-msg", problema, "erro");
      if (atual === form.elements.senha.value) return mensagem("senha-msg", "A senha nova precisa ser diferente da atual.", "erro");
      ocupado(form, true);
      mensagem("senha-msg", "Salvando a senha nova…", "info");
      try {
        await C.mudarSenha(estado.perfil.email, atual, form.elements.senha.value);
        form.reset();
        mensagem("senha-msg", "Senha trocada. Por segurança, sua conta saiu dos outros aparelhos.", "ok");
      } catch (err) {
        mensagem("senha-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  /* ---------- Excluir conta ---------- */
  function iniciarExcluir() {
    var form = $("form-excluir");
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!estado.perfil) return;
      if (!form.elements.senha.value) return mensagem("excluir-msg", "Digite a sua senha para confirmar.", "erro");
      if (!form.elements.certeza.checked) return mensagem("excluir-msg", "Marque a caixa dizendo que entende que a exclusão é definitiva.", "erro");
      ocupado(form, true);
      mensagem("excluir-msg", "Excluindo a conta…", "info");
      try {
        await C.excluirConta(estado.perfil.email, form.elements.senha.value);
        limparAreaUsuario();
        mostrarVisitante("entrar");
        mensagem("conta-msg", "Sua conta foi excluída, junto com seus relatos e mensagens. Obrigado por ter participado.", "ok");
        $("conteudo").focus();
      } catch (err) {
        mensagem("excluir-msg", textoErro(err), "erro");
      }
      ocupado(form, false);
    });
  }

  /* ---------- Sair ---------- */
  function iniciarSair() {
    $("btn-sair").addEventListener("click", async function () {
      var botao = $("btn-sair");
      botao.disabled = true;
      await C.sair("local");
      limparAreaUsuario();
      mostrarVisitante("entrar");
      mensagem("conta-msg", "Você saiu da conta.", "ok");
      botao.disabled = false;
      document.querySelector("#abas-conta [aria-selected=true]").focus();
      irParaTela("entrar");
    });
  }

  /* =========================================================
     INÍCIO
     ========================================================= */
  async function iniciar() {
    iniciarVerSenha();
    iniciarAbas();
    iniciarEntrar();
    iniciarCriar();
    iniciarRecuperar();
    iniciarRedefinir();
    iniciarRelato();
    iniciarDados();
    iniciarMudarSenha();
    iniciarExcluir();
    iniciarSair();
    iniciarPaginacaoRelatos();
    iniciarRecolhiveis();

    var veioDeLink = /[?&]code=/.test(window.location.search);

    try {
      C.iniciar();
    } catch (err) {
      fimCarregando(textoErro(err));
      return;
    }

    // Sessão terminou em outra aba, expirou ou a senha mudou: os dados saem da tela na hora
    C.aoMudarSessao(function (evento) {
      if (evento === "SIGNED_OUT" && estado.usuario) {
        limparAreaUsuario();
        mostrarVisitante("entrar");
        mensagem("conta-msg", "Sua sessão terminou. Entre de novo para continuar.", "info");
      }
    });

    var user = null;
    try {
      user = await C.usuarioConfirmado();
    } catch (err) {
      fimCarregando();
      mostrarVisitante("entrar");
      mensagem("conta-msg", textoErro(err), "erro");
      return;
    }

    var erroLink = C.erroDoEndereco();
    var recuperacao = await C.estadoRecuperacao();

    if (recuperacao && recuperacao.tipo === "ativa") {
      estado.recuperacao = { email: recuperacao.email };
      mostrarVisitante("redefinir");
      $("redefinir-email").textContent = recuperacao.email;
      $("form-redefinir").elements.usuario.value = recuperacao.email;
      $("form-redefinir").elements.senha.focus();
      return;
    }
    if (recuperacao && recuperacao.tipo === "abandonada") user = null;

    if (user) {
      await abrirAreaUsuario(user, veioDeLink ? "E-mail confirmado. Sua conta está pronta." : "");
      return;
    }

    mostrarVisitante(/criar/.test(window.location.hash) ? "criar" : "entrar");
    if (erroLink) {
      mensagem("conta-msg", erroLink, "erro");
    } else if (veioDeLink) {
      mensagem("conta-msg", "Se você abriu um link de confirmação, seu e-mail já pode estar confirmado: entre com sua senha. Para criar uma senha nova, abra o link no mesmo navegador em que fez o pedido, ou peça outro.", "info");
    } else if (window.location.hash === "#relatar") {
      mensagem("conta-msg", "Entre ou crie sua conta para relatar um ponto crítico.", "info");
    }
  }

  iniciar();
})();
