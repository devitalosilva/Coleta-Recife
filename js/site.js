/* =========================================================
   COLETA RECIFE · comportamento comum a todas as páginas
   1. Menu do tablet (botão "Menu")
   2. Telas do celular (abas que passam para o lado)
   3. Links com #âncora (abre a tela certa e a pergunta certa)
   4. Busca no site
   5. Política de privacidade numa janela na mesma página
   6. App instalável (service worker, só no site publicado)
   7. Aviso de cookies essenciais
   Tudo o que vem do índice de busca é texto fixo deste arquivo e entra na
   tela por textContent.
   ========================================================= */
(function () {
  "use strict";

  var raiz = document.documentElement;
  var MODO_APP = "(max-width: 760px) and (min-height: 480px)";
  var app = window.matchMedia(MODO_APP);
  var reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");

  function noApp() { return app.matches; }
  function comportamento() { return reduzir.matches ? "auto" : "smooth"; }
  function ouvir(mq, fn) {
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  /* =========================================================
     1. MENU DO TABLET
     ========================================================= */
  (function iniciarMenu() {
    var botao = document.querySelector(".menu-botao");
    var menu = document.getElementById("menu-principal");
    if (!botao || !menu) return;

    function aberto() { return botao.getAttribute("aria-expanded") === "true"; }
    function definir(abrir) {
      botao.setAttribute("aria-expanded", String(abrir));
      botao.querySelector(".menu-botao-texto").textContent = abrir ? "Fechar" : "Menu";
      raiz.classList.toggle("menu-aberto", abrir);
    }

    botao.addEventListener("click", function () { definir(!aberto()); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && aberto()) { definir(false); botao.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (aberto() && !e.target.closest(".menu")) definir(false);
    });
    menu.addEventListener("focusout", function (e) {
      if (aberto() && e.relatedTarget && !e.relatedTarget.closest(".menu")) definir(false);
    });
    ouvir(window.matchMedia("(min-width: 1151px)"), function (e) { if (e.matches) definir(false); });
  })();

  /* =========================================================
     2. TELAS DO CELULAR
     Cada [data-telas] tem uma barra de abas (.telas-nav) e as telas
     (.tela) lado a lado. Deslizar o dedo troca de tela e a aba acompanha;
     tocar na aba leva até a tela. No computador, as telas são seções comuns.
     ========================================================= */
  var blocos = [];

  function iniciarTelas(bloco) {
    var caixa = bloco.querySelector(".telas");
    var nav = bloco.querySelector(".telas-nav");
    if (!caixa) return;
    var telas = Array.prototype.slice.call(caixa.children).filter(function (t) { return t.classList.contains("tela"); });
    var links = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];
    var atual = telas[0] ? telas[0].id : "";

    function marcar(id) {
      atual = id;
      links.forEach(function (a) {
        var sim = a.getAttribute("href") === "#" + id;
        a.setAttribute("aria-current", sim ? "true" : "false");
        if (sim && noApp() && nav.scrollWidth > nav.clientWidth) {
          nav.scrollTo({ left: Math.max(0, a.offsetLeft - 12), behavior: comportamento() });
        }
      });
    }

    function ir(id, suave) {
      var tela = document.getElementById(id);
      if (!tela || telas.indexOf(tela) === -1) return false;
      if (noApp()) {
        caixa.scrollTo({ left: tela.offsetLeft, behavior: suave ? comportamento() : "auto" });
      }
      marcar(id);
      return true;
    }

    links.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        if (!noApp()) return; // no computador, o link de âncora funciona normalmente
        e.preventDefault();
        var id = a.getAttribute("href").slice(1);
        ir(id, true);
        try { history.replaceState(null, "", "#" + id); } catch (err) { /* segue */ }
      });
      a.addEventListener("keydown", function (e) {
        var alvo = null;
        if (e.key === "ArrowRight") alvo = links[(i + 1) % links.length];
        if (e.key === "ArrowLeft") alvo = links[(i - 1 + links.length) % links.length];
        if (alvo) { e.preventDefault(); alvo.focus(); alvo.click(); }
      });
    });

    // A aba acompanha o dedo: a tela mais visível vira a atual
    if ("IntersectionObserver" in window) {
      var observador = new IntersectionObserver(function (entradas) {
        if (!noApp()) return;
        entradas.forEach(function (en) {
          if (en.isIntersecting && en.intersectionRatio >= 0.6) marcar(en.target.id);
        });
      }, { root: caixa, threshold: [0.6] });
      telas.forEach(function (t) { observador.observe(t); });
    }

    // Com o teclado, o foco que entra numa tela escondida traz a tela junto
    caixa.addEventListener("focusin", function (e) {
      if (!noApp()) return;
      var tela = e.target.closest(".tela");
      if (tela && tela.id !== atual) ir(tela.id, false);
    });

    // Ao girar a tela ou mudar a janela, a tela atual continua no lugar
    window.addEventListener("resize", function () { if (noApp()) ir(atual, false); });

    marcar(atual);
    blocos.push({ bloco: bloco, ir: ir, telas: telas, atual: function () { return atual; } });
  }

  document.querySelectorAll("[data-telas]").forEach(iniciarTelas);

  /* =========================================================
     3. LINKS COM #ÂNCORA
     Abre a tela que contém o alvo e, se for uma pergunta, abre a resposta.
     ========================================================= */
  function irPara(id, suave) {
    if (!id) return false;
    var alvo = document.getElementById(id);
    if (!alvo) return false;
    var tela = alvo.closest(".tela");
    var bloco = tela && tela.closest("[data-telas]");
    blocos.forEach(function (b) {
      if (b.bloco === bloco) b.ir(tela.id, suave);
    });
    if (alvo.tagName === "DETAILS") alvo.open = true;
    if (!noApp()) {
      alvo.scrollIntoView({ behavior: suave ? comportamento() : "auto", block: "start" });
    } else if (tela && alvo !== tela) {
      tela.scrollTo({ top: Math.max(0, alvo.offsetTop - tela.offsetTop - 8), behavior: "auto" });
    }
    return true;
  }

  function hashAtual() {
    try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; }
  }

  /* No celular, o mapa da coleta tem página própria (o círculo no meio da
     barra de baixo). Links para o mapa de Quem somos levam para ela. */
  function ehLinkDoMapa(href) {
    return /(^|\/)quemsomos\.html#mapa$/.test(href || "");
  }

  if (noApp() && /quemsomos\.html$/.test(location.pathname) && hashAtual() === "mapa") {
    location.replace("mapa.html");
  }

  document.addEventListener("click", function (e) {
    if (!noApp() || e.defaultPrevented) return;
    var a = e.target.closest("a[href]");
    if (!a || !ehLinkDoMapa(a.getAttribute("href"))) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    location.href = "mapa.html";
  }, true);

  /* Topo da barra de baixo, contando o círculo do mapa que fica acima dela */
  function topoDaBarra() {
    var barra = document.querySelector(".abas-app");
    if (!barra || barra.offsetParent === null) return null;
    var topo = barra.getBoundingClientRect().top;
    var circulo = barra.querySelector(".abas-centro-circulo");
    if (circulo) topo = Math.min(topo, circulo.getBoundingClientRect().top);
    return topo;
  }

  window.addEventListener("hashchange", function () { irPara(hashAtual(), true); });
  window.addEventListener("load", function () { if (hashAtual()) irPara(hashAtual(), false); });

  // Links internos da mesma página (ex.: "contatos da Prefeitura" dentro de uma resposta)
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.closest(".telas-nav") || a.closest("dialog") || a.hasAttribute("data-artigo")) return;
    var id = a.getAttribute("href").slice(1);
    var alvo = id && document.getElementById(id);
    if (!alvo || !alvo.closest(".tela") || !noApp()) return;
    e.preventDefault();
    irPara(id, true);
    try { history.replaceState(null, "", "#" + id); } catch (err) { /* segue */ }
  });

  /* =========================================================
     3b. CARREGAR SÓ QUANDO PRECISA
     Imagens com data-src só baixam quando chegam perto da área visível,
     inclusive nas telas do celular. O mapa da coleta só carrega no clique (js/mapa.js).
     ========================================================= */
  function carregarImagem(img) {
    var pic = img.parentNode;
    if (pic && pic.tagName === "PICTURE") {
      pic.querySelectorAll("source[data-srcset]").forEach(function (s) { s.srcset = s.dataset.srcset; });
    }
    if (img.dataset.src) img.src = img.dataset.src;
    img.removeAttribute("data-src");
    img.classList.remove("lazy");
  }

  (function iniciarSobDemanda() {
    var imagens = Array.prototype.slice.call(document.querySelectorAll("img.lazy[data-src]"));
    if (!imagens.length) return;
    if (!("IntersectionObserver" in window)) {
      imagens.forEach(carregarImagem);
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        carregarImagem(e.target);
        obs.unobserve(e.target);
      });
    }, { rootMargin: "300px" });
    imagens.forEach(function (el) { obs.observe(el); });
  })();

  /* =========================================================
     4. BUSCA NO SITE
     ========================================================= */
  var INDICE = [
    { g: "Página", t: "Início", d: "Nosso objetivo e como o Coleta Recife ajuda.", u: "index.html", k: "inicio home objetivo projeto" },
    { g: "Página", t: "Quem somos", d: "A equipe de estudantes por trás do projeto.", u: "quemsomos.html", k: "equipe estudantes sobre nos universidade" },
    { g: "Mapa", t: "Mapa da coleta seletiva", d: "Digite seu endereço e veja os dias e horários do caminhão.", u: "quemsomos.html#mapa", k: "mapa rua endereco dia horario caminhao coleta seletiva domiciliar consultar quando passa" },
    { g: "Página", t: "O que fazemos", d: "Coleta, guias de descarte e mapeamento de pontos críticos.", u: "oquefazemos.html", k: "atuacao trabalho frentes" },
    { g: "Página", t: "Como funciona um relato", d: "Do cadastro ao acompanhamento do seu relato.", u: "oquefazemos.html#como-funciona", k: "passo a passo relato como funciona" },
    { g: "Ação", t: "Relatar ponto crítico", d: "Avise onde o lixo ou o entulho está se acumulando.", u: "perfil.html#relatar", k: "relatar denunciar lixo acumulado entulho rua calcada canal ponto critico avisar" },
    { g: "Conta", t: "Entrar ou criar conta", d: "Acesse o Perfil para relatar e acompanhar seus relatos.", u: "perfil.html", k: "login entrar cadastro criar conta perfil acessar" },
    { g: "Conta", t: "Esqueci minha senha", d: "Receba um link para criar uma senha nova.", u: "perfil.html", k: "senha esqueci recuperar redefinir trocar" },
    { g: "Conta", t: "Excluir minha conta", d: "Apague sua conta, seus relatos e mensagens.", u: "perfil.html#conta", k: "excluir apagar deletar conta dados" },
    { g: "Artigo", t: "Como separar o lixo de casa", d: "Recicláveis secos, orgânicos e rejeitos.", u: "blog.html#separar-o-lixo", k: "separar separacao reciclavel organico rejeito lixo casa cozinha vidro plastico papel papelao metal lata garrafa embalagem" },
    { g: "Artigo", t: "As cores da coleta seletiva", d: "Que lixeira recebe o quê.", u: "blog.html#cores-da-coleta", k: "cores lixeira azul vermelho verde amarelo conama vidro plastico papel metal" },
    { g: "Artigo", t: "Onde descartar o que o caminhão não leva", d: "Ecoestações, PEVs, pilhas, óleo e remédios.", u: "blog.html#onde-descartar", k: "entulho movel sofa ecoestacao pev pilha bateria lampada eletronico oleo cozinha remedio medicamento descartar" },
    { g: "Artigo", t: "Por que o lixo na rua vira problema de todos", d: "Alagamentos, dengue e leptospirose.", u: "blog.html#pontos-criticos", k: "ponto critico alagamento dengue rato leptospirose bueiro canal" },
    { g: "Artigo", t: "Coleta seletiva porta a porta no Recife", d: "Como saber se sua rua está na rota e se cadastrar.", u: "blog.html#coleta-seletiva-recife", k: "coleta seletiva porta a porta cadastro rota cooperativa catadores" },
    { g: "Suporte", t: "Dúvidas frequentes", d: "Respostas rápidas sobre coleta, relatos e conta.", u: "suporte.html#duvidas", k: "duvidas perguntas ajuda faq suporte" },
    { g: "Dúvida", t: "O caminhão não passou. O que eu faço?", d: "Relate e avise a Prefeitura.", u: "suporte.html#faq-caminhao", k: "caminhao nao passou coleta falhou atrasou" },
    { g: "Dúvida", t: "O Coleta Recife é da Prefeitura?", d: "Não. É um projeto acadêmico independente.", u: "suporte.html#faq-prefeitura", k: "prefeitura emlurb oficial governo" },
    { g: "Contato", t: "Central 156 da Prefeitura", d: "Limpeza urbana e remoção de entulho.", u: "suporte.html#canais", k: "156 telefone ligar central emlurb limpeza remocao entulho" },
    { g: "Contato", t: "WhatsApp do Recife Limpa", d: "Dúvidas sobre coleta e descarte.", u: "suporte.html#canais", k: "whatsapp zap mensagem recife limpa contato" },
    { g: "Contato", t: "Denúncia de infração ambiental", d: "0800 da fiscalização ambiental.", u: "suporte.html#canais", k: "denuncia infracao ambiental descarte irregular 0800 fiscalizacao" },
    { g: "Suporte", t: "Fale com a equipe", d: "Mande dúvidas, sugestões ou pedidos sobre seus dados.", u: "suporte.html#fale-conosco", k: "contato equipe mensagem sugestao problema site fale conosco" },
    { g: "Privacidade", t: "Política de privacidade", d: "Como cuidamos dos seus dados.", acao: "politica", u: "privacidade.html", k: "privacidade dados lgpd seguranca politica seguro cookies cookie armazenamento navegador anpd" },
    { g: "Privacidade", t: "Termos de uso", d: "As regras para usar o site.", u: "termos.html", k: "termos uso regras condicoes contrato conta proibido idade leis" },
    { g: "Conta", t: "Instalar o app", d: "Coloque o Coleta Recife na tela de início do celular.", u: "perfil.html", k: "instalar app aplicativo celular tela inicio baixar atalho" },
  ];
  var SUGESTOES = ["Mapa da coleta seletiva", "Relatar ponto crítico", "Onde descartar o que o caminhão não leva", "Esqueci minha senha"];

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").trim();
  }

  function procurar(consulta) {
    var termos = normalizar(consulta).split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!termos.length) return [];
    return INDICE.map(function (item) {
      var t = normalizar(item.t), k = normalizar(item.k), d = normalizar(item.d);
      var pontos = 0;
      var todos = termos.every(function (termo) {
        var achou = false;
        if (t.indexOf(termo) !== -1) { pontos += 3; achou = true; }
        if (k.indexOf(termo) !== -1) { pontos += 2; achou = true; }
        if (d.indexOf(termo) !== -1) { pontos += 1; achou = true; }
        return achou;
      });
      return { item: item, pontos: todos ? pontos : 0 };
    }).filter(function (r) { return r.pontos > 0; })
      .sort(function (a, b) { return b.pontos - a.pontos; })
      .slice(0, 8)
      .map(function (r) { return r.item; });
  }

  function criar(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }

  function iconeFechar() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ic");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(ns, "use");
    use.setAttribute("href", "#ic-fechar");
    svg.appendChild(use);
    return svg;
  }

  function novaJanela(classe, idTitulo, titulo) {
    var d = criar("dialog", "janela " + classe);
    d.setAttribute("aria-labelledby", idTitulo);
    var topo = criar("div", "janela-topo");
    var h = criar("h2", "", titulo);
    h.id = idTitulo;
    var fechar = criar("button", "janela-fechar");
    fechar.type = "button";
    fechar.setAttribute("aria-label", "Fechar");
    fechar.appendChild(iconeFechar());
    fechar.addEventListener("click", function () { d.close(); });
    topo.append(h, fechar);
    d.appendChild(topo);
    // Tocar fora da janela (no fundo escuro) também fecha
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    return d;
  }

  var busca = null;

  function montarBusca() {
    var d = novaJanela("janela-busca", "busca-titulo", "Buscar no site");
    var caixa = criar("div", "busca-campo");
    caixa.setAttribute("role", "search");
    var rotulo = criar("label", "visualmente-oculto", "O que você procura?");
    rotulo.setAttribute("for", "busca-campo");
    var campo = document.createElement("input");
    campo.type = "search";
    campo.id = "busca-campo";
    campo.placeholder = "Ex.: entulho, pilha, senha";
    campo.autocomplete = "off";
    campo.setAttribute("enterkeyhint", "search");
    campo.setAttribute("aria-describedby", "busca-status");
    var lupa = document.querySelector(".busca-botao .ic").cloneNode(true);
    caixa.append(rotulo, lupa, campo);
    var status = criar("p", "busca-status");
    status.id = "busca-status";
    status.setAttribute("aria-live", "polite");
    var lista = criar("ul", "busca-resultados");
    var sugestoes = criar("div", "busca-sugestoes");
    sugestoes.setAttribute("aria-label", "Buscas sugeridas");
    SUGESTOES.forEach(function (s) {
      var b = criar("button", "", s);
      b.type = "button";
      b.addEventListener("click", function () { campo.value = s; desenhar(); campo.focus(); });
      sugestoes.appendChild(b);
    });
    d.append(caixa, status, sugestoes, lista);

    function desenhar() {
      var q = campo.value.trim();
      lista.replaceChildren();
      sugestoes.hidden = Boolean(q);
      if (!q) { status.textContent = "Comece a digitar ou toque numa sugestão."; return; }
      var achados = procurar(q);
      status.textContent = achados.length
        ? (achados.length === 1 ? "1 resultado" : achados.length + " resultados")
        : "Nada encontrado para \"" + q + "\". Tente outra palavra, como coleta, entulho ou senha.";
      achados.forEach(function (item) {
        var li = document.createElement("li");
        var a = criar("a");
        a.href = item.u;
        a.append(criar("span", "grupo", item.g), criar("strong", "", item.t), criar("span", "resumo", item.d));
        a.addEventListener("click", function (e) {
          if (item.acao === "politica") { e.preventDefault(); d.close(); abrirPolitica(); return; }
          // Mesmo arquivo: só fecha a busca e leva até o ponto certo
          var url = new URL(item.u, location.href);
          if (url.pathname === location.pathname) {
            e.preventDefault();
            d.close();
            if (url.hash) {
              irPara(url.hash.slice(1), true);
              try { history.replaceState(null, "", url.hash); } catch (err) { /* segue */ }
              window.dispatchEvent(new CustomEvent("coleta:ancora", { detail: url.hash.slice(1) }));
            }
          }
        });
        li.appendChild(a);
        lista.appendChild(li);
      });
    }

    campo.addEventListener("input", desenhar);
    campo.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var primeiro = lista.querySelector("a");
        if (primeiro) { e.preventDefault(); primeiro.click(); }
      }
    });
    d.addEventListener("close", function () { var b = document.querySelector(".busca-botao"); if (b) b.focus(); });
    busca = { janela: d, campo: campo, desenhar: desenhar };
  }

  function abrirBusca() {
    if (!busca) montarBusca();
    busca.campo.value = "";
    busca.desenhar();
    busca.janela.showModal();
    busca.campo.focus();
  }

  document.querySelectorAll("[data-abrir-busca]").forEach(function (b) {
    b.addEventListener("click", abrirBusca);
  });

  // Atalho "/" abre a busca (fora de campos de texto)
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector("dialog[open]")) return;
    e.preventDefault();
    abrirBusca();
  });

  /* =========================================================
     5. POLÍTICA DE PRIVACIDADE E TERMOS DE USO NUMA JANELA
     Os textos ficam em privacidade.html e termos.html (um só lugar para
     editar). Links com data-politica para essas páginas abrem uma janela na
     própria página. Sem JavaScript, ou se o arquivo não carregar, o link
     abre a página normalmente.
     ========================================================= */
  var DOCUMENTOS = {
    "privacidade.html": { titulo: "Política de privacidade", janela: "janela-politica", rotulo: "politica-titulo", conteudo: "politica-conteudo", carregando: "Carregando a política de privacidade…" },
    "termos.html": { titulo: "Termos de uso", janela: "janela-termos", rotulo: "termos-titulo", conteudo: "termos-conteudo", carregando: "Carregando os termos de uso…" },
  };
  var documentos = {};

  function documentoDoLink(link) {
    var arquivo = (link.getAttribute("href") || "").split(/[?#]/)[0];
    return Object.prototype.hasOwnProperty.call(DOCUMENTOS, arquivo) ? arquivo : null;
  }

  /* O texto da política vem de um arquivo do próprio site, mas por precaução
     só passam texto e marcação simples: nada de scripts, estilos, iframes,
     formulários, atributos on* nem links javascript:. */
  function limparConteudo(raiz) {
    raiz.querySelectorAll("script, style, link, iframe, object, embed, form, input, button, textarea, select, meta, base, svg, math, template").forEach(function (el) { el.remove(); });
    [raiz].concat(Array.prototype.slice.call(raiz.querySelectorAll("*"))).forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (at) {
        var nome = at.name.toLowerCase();
        var valor = at.value.replace(/[\s\u0000-\u001f]+/g, "").toLowerCase();
        if (nome.indexOf("on") === 0 || nome === "style" || nome === "srcdoc" ||
            ((nome === "href" || nome === "src" || nome === "action" || nome === "formaction" || nome === "xlink:href") && /^(javascript|data|vbscript):/.test(valor))) {
          el.removeAttribute(at.name);
        }
      });
    });
  }

  function abrirSecao(doc, secao) {
    if (!secao || !doc.carregado) return;
    var d = doc.corpo.querySelector("#" + secao);
    if (!d) return;
    if (d.tagName === "DETAILS") d.open = true;
    d.scrollIntoView({ block: "start" });
  }

  function abrirDocumento(arquivo, retorno, secao) {
    var info = DOCUMENTOS[arquivo];
    var doc = documentos[arquivo];
    if (!doc) {
      var d = novaJanela(info.janela, info.rotulo, info.titulo);
      var corpo = criar("div", "janela-corpo");
      var esqueleto = null;
      if (window.ColetaEsqueleto) {
        // Páginas que já carregam o React (Perfil e Suporte) mostram o esqueleto
        esqueleto = criar("div");
        corpo.appendChild(esqueleto);
        window.ColetaEsqueleto.mostrar(esqueleto, "politica", info.carregando);
      } else {
        corpo.appendChild(criar("p", "mensagem", "Carregando…"));
        corpo.firstChild.dataset.tipo = "info";
      }
      d.appendChild(corpo);
      doc = documentos[arquivo] = { janela: d, corpo: corpo, carregado: false, retorno: null, esqueleto: esqueleto };
      d.addEventListener("close", function () {
        if (doc.retorno && doc.retorno.isConnected) doc.retorno.focus();
      });
    }
    doc.retorno = retorno || document.activeElement;
    doc.secao = secao || null;
    if (doc.carregado) abrirSecao(doc, secao);
    if (!doc.carregado) {
      fetch(arquivo, { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.text(); })
        .then(function (html) {
          var pagina = new DOMParser().parseFromString(html, "text/html");
          var conteudo = pagina.getElementById(info.conteudo);
          if (!conteudo) throw new Error("sem conteúdo");
          limparConteudo(conteudo);
          if (doc.esqueleto) window.ColetaEsqueleto.parar(doc.esqueleto);
          doc.corpo.replaceChildren(document.importNode(conteudo, true));
          doc.carregado = true;
          abrirSecao(doc, doc.secao);
        })
        .catch(function () {
          doc.janela.close();
          location.href = arquivo;
        });
    }
    if (!doc.janela.open) doc.janela.showModal();
    doc.janela.querySelector(".janela-fechar").focus();
  }

  function abrirPolitica(retorno, secao) {
    abrirDocumento("privacidade.html", retorno, secao);
  }

  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-politica]");
    if (!link) return;
    var arquivo = documentoDoLink(link);
    if (!arquivo) return;
    if (location.pathname.slice(-arquivo.length) === arquivo) return; // já está na própria página
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // nova aba continua funcionando
    e.preventDefault();
    abrirDocumento(arquivo, link);
  });

  /* =========================================================
     6. APP INSTALÁVEL
     O service worker (sw.js) guarda só arquivos públicos do site. Ele fica
     desligado na versão de desenvolvimento para não servir arquivos velhos
     enquanto alguém edita; o build (scripts/build.mjs) liga.
     ========================================================= */
  var APP_INSTALAVEL = false;
  if (APP_INSTALAVEL && "serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sem app offline, o site segue normal */ });
    });
  }

  /* =========================================================
     7. AVISO DE COOKIES ESSENCIAIS
     O site não grava cookies e não tem propaganda nem rastreamento; guarda
     no navegador só o essencial para proteger a conta. O aviso aparece uma
     vez, por cima da página (não empurra nada), até a pessoa tocar em Entendi.
     ========================================================= */
  (function avisoCookies() {
    var CHAVE = "coleta_aviso_cookies";
    try { if (window.localStorage.getItem(CHAVE)) return; } catch (e) { /* sem armazenamento: mostra o aviso */ }
    if (raiz.hasAttribute("data-emoldurado")) return;

    var aviso = criar("section", "aviso-cookies");
    aviso.setAttribute("aria-label", "Aviso sobre cookies");
    var texto = criar("p", "aviso-cookies-texto",
      "Sem cookies de propaganda ou rastreamento. Guardamos só o essencial para proteger sua conta.");
    var acoes = criar("div", "aviso-cookies-acoes");
    var ver = criar("button", "link-acao", "Ver a política");
    ver.type = "button";
    var entendi = criar("button", "botao", "Entendi");
    entendi.type = "button";
    acoes.append(ver, entendi);
    aviso.append(texto, acoes);

    function posicionar() {
      // No celular, fica logo acima da barra de abas (e do círculo do mapa).
      // Conta a partir do topo da tela: a altura da janela do navegador pode
      // incluir uma barra de endereço escondida no app instalado.
      var topo = topoDaBarra();
      if (topo === null) {
        aviso.style.top = "";
        aviso.style.bottom = "8px";
        return;
      }
      aviso.style.bottom = "auto";
      aviso.style.top = Math.round(Math.max(8, topo - 8 - aviso.offsetHeight)) + "px";
    }

    // Preso pelo topo, o aviso se reposiciona se o texto mudar de altura (ex.: a fonte carregou)
    var observador = "ResizeObserver" in window ? new ResizeObserver(posicionar) : null;

    entendi.addEventListener("click", function () {
      try { window.localStorage.setItem(CHAVE, "1"); } catch (e) { /* segue */ }
      aviso.remove();
      window.removeEventListener("resize", posicionar);
      if (observador) observador.disconnect();
    });
    ver.addEventListener("click", function () {
      if (/privacidade\.html$/.test(location.pathname)) {
        irPara("politica-cookies", true);
      } else {
        abrirPolitica(ver, "politica-cookies");
      }
    });

    document.body.appendChild(aviso);
    posicionar();
    window.addEventListener("resize", posicionar);
    if (observador) observador.observe(aviso);
  })();

  window.ColetaSite = Object.freeze({ topoDaBarra: topoDaBarra, irPara: irPara, abrirPolitica: abrirPolitica, abrirDocumento: abrirDocumento, abrirBusca: abrirBusca, noApp: noApp });
})();
