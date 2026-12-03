/* =========================================================
   COLETA RECIFE · Skeleton loader (React)
   Mostra o formato do conteúdo enquanto os dados chegam, no lugar de
   um texto "Carregando…". Empacotado com esbuild em js/skeleton.js
   (npm run esqueleto).

   Uso pelos outros scripts:
     ColetaEsqueleto.mostrar(elemento, "perfil" | "formulario" | "relatos" | "politica", "texto para leitor de tela")
     ColetaEsqueleto.parar(elemento)
   Elementos com data-esqueleto="tipo" ganham o esqueleto sozinhos
   quando a página abre.
   ========================================================= */
import { createRoot } from "react-dom/client";

/* Um bloco cinza com brilho. "forma" vira classe: linha, titulo, campo, botao, aba, item */
function Bloco({ forma, largura }) {
  const classes = ["esq", "esq-" + forma];
  if (largura) classes.push("esq-l" + largura);
  return <span className={classes.join(" ")} />;
}

function Campo({ alto }) {
  return (
    <span className="esq-grupo">
      <Bloco forma="rotulo" largura="30" />
      <Bloco forma={alto ? "area" : "campo"} />
    </span>
  );
}

/* Cartão de entrar/criar conta do Perfil */
function Perfil() {
  return (
    <div className="painel esq-cartao">
      <span className="esq-abas">
        <Bloco forma="aba" />
        <Bloco forma="aba" />
      </span>
      <Campo />
      <Campo />
      <span className="esq-acoes">
        <Bloco forma="botao" />
        <Bloco forma="linha" largura="30" />
      </span>
    </div>
  );
}

/* Formulário Fale com a equipe */
function Formulario() {
  return (
    <div className="esq-formulario">
      <Campo />
      <Campo alto />
      <Bloco forma="botao" />
    </div>
  );
}

/* Lista de Meus relatos */
function Relatos({ quantidade = 3 }) {
  return (
    <ul className="esq-relatos">
      {Array.from({ length: quantidade }, (_, i) => (
        <li key={i} className="esq-item">
          <span className="esq-topo">
            <Bloco forma="titulo" largura="45" />
            <Bloco forma="selo" />
          </span>
          <Bloco forma="linha" largura="90" />
          <Bloco forma="linha" largura="60" />
        </li>
      ))}
    </ul>
  );
}

/* Janela da política de privacidade: introdução e as seções fechadas */
function Politica() {
  return (
    <div className="esq-politica">
      <Bloco forma="linha" largura="45" />
      {Array.from({ length: 9 }, (_, i) => (
        <Bloco key={i} forma="secao" />
      ))}
    </div>
  );
}

const MODELOS = { perfil: Perfil, formulario: Formulario, relatos: Relatos, politica: Politica };

function Esqueleto({ tipo, rotulo }) {
  const Modelo = Object.prototype.hasOwnProperty.call(MODELOS, tipo) ? MODELOS[tipo] : Formulario;
  return (
    <div className="esqueleto" aria-busy="true">
      <span className="visualmente-oculto" role="status">{rotulo}</span>
      <div aria-hidden="true">
        <Modelo />
      </div>
    </div>
  );
}

/* O React desenha num elemento próprio dentro do alvo. Assim, ao parar, o elemento
   sai inteiro e nada que o React ainda tenha agendado mexe no conteúdo novo do alvo. */
const raizes = new WeakMap();

function mostrar(alvo, tipo, rotulo) {
  if (!alvo) return;
  let atual = raizes.get(alvo);
  if (!atual) {
    const no = document.createElement("div");
    no.className = "esqueleto-raiz";
    alvo.appendChild(no);
    atual = { no, raiz: createRoot(no) };
    raizes.set(alvo, atual);
    alvo.setAttribute("data-esqueleto-ativo", "");
  }
  atual.raiz.render(<Esqueleto tipo={tipo} rotulo={rotulo || "Carregando…"} />);
}

function parar(alvo) {
  const atual = alvo && raizes.get(alvo);
  if (!atual) return;
  raizes.delete(alvo);
  atual.raiz.unmount();
  atual.no.remove();
  alvo.removeAttribute("data-esqueleto-ativo");
}

window.ColetaEsqueleto = Object.freeze({ mostrar, parar });

/* Os que já estão na página ao abrir */
document.querySelectorAll("[data-esqueleto]").forEach((alvo) => {
  if (!alvo.hidden) mostrar(alvo, alvo.dataset.esqueleto, alvo.dataset.rotulo);
});
