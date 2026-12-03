/* =========================================================
   COLETA RECIFE · mapa da coleta (página Quem somos)

   O mapa oficial da Prefeitura (ArcGIS) só funciona em navegadores com
   WebGL2. Este mapa usa os mesmos dados sem precisar de WebGL:
   - mapa de ruas: Leaflet (vendor/) com as imagens do OpenStreetMap;
   - áreas de coleta: camada pública "SETORES COLETA RESIDUOS" da
     Prefeitura do Recife (NGEO/SEPLAN), na plataforma ArcGIS;
   - endereço: localizador de ruas da Prefeitura e, se ele não responder,
     o Nominatim do OpenStreetMap (só ao tocar em Buscar, nunca enquanto
     a pessoa digita, como pede a regra de uso dele).
   Nada carrega antes de a pessoa tocar em "Mostrar o mapa".
   Tudo o que vem desses serviços entra na tela só como texto.
   ========================================================= */
(function () {
  "use strict";

  var quadro = document.querySelector("[data-mapa-coleta]");
  if (!quadro) return;

  var CAMADA = "https://services6.arcgis.com/HPn4GENt50YndCi7/arcgis/rest/services/SETORES_COLETA_RESIDUOS_060423_Union/FeatureServer/0/query";
  var LOCALIZADOR = "https://esigportal2.recife.pe.gov.br/arcgis/rest/services/Planejamento/BASES_LOCATOR_TRECHOLOGRADVIEW/GeocodeServer/findAddressCandidates";
  var NOMINATIM = "https://nominatim.openstreetmap.org/search";
  var RUAS = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  var RECIFE = { oeste: -35.03, leste: -34.83, sul: -8.17, norte: -7.9 };
  var CENTRO = [-8.0476, -34.877];
  var ESPERA_MAXIMA = 10000;

  var capa = quadro.querySelector(".mapa-capa");
  var consulta = quadro.querySelector(".mapa-consulta");
  var form = quadro.querySelector(".mapa-busca");
  var campo = form.elements.endereco;
  var botaoLocal = quadro.querySelector("[data-minha-localizacao]");
  var area = quadro.querySelector(".mapa-area");
  var cartao = quadro.querySelector(".mapa-resultado");
  var aviso = document.querySelector("[data-aviso-webgl]");

  var mapa = null;
  var desenhos = null;
  var ocupado = false;
  var ultimoNominatim = 0;

  /* ---------- Textos ---------- */
  var FREQUENCIAS = {
    "DIARIA": "Diária",
    "SEG-QUA-SEX": "Segunda, quarta e sexta",
    "TER-QUI-SAB": "Terça, quinta e sábado",
  };
  var TURNOS = { "DIURNO": "de dia", "NOTURNO": "à noite" };

  function limpar(valor) {
    return String(valor == null ? "" : valor).replace(/[<>\u0000-\u001F\u007F]/g, "").trim().slice(0, 60);
  }

  function semAcento(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function capitalizar(texto) {
    var t = texto.toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /* "SEG-QUA-SEX" + "NOTURNO" vira "Segunda, quarta e sexta, à noite" */
  function descrever(frequencia, turno) {
    var f = limpar(frequencia).toUpperCase();
    if (!f) return "";
    var chave = semAcento(f);
    var texto = Object.prototype.hasOwnProperty.call(FREQUENCIAS, chave) ? FREQUENCIAS[chave] : capitalizar(f);
    var t = semAcento(limpar(turno).toUpperCase());
    if (Object.prototype.hasOwnProperty.call(TURNOS, t)) texto += ", " + TURNOS[t];
    return texto;
  }

  /* ---------- Cartão com o resultado ou o aviso ---------- */
  function mostrarAviso(texto, tipo) {
    cartao.replaceChildren();
    var p = document.createElement("p");
    p.className = "mapa-aviso";
    p.textContent = texto;
    cartao.dataset.tipo = tipo || "info";
    cartao.append(p);
    cartao.hidden = false;
  }

  function mostrarResultado(local, dados) {
    cartao.replaceChildren();
    cartao.dataset.tipo = "ok";
    var titulo = document.createElement("p");
    titulo.className = "mapa-resultado-local";
    titulo.textContent = local;
    var lista = document.createElement("dl");
    [["Regular", descrever(dados.FREQ_REGUL, dados.TURNO_REGU)],
     ["Seletiva", descrever(dados.FREQ_SELET, dados.TURNO_SELE)]].forEach(function (linha) {
      var item = document.createElement("div");
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = linha[0];
      dd.textContent = linha[1] || "Sem coleta registrada nesta área";
      item.append(dt, dd);
      lista.append(item);
    });
    cartao.append(titulo, lista);
    cartao.hidden = false;
  }

  function trabalhando(sim) {
    ocupado = sim;
    form.querySelectorAll("button").forEach(function (b) { b.disabled = sim; });
    botaoLocal.disabled = sim;
    quadro.setAttribute("aria-busy", String(sim));
  }

  /* ---------- Pedidos aos serviços ---------- */
  function buscarJson(url) {
    var controle = new AbortController();
    var relogio = setTimeout(function () { controle.abort(); }, ESPERA_MAXIMA);
    return fetch(url, { signal: controle.signal, credentials: "omit", referrerPolicy: "strict-origin-when-cross-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      })
      .finally(function () { clearTimeout(relogio); });
  }

  function dentroDoRecife(lat, lon) {
    return isFinite(lat) && isFinite(lon) &&
      lon >= RECIFE.oeste && lon <= RECIFE.leste && lat >= RECIFE.sul && lat <= RECIFE.norte;
  }

  function pelaPrefeitura(texto) {
    var p = new URLSearchParams({ SingleLine: texto, maxLocations: "5", outSR: "4326", f: "json" });
    return buscarJson(LOCALIZADOR + "?" + p).then(function (json) {
      var candidatos = Array.isArray(json && json.candidates) ? json.candidates : [];
      for (var i = 0; i < candidatos.length; i++) {
        var c = candidatos[i] || {};
        var lon = Number(c.location && c.location.x);
        var lat = Number(c.location && c.location.y);
        if (Number(c.score) >= 80 && dentroDoRecife(lat, lon)) return { lat: lat, lon: lon, local: limpar(c.address) || texto };
      }
      return null;
    });
  }

  function peloOpenStreetMap(texto) {
    // Regra de uso do Nominatim: no máximo um pedido por segundo
    var espera = Math.max(0, ultimoNominatim + 1100 - Date.now());
    return new Promise(function (ok) { setTimeout(ok, espera); }).then(function () {
      ultimoNominatim = Date.now();
      var p = new URLSearchParams({
        q: texto + ", Recife, Pernambuco",
        format: "jsonv2",
        limit: "1",
        countrycodes: "br",
        viewbox: [RECIFE.oeste, RECIFE.norte, RECIFE.leste, RECIFE.sul].join(","),
        bounded: "1",
        "accept-language": "pt-BR",
      });
      return buscarJson(NOMINATIM + "?" + p);
    }).then(function (lista) {
      var r = Array.isArray(lista) ? lista[0] : null;
      if (!r) return null;
      var lat = Number(r.lat);
      var lon = Number(r.lon);
      if (!dentroDoRecife(lat, lon)) return null;
      var nome = limpar(String(r.display_name || "").split(",").slice(0, 2).join(","));
      return { lat: lat, lon: lon, local: nome || texto };
    });
  }

  function localizar(texto) {
    return pelaPrefeitura(texto)
      .catch(function () { return null; })
      .then(function (achado) { return achado || peloOpenStreetMap(texto); });
  }

  function areaDeColeta(lat, lon) {
    var p = new URLSearchParams({
      geometry: lon + "," + lat,
      geometryType: "esriGeometryPoint",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      outFields: "FREQ_REGUL,TURNO_REGU,FREQ_SELET,TURNO_SELE",
      returnGeometry: "true",
      geometryPrecision: "6",
      f: "geojson",
    });
    return buscarJson(CAMADA + "?" + p).then(function (json) {
      if (json && json.error) throw new Error("camada");
      var lista = Array.isArray(json && json.features) ? json.features : [];
      return lista[0] || null;
    });
  }

  /* ---------- Desenho no mapa ---------- */
  function desenhar(lat, lon, area) {
    if (!mapa) return;
    desenhos.clearLayers();
    var ponto = window.L.latLng(lat, lon);
    if (area && area.geometry && /Polygon$/.test(area.geometry.type)) {
      var forma = window.L.geoJSON(area.geometry, {
        interactive: false,
        style: { color: "#013E5A", weight: 3, fillColor: "#0FC94D", fillOpacity: 0.22 },
      }).addTo(desenhos);
      // Enquadra a área acima do cartão do resultado, que fica por cima do mapa
      var embaixo = cartao.hidden ? 24 : cartao.offsetHeight + 40;
      mapa.fitBounds(forma.getBounds(), { paddingTopLeft: [24, 24], paddingBottomRight: [24, embaixo], maxZoom: 17 });
    } else {
      mapa.setView(ponto, 16);
    }
    window.L.circleMarker(ponto, {
      interactive: false, radius: 9, weight: 3, color: "#ffffff", fillColor: "#013E5A", fillOpacity: 1,
    }).addTo(desenhos);
  }

  function consultarPonto(lat, lon, local) {
    if (!dentroDoRecife(lat, lon)) {
      mostrarAviso("Esse ponto fica fora do Recife. Escolha um lugar dentro da cidade.", "erro");
      return Promise.resolve();
    }
    mostrarAviso("Consultando a coleta nesse ponto…", "info");
    return areaDeColeta(lat, lon).then(function (achada) {
      if (!achada) {
        mostrarAviso("Local sem informação de coleta. Escolha outro endereço ou toque em outro ponto do mapa.", "erro");
      } else {
        mostrarResultado(local, achada.properties || {});
      }
      desenhar(lat, lon, achada);
    });
  }

  function erroDeRede() {
    mostrarAviso("O serviço não respondeu. Confira sua internet e tente de novo.", "erro");
  }

  /* ---------- Ações da pessoa ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ocupado) return;
    var texto = limpar(campo.value);
    if (texto.length < 3) {
      mostrarAviso("Digite o nome da rua, de preferência com o número.", "erro");
      campo.focus();
      return;
    }
    trabalhando(true);
    mostrarAviso("Procurando o endereço…", "info");
    localizar(texto)
      .then(function (achado) {
        if (!achado) {
          mostrarAviso("Não achamos esse endereço no Recife. Confira o nome da rua ou toque no lugar, no mapa.", "erro");
          return null;
        }
        return consultarPonto(achado.lat, achado.lon, achado.local);
      })
      .catch(erroDeRede)
      .finally(function () { trabalhando(false); });
  });

  botaoLocal.addEventListener("click", function () {
    if (ocupado) return;
    if (!navigator.geolocation) {
      mostrarAviso("Este navegador não informa a localização. Digite o endereço.", "erro");
      return;
    }
    trabalhando(true);
    mostrarAviso("Pegando sua localização…", "info");
    navigator.geolocation.getCurrentPosition(function (pos) {
      consultarPonto(pos.coords.latitude, pos.coords.longitude, "Onde você está agora")
        .catch(erroDeRede)
        .finally(function () { trabalhando(false); });
    }, function () {
      mostrarAviso("Sem permissão para usar sua localização. Digite o endereço.", "erro");
      trabalhando(false);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

  /* ---------- Leaflet: só carrega no clique ---------- */
  function carregarLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    return new Promise(function (ok, falha) {
      var estilo = document.createElement("link");
      estilo.rel = "stylesheet";
      estilo.href = "vendor/leaflet-1.9.4.css";
      document.head.append(estilo);
      var script = document.createElement("script");
      script.src = "vendor/leaflet-1.9.4.js";
      script.onload = function () { ok(); };
      script.onerror = function () { falha(new Error("leaflet")); };
      document.head.append(script);
    });
  }

  function iniciarMapa() {
    var L = window.L;
    mapa = L.map(area, {
      center: CENTRO,
      zoom: 13,
      minZoom: 11,
      maxBounds: L.latLngBounds([RECIFE.sul - 0.05, RECIFE.oeste - 0.05], [RECIFE.norte + 0.05, RECIFE.leste + 0.05]),
      keyboard: true,
    });
    mapa.attributionControl.setPrefix(false);
    L.tileLayer(RUAS, {
      maxZoom: 19,
      attribution: "Ruas © <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener noreferrer\">OpenStreetMap</a> · Áreas de coleta: Prefeitura do Recife",
    }).addTo(mapa);
    desenhos = L.layerGroup().addTo(mapa);
    mapa.on("click", function (e) {
      if (ocupado) return;
      trabalhando(true);
      consultarPonto(e.latlng.lat, e.latlng.lng, "Ponto escolhido no mapa")
        .catch(erroDeRede)
        .finally(function () { trabalhando(false); });
    });
    // O quadro muda de tamanho com a tela (girar o celular, abrir o teclado)
    if ("ResizeObserver" in window) new ResizeObserver(function () { mapa.invalidateSize(); }).observe(area);
  }

  /* O mapa oficial da Prefeitura precisa de WebGL2: avisa se ele estiver desligado */
  function conferirWebgl2() {
    if (!aviso) return;
    var tem = false;
    try { tem = Boolean(document.createElement("canvas").getContext("webgl2")); } catch (e) { tem = false; }
    aviso.hidden = tem;
  }

  quadro.querySelector("[data-mostrar-mapa]").addEventListener("click", function () {
    capa.hidden = true;
    consulta.hidden = false;
    campo.focus();
    conferirWebgl2();
    carregarLeaflet().then(iniciarMapa).catch(function () {
      area.classList.add("mapa-area-sem-mapa");
      var p = document.createElement("p");
      p.textContent = "O desenho do mapa não carregou, mas a busca pelo endereço funciona.";
      area.append(p);
    });
  });
})();
