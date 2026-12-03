# Coleta Recife

Plataforma virtual para auxiliar na coleta de resíduos, capacitar os moradores na gestão adequada do lixo e obter dados de pontos críticos através dos usuários, respeitando a política de privacidade.

O Coleta Recife é um projeto acadêmico independente, feito por estudantes universitários. É um site estático, leve e responsivo, que funciona no computador, no tablet e no celular, com contas de usuário no [Supabase](https://supabase.com).

> A limpeza urbana do Recife é feita pela Prefeitura, por meio da Emlurb. O site reúne informações oficiais e aponta para os canais da Prefeitura, mas não substitui esses canais.

## Páginas

| Página | Arquivo | O que tem |
| --- | --- | --- |
| Início | `index.html` | Banner, o objetivo do projeto, os cartões Moradores, Coleta e Cidade, o botão Relatar ponto crítico e Sobre o projeto. |
| Quem somos | `quemsomos.html` | A equipe, os compromissos do projeto e o mapa da coleta: a pessoa digita o endereço, toca na rua ou usa a localização e vê os dias e turnos da coleta regular e da seletiva, com os dados abertos da Prefeitura (programa Recife Limpa). Funciona sem WebGL e só carrega quando a pessoa toca em Mostrar o mapa. No celular, Quem somos mostra só a equipe: o mapa abre pelo círculo do meio da barra de baixo. |
| Mapa da coleta | `mapa.html` | O mesmo mapa de Quem somos, numa página própria. É o destino do círculo do meio da barra de baixo no celular. Links antigos para `quemsomos.html#mapa` levam para cá quando abertos no celular. |
| O que fazemos | `oquefazemos.html` | As três frentes (coleta, educação e pontos críticos), como funciona um relato, como cuidamos dos dados e uma chamada para relatar. |
| Blog | `blog.html` | Cinco guias: separar o lixo de casa, as cores da coleta seletiva (Conama 275/2001), onde descartar o que o caminhão não leva, por que lixo na rua vira problema de todos e a coleta seletiva porta a porta. Cada guia abre num leitor. |
| Suporte | `suporte.html` | Atalhos, dúvidas frequentes, canais da Prefeitura com botões de ligar e conversar, e o Fale com a equipe, centralizado e fechado até a pessoa tocar em Escrever para a equipe (o formulário é para quem tem conta). |
| Perfil | `perfil.html` | Entrar, criar conta e recuperar a senha. Com login, na ordem: Seus dados (nome e e-mail), Relatar ponto crítico, Meus relatos e Conta (Instalar o app, Mudar senha e Excluir conta recolhidos, a versão do sistema e Sair da conta por último). Só abre com login confirmado. O site não pede número de celular. |
| Política de privacidade | `privacidade.html` | O texto completo da política: responsável pelo site (dev.italojose@gmail.com) e canais no lugar do encarregado, dados coletados (inclusive os técnicos de acesso), serviços que tratam dados (Supabase e GitHub Pages), direitos, reclamação à ANPD, crianças e adolescentes e cookies. No site, ela abre numa janela por cima da página em que a pessoa está; o arquivo existe para quem chega por link direto ou sem JavaScript. |
| Termos de uso | `termos.html` | Quem oferece o site (projeto acadêmico, sem ligação com a Prefeitura, com o e-mail do responsável), idade mínima de 12 anos, o que não é permitido, regras dos relatos, limites do serviço e leis aplicáveis. Abre numa janela, como a política. |

## Interface

O visual (cores, fonte, cantos arredondados) é o mesmo do projeto original. A reorganização mexeu na estrutura e no texto:

- Busca no topo de todas as páginas, com atalho `/` no teclado. Procura em páginas, artigos, dúvidas e contatos, sem acento e sem diferença de maiúsculas.
- Trilha (Início › Página) no topo de cada página interna, com os dois itens centralizados e na mesma linha.
- Política de privacidade e termos de uso em janela, abertos pelo rodapé, pelo cadastro e pelo relato, sem sair da página. O cadastro pede o aceite dos dois ("Ao criar a conta, eu aceito os termos e a política"), e o Fale com a equipe avisa para que a mensagem é usada.
- Painéis brancos menores e com mais respiro. Os botões mudam de cor ao passar o mouse e afundam ao clicar; as mensagens de sucesso vêm com um ✓.
- Textos revisados para soar como gente: frases diretas, sem jargão técnico e sem detalhes do banco de dados. Para o visitante, a mensagem é só que os dados dele estão protegidos.
- Skeleton loader em React: enquanto a sessão, os relatos e a política carregam, aparece o formato do conteúdo (blocos cinza com brilho) no lugar de um "Carregando…". Detalhes em [Skeleton loader](#skeleton-loader-react).
- Bairro do relato com lista própria: abre para baixo, mostra uns 5 bairros por vez e vai mostrando mais conforme a pessoa rola (20 de cada vez, dos 94 do Recife). Digitar filtra sem diferença de acento; setas, Enter e Esc funcionam; dá para escrever um bairro fora da lista.
- Áreas de toque de pelo menos 48 × 48 px em botões, links de ação, abas e campos. No celular, os cartões inteiros são clicáveis.

### No celular: interface sem rolagem

No celular (até 760 px de largura), o site funciona como um aplicativo, e a página nunca rola:

- Barra de título fixa em cima, com voltar para o Início e o nome da página. À direita ficam a lupa da busca e, na ponta, o ícone do Perfil, que fica destacado quando a pessoa está no Perfil.
- Cada página é dividida em telas que cabem no visor. As abas no topo (por exemplo Dúvidas, Canais, Fale conosco) e o gesto de deslizar trocam de tela.
- Barra em cápsula, solta um pouco da borda de baixo, no estilo do Ritmo: Sobre, Atuação, um círculo grande no meio com o ícone de mapa (abre o Mapa da coleta), Blog e Suporte. O círculo fica um pouco acima da barra, com um anel da cor dela em volta. A barra some quando o teclado está aberto, para dar espaço ao formulário.
- A altura da interface e das janelas usa a altura pequena da tela (`100svh`), e não `100dvh`. No app instalado, alguns navegadores do Android contam uma barra de endereço escondida de 56 px depois do primeiro toque. Com `dvh`, a tela ficava 56 px mais alta que o celular e a barra de baixo saía da tela.
- Essa navegação vale só no modo celular. No computador, no tablet e no celular deitado o site continua igual (conferido pixel a pixel nas 8 páginas, em 4 tamanhos).
- Os artigos do blog abrem num leitor por páginas, com Anterior e Próxima, como num leitor de livros.
- Meus relatos mostra três por vez, com paginação.
- Texto de leitura com 16 px e campos com 16 px (abaixo disso o iPhone dá zoom ao tocar).
- Em celulares mais baixos que 390 × 664 (ou com zoom e fonte grande do aparelho), se uma tela não couber, só aquela tela rola por dentro, como reserva de acessibilidade.

As escolhas seguem padrões conhecidos: 3 a 5 destinos na barra de baixo (Material Design), esconder a barra quando o teclado abre, leitura paginada em vez de rolagem longa e abas visíveis para deixar claro que dá para deslizar.

## App instalável

O site funciona como app no celular (PWA):

- Ícone próprio em `imagens/app/`: um pino de mapa (a coleta na rua e os pontos críticos) com o coqueiro do logo e setas de reciclagem, nas cores do site. Versões de 192 e 512 px, recortável para Android (`maskable`), do iPhone (`apple-touch-icon.png`) e em SVG.
- `manifest.webmanifest`: nome, cores, ícones, abre em tela cheia na página inicial e tem atalhos para Relatar e para o Mapa.
- `sw.js` (service worker): guarda só os arquivos públicos do site (páginas, estilos, scripts, fontes e imagens) para o app abrir rápido e funcionar sem internet nas páginas já visitadas. Nada que vai para o Supabase passa por ele, nem pedidos com `?código` no endereço. Cada build gera uma versão nova e apaga o cache antigo. Ao guardar os arquivos, ele sempre confere com o servidor (`cache: "no-cache"`), para o app instalado não ficar com o estilo de antes quando o navegador ainda tem uma cópia recente.
- O service worker só liga no site publicado (`dist/`). Na versão de desenvolvimento ele fica desligado, para não servir arquivos velhos enquanto alguém edita.
- Instalar o app fica em Perfil > Conta, acima de Mudar senha (`js/app.js`): aparece sempre, menos quando o site já está aberto como app. Se o navegador oferecer a instalação (Chrome e Edge, no Android e no computador), o toque abre a dele; se não oferecer (iPhone, Samsung Internet, Firefox), mostra os passos: Compartilhar > Adicionar à Tela de Início no Safari, ou o menu do navegador > Instalar app / Adicionar à tela inicial nos outros.
- A versão do sistema aparece em Perfil > Conta, logo abaixo de Excluir conta. Para mudar, edite o campo `version` do `package.json`: o build copia o número para a página.

## Cookies

O site não grava cookies e não tem propaganda, estatística nem rastreamento. Guarda no navegador (`localStorage` e cache do app) só o essencial para proteger a conta e o acesso:

| Item | Para quê | Quando sai |
| --- | --- | --- |
| Sessão de login (`sb-...-auth-token`) | Manter a pessoa conectada | Ao tocar em Sair da conta ou quando a sessão vence |
| `coleta_tentativas_senha` | Pedir espera depois de 5 senhas erradas | Ao entrar com a senha certa |
| `coleta_ultimo_link_senha` | Evitar pedidos de senha nova em menos de 1 minuto | Fica só a hora do último pedido |
| `coleta_recuperacao_pendente` | Encerrar a sessão de um link de senha nova abandonado | Logo depois |
| `coleta_aviso_cookies` | Não mostrar de novo o aviso sobre cookies | Ao limpar os dados do site |
| Cache do app | Abrir rápido e sem internet (só arquivos públicos) | A cada versão nova do site |

- Na primeira visita aparece um aviso curto, por cima da página (não empurra nada), com Entendi e Ver a política. Ver a política abre a janela já na seção Cookies e dados no navegador.
- O mapa da coleta usa serviços de fora (ruas do OpenStreetMap, áreas de coleta na plataforma ArcGIS da Prefeitura e o localizador de endereços). Por isso ele não carrega sozinho: aparece uma capa com o botão Mostrar o mapa.
- Como só há itens essenciais, o site não pede consentimento para eles; a política explica cada um.

## Skeleton loader (React)

O esqueleto de carregamento é o único trecho em React. O resto do site continua em JavaScript puro.

- Componentes em `src/skeleton.jsx`: `Perfil` (cartão de entrar/criar conta), `Formulario` (Fale com a equipe), `Relatos` (lista de Meus relatos) e `Politica` (janela da política).
- O esbuild junta React 18.3.1 e os componentes em `js/skeleton.js` (`npm run esqueleto`). Esse arquivo já vem pronto no repositório, então o site roda sem instalar nada.
- Só o Perfil e o Suporte carregam o React, porque são as páginas que esperam dados do servidor. As outras páginas não baixam esse arquivo.
- Elementos com `data-esqueleto="tipo"` ganham o esqueleto sozinhos. Os scripts usam `ColetaEsqueleto.mostrar(elemento, tipo, texto)` e `ColetaEsqueleto.parar(elemento)`.
- Acessível: `aria-busy`, texto para leitor de tela ("Conferindo sua sessão…") e blocos com `aria-hidden`. Sem brilho para quem pede menos movimento no aparelho.
- Não precisa afrouxar a CSP: o React não usa `eval` nem estilos embutidos.
- Escolhi o React 18.3.1 em vez do 19 porque o pacote fica com 141 KB em vez de 219 KB (cerca de 45 KB comprimido).

## Tecnologias

- HTML, CSS e JavaScript puros, sem framework. React só no skeleton loader (empacotado com esbuild).
- [Supabase](https://supabase.com): Auth (login), Postgres com segurança por linha (RLS) e uma Edge Function.
- `supabase-js` 2.117.3, hospedado no próprio site em `vendor/` e conferido por integridade (SRI).
- [Leaflet](https://leafletjs.com) 1.9.4 em `vendor/` (mapa da coleta, sem WebGL), com o mapa de ruas do [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Fonte [Nunito](https://github.com/googlefonts/nunito) (licença SIL OFL), hospedada em `fontes/`.
- Imagens em WebP e ícones em SVG embutido.

## Estrutura

```
.
├── index.html, quemsomos.html, mapa.html, oquefazemos.html, blog.html,
│   suporte.html, perfil.html, privacidade.html, termos.html
├── css/
│   └── style.css            Todo o visual, com um guia rápido no topo (cores em :root)
├── js/
│   ├── protecao.js          Roda antes de desenhar a página: proteção contra iframe e tokens no endereço
│   ├── site.js              Menu, telas do celular, busca, trilha e janela da política
│   ├── blog.js              Leitor de artigos (paginado no celular)
│   ├── config.js            Endereço e chave PÚBLICA do Supabase
│   ├── conta.js             Núcleo do login (Supabase Auth), usado pelo Perfil e pelo Suporte
│   ├── perfil.js            Página Perfil
│   ├── combobox.js          Lista de bairros que abre para baixo e carrega mais ao rolar
│   ├── app.js               Instalar o app (Perfil > Conta)
│   ├── mapa.js              Mapa da coleta (Quem somos), sem WebGL
│   ├── suporte.js           Formulário Fale com a equipe
│   └── skeleton.js          Skeleton loader (gerado de src/skeleton.jsx; não edite à mão)
├── src/
│   ├── skeleton.jsx         Componentes React do skeleton loader
│   ├── bloqueios.js/.css    Bloqueios que entram só no build de produção
│   └── trava.js             Trava do DevTools (só no build, depois da primeira interação)
├── scripts/
│   ├── build.mjs            Gera a pasta dist/ (minifica, ofusca e confere)
│   └── servir.mjs           Serve o dist/ com brotli e gzip (npm run servir)
├── servidor/                Compactação pronta para Apache e Nginx
├── .github/
│   ├── workflows/
│   │   ├── publicar.yml     Publica o dist/ no GitHub Pages a cada push
│   │   └── codeql.yml       Análise de segurança do código (CodeQL)
│   └── dependabot.yml       Avisa e propõe atualizações de dependências e actions
├── SECURITY.md              Como avisar sobre falhas e o que ligar no GitHub
├── vendor/
│   ├── supabase-js-2.117.3.js
│   └── leaflet-1.9.4.js/.css  Mapa (com a licença em leaflet-LICENSE.txt)
├── fontes/                  Nunito (woff2) e a licença OFL
├── imagens/                 Banner, ícones, imagem de compartilhamento (og) e favicons
│   └── app/                 Ícone do app (192, 512, maskable, iPhone e SVG)
├── favicon.ico
├── manifest.webmanifest     Nome, cores e ícones do app
├── sw.js                    Service worker do app (só arquivos públicos)
├── package.json             Dependências do build (React, esbuild, minificadores)
├── docs/
│   └── modelo-logico-ddl.png  Diagrama do banco e DDL
└── supabase/
    ├── migrations/          Tabelas, regras de segurança, gatilhos e reforço de segurança (rode em ordem)
    └── functions/
        └── excluir-conta/   Edge Function que exclui a conta
```

## Como rodar no computador

Abra o site por um servidor local, e não clicando duas vezes no arquivo: o login, a janela da política e os links de e-mail precisam de um endereço `http://`.

```bash
# na pasta do projeto
python3 -m http.server 8000
# ou
npx serve .
```

Depois acesse `http://localhost:8000`. Essa é a versão de desenvolvimento, legível e com comentários.

## Build de produção (`dist/`)

O que vai para o ar é a pasta `dist/`, gerada a partir dos arquivos do projeto. Ela não fica no repositório (está no `.gitignore`).

```bash
npm ci
SITE_URL=https://SEU-USUARIO.github.io/Coleta_Recife/ npm run build
```

O build (`scripts/build.mjs`):

- tira todos os comentários e minifica HTML, CSS e JS;
- ofusca o JavaScript próprio com uma configuração leve (sem `eval`, então a CSP continua valendo e o site não fica mais lento);
- troca `{{SITE_URL}}` pelo endereço publicado no canonical, no Open Graph e no JSON-LD;
- inclui os bloqueios de `src/bloqueios.*`: clique direito fora dos campos, Ctrl+U, Ctrl+S, F12, atalhos do DevTools, arrastar imagem e seleção de texto (campos e contatos da Prefeitura continuam selecionáveis). Tab, Enter, Espaço, Esc e setas continuam funcionando;
- liga o service worker do app e dá a ele uma versão nova (o cache antigo é apagado);
- inclui a trava do DevTools (`src/trava.js`): depois da primeira interação da pessoa, um `debugger` a cada 0,8 s faz a página pausar sem parar enquanto o DevTools estiver aberto. Quem só navega não percebe nada, e o PageSpeed não é afetado porque não interage com a página. Para investigar um problema no site publicado, use a versão de desenvolvimento (`python3 -m http.server`) ou desative as pausas no DevTools;
- minifica também o CSS do Leaflet em `vendor/` (o JS dele, o React e o `supabase-js` já vêm minificados);
- confere que o SRI do `supabase-js` bate com o arquivo, inclusive o `data-supabase-sri` do Suporte, que carrega a biblioteca sob demanda;
- para com erro se sobrar comentário, `console.log`, `TODO`, `{{SITE_URL}}` ou nome de ferramenta de geração de código nos arquivos;
- junta os avisos de licença de terceiros (Nunito, React, supabase-js) em `licencas-de-terceiros.txt`, como as licenças pedem.

Não vão para o `dist/`: README, `src/`, `scripts/`, `servidor/`, `supabase/`, `docs/`, `package.json` e `node_modules/`.

Para ver o `dist/` como ele é servido de verdade, com compactação:

```bash
npm run servir   # http://127.0.0.1:8000, com brotli e gzip
```

O `scripts/servir.mjs` não tem dependências: compacta HTML, CSS, JS, JSON, SVG e TXT com brotli ou gzip (conforme o navegador aceita), manda `no-cache` nas páginas e no service worker e não deixa sair da pasta servida. Se o site for para um servidor próprio, a pasta `servidor/` tem a configuração pronta de compactação para Apache (`apache.htaccess`) e Nginx (`nginx.conf`).

## Publicar no GitHub Pages

1. Envie o projeto para o repositório, na branch `main`.
2. Em Settings > Pages > Build and deployment, escolha *Source: GitHub Actions*.
3. A cada push, o workflow `.github/workflows/publicar.yml` instala as dependências, roda o build com o endereço do Pages e publica só o `dist/`.
4. Ligue as proteções do repositório listadas no `SECURITY.md` (Secret scanning com Push protection, Dependabot, aviso privado de falhas, proteção da `main`).
5. Copie o endereço publicado (por exemplo `https://SEU-USUARIO.github.io/Coleta_Recife/`) e cadastre no Supabase, como explicado abaixo.

Em outro servidor (Apache, por exemplo), rode o build com o `SITE_URL` do domínio e envie só o conteúdo de `dist/`. No Apache, um `.htaccess` com `Options -Indexes` e `Header unset X-Powered-By` completa a limpeza.

## Checklist de entrega

Resultado do checklist aplicado em 30/11/2026, medido no `dist/` servido com compressão gzip (como o GitHub Pages):

| Página | Celular (desempenho, acessibilidade, boas práticas, SEO) | Computador |
| --- | --- | --- |
| Início | 100, 96, 100, 100 | 100, 96, 100, 100 |
| Quem somos | 100, 100, 100, 100 | 100, 96, 100, 100 |
| O que fazemos | 100, 100, 100, 100 | 100, 96, 100, 100 |
| Blog | 100, 100, 100, 100 | 100, 95, 100, 100 |
| Suporte | 99, 100, 100, 100 | 100, 95, 100, 100 |
| Perfil | 100, 100, 100, 100 | 100, 96, 100, 100 |
| Política de privacidade | 100, 100, 100, 100 | 100, 95, 100, 100 |

O único ponto que o Lighthouse aponta em acessibilidade é o contraste da palavra "RECIFE" do logotipo (verde-vivo sobre o verde). É a cor da marca, e logotipos ficam fora da regra de contraste da WCAG (critério 1.4.3).

- Performance: fonte no próprio site com preload e `unicode-range`; imagem principal com preload e `fetchpriority="high"`; imagens abaixo da primeira tela só carregam quando aparecem (IntersectionObserver) e o mapa da coleta (com o Leaflet) só no clique; `width` e `height` em todas as imagens (CLS 0 ou perto disso); imagens em WebP abaixo de 25 KB e sem metadados; nenhum script de terceiros ou rastreamento.
- SEO: title, description, robots, canonical, Open Graph e Twitter Card em todas as páginas; imagem de compartilhamento 1200 × 630 (`imagens/og-coleta-recife.jpg`); JSON-LD de organização e site na página inicial e de blog com os cinco artigos; um `h1` por página, sem pular níveis.
- Responsividade: sem rolagem lateral de 320 a 1920 px; testado em 360, 390, 412, 768, 1024, 1366 e 1920 px.
- Acessibilidade: link "Pular para o conteúdo", foco visível, reduzir movimento, `aria-label` nos botões de ícone, formulários com rótulo e o site inteiro usável só com o teclado.
- Limpeza e proteção: veja [Build de produção](#build-de-produção-dist), incluindo a trava de `debugger` (item opcional do checklist), carregada só depois da primeira interação.

> Nenhuma técnica esconde 100% o código de um site: o navegador precisa receber o HTML, o CSS e o JavaScript para mostrar a página, e eles continuam acessíveis por "ver código-fonte", `curl` ou desativando as pausas no DevTools. O que o build faz é desanimar o curioso comum e garantir que quem chegar ao código encontre algo minificado e ofuscado. O que precisa ficar secreto (chave `service_role`, regras de acesso) já fica no servidor, no Supabase.

## Banco de dados (Supabase)

Esta seção é para quem mantém o projeto. O site em si não mostra nada disso ao visitante.

O site aponta para o projeto Coleta Recife no Supabase (região São Paulo). O endereço e a chave ficam em `js/config.js`.

A chave em `js/config.js` é a pública (`sb_publishable_...`). Ela pode ficar no código porque as regras do banco só deixam cada pessoa ver e alterar os próprios dados. Nunca coloque a chave secreta (`sb_secret_...` ou `service_role`) no site: `js/conta.js` se recusa a funcionar com ela.

### Tabelas

![Modelo lógico do banco de dados e DDL](docs/modelo-logico-ddl.png)

| Tabela | Para que serve | O que o site pode fazer |
| --- | --- | --- |
| `usuario` | Nome, e-mail e data do aceite da política (`id_usuario` ligado ao `auth.users`). Criada sozinha no cadastro por um gatilho. Não tem senha: a senha fica no Supabase Auth, com hash. A coluna de celular saiu em 30/11/2026. | Ler a própria linha e alterar só `nome_usuario`. |
| `pontos_criticos` | Relatos: tipo, bairro, referência, descrição opcional, data em que foi visto e situação (`recebido`, `em_analise`, `encaminhado`, `resolvido`). | Ler, criar e apagar os próprios relatos. A `situacao` só muda pelo painel. |
| `mensagens_suporte` | Mensagens da página Suporte (dúvida, problema, sugestão, privacidade). | Só enviar em nome próprio. Ninguém lê pelo site. |

A equipe acompanha relatos e mensagens no painel do Supabase (Table Editor). Para mudar a situação de um relato, edite a coluna `situacao`. Ao divulgar resultados, use sempre dados agrupados por bairro, sem identificar ninguém, como diz a política de privacidade.

### Recriar o banco em outro projeto

1. No SQL Editor do Supabase, rode os arquivos de `supabase/migrations/` em ordem.
2. Publique a Edge Function `supabase/functions/excluir-conta` (pelo painel, em Edge Functions, ou com `supabase functions deploy excluir-conta`), com *Verify JWT* ligado.
3. Troque `url` e `chave` em `js/config.js` e o endereço do `connect-src` na CSP do `<head>` de `perfil.html` e `suporte.html`.

### Configurações que só podem ser feitas no painel do Supabase

Faça antes de divulgar o site:

1. Authentication > Sign In / Providers > Email
   - O projeto novo vem com *Confirm email* ligado, e o serviço de e-mail padrão do Supabase só entrega para os e-mails da equipe do projeto (e poucos por hora). Escolha uma opção:
     - desligar *Confirm email*, para a pessoa entrar logo depois de criar a conta; ou
     - manter ligado e configurar um SMTP próprio (Brevo, Resend, SendGrid…) em Authentication > Emails > SMTP Settings. O SMTP também é necessário para o Esqueci minha senha chegar a qualquer pessoa.
   - *Minimum password length*: 8, com letras e números.
   - Deixe *Allow anonymous sign-ins* desligado (o banco já recusa contas anônimas, mas não há motivo para ligar).
   - Com *Confirm email* ligado, o cadastro também não revela quais e-mails já têm conta. Desligado, o próprio Supabase avisa "já cadastrado".
2. Authentication > URL Configuration: em *Site URL* e em *Redirect URLs*, coloque o endereço do site publicado e o da página Perfil, por exemplo `https://SEU-USUARIO.github.io/Coleta_Recife/` e `https://SEU-USUARIO.github.io/Coleta_Recife/perfil.html`. Os links de confirmação e de senha nova voltam para `perfil.html`. Apague endereços que não usa (como `localhost:3000`).
3. Authentication > Rate Limits: mantenha os limites ligados.
4. Authentication > Attack Protection: ative o CAPTCHA (Cloudflare Turnstile ou hCaptcha) se o site começar a receber cadastros falsos, e a proteção contra senhas vazadas, se o plano tiver.
5. Project Settings > API Keys: nunca copie a chave secreta para o site. Se ela parar em algum arquivo ou commit, gere uma nova.
6. Edge Functions > Secrets: crie `ORIGENS_PERMITIDAS` com o endereço do site, sem a pasta (por exemplo `https://SEU-USUARIO.github.io`). Assim a função `excluir-conta` só responde a pedidos vindos do site. Sem esse segredo ela aceita qualquer origem, mas continua exigindo o login e a senha recente.

## Login (no estilo do site Ritmo)

- Entrar, Criar conta, Esqueci minha senha e Crie uma senha nova ficam na página Perfil, em abas que funcionam com mouse, toque e teclado (setas, Home e End).
- Criar conta pede nome, e-mail, senha, a confirmação da senha e o aceite da política. Sem o aceite, o próprio banco recusa o cadastro. O site não pede número de celular.
- Repita a senha: os dois campos têm o botão do olho para mostrar o que foi digitado. Enquanto a pessoa digita, aparece "As senhas são iguais" ou "As senhas ainda estão diferentes", e o cadastro só segue com as duas iguais.
- Medidor de força da senha: fraca, moderada ou forte, com critérios marcados e uma dica. Senha fraca não é aceita. Regras em `avaliarSenha()` (`js/perfil.js`).
- Limite de tentativas: depois de 5 senhas erradas, o site pede uma espera de 30 s, que dobra a cada novo bloqueio e não zera ao recarregar. Vale para entrar, mudar a senha e excluir a conta. Essa espera fica no navegador e serve para quem usa o site; quem chama a API direto não passa por ela. A proteção que vale contra robôs é a do próprio Supabase Auth (Rate Limits e CAPTCHA, no painel).
- Criar conta não revela se um e-mail já está cadastrado: com *Confirm email* ligado, a resposta na tela é a mesma para e-mail novo e repetido.
- Esqueci minha senha: a resposta é a mesma exista ou não a conta (ninguém descobre e-mails cadastrados), com espera de 60 s entre pedidos. O link volta para `perfil.html`, precisa ser aberto no mesmo navegador do pedido (fluxo PKCE) e só serve para criar a senha nova. Depois de salvar, a conta sai de todos os aparelhos.
- Mudar senha: fica recolhido até a pessoa tocar no botão. Pede a senha atual; depois da troca, a conta sai dos outros aparelhos.
- Excluir conta: também recolhido. Pede a senha e uma confirmação. A Edge Function `excluir-conta` confere no servidor que a senha foi digitada há menos de 10 minutos e apaga a conta, os relatos e as mensagens.
- Sair da conta é o último item da página. Encerra a sessão neste aparelho e limpa a tela e os formulários. Se a sessão terminar em outra aba, a tela também é limpa.

## Segurança

| Cuidado | Como está no projeto |
| --- | --- |
| Senhas | Ficam só no Supabase Auth, com hash. Nenhuma tabela tem coluna de senha. |
| RLS em todas as tabelas | Cada pessoa só lê, cria e apaga o que é dela (`(select auth.uid()) = id_usuario`). Visitantes sem login não têm nenhuma permissão. |
| Permissões mínimas | Só as colunas editáveis podem ser alteradas; `id`, `id_usuario`, `situacao` e `criado_em` ficam travados. Sem `TRUNCATE` nem `DELETE` em `usuario`. |
| Negar por padrão | Tabelas, sequências e funções novas nascem sem acesso para visitantes e usuários. |
| Validação no banco | Tamanhos, formato do e-mail, listas de valores, datas e recusa de `<` `>` e caracteres de controle. |
| Limites contra abuso | Até 10 relatos por dia e 300 no total por conta; até 5 mensagens de suporte por dia. A contagem roda com uma trava por conta (`pg_advisory_xact_lock`), então vários envios ao mesmo tempo não furam o limite. |
| Contas anônimas | Políticas `RESTRICTIVE` em todas as tabelas recusam tokens com `is_anonymous`, mesmo que o login anônimo seja ligado por engano no painel. |
| Funções do banco | `search_path` fixo e nenhuma chamável pela API. |
| Exclusão de conta | Pela API administrativa do Auth, numa Edge Function. A chave secreta fica só no servidor. Exige senha recente (claim `amr`), então um token roubado não apaga a conta. |
| Sessão | Confirmada no servidor com `auth.getUser()` antes de mostrar o Perfil. Fluxo PKCE; tokens colados no endereço (`#access_token=`) são apagados antes de qualquer script ler. |
| XSS | Texto vindo do banco entra na tela só por `textContent`. A janela da política é montada a partir de `privacidade.html`, do próprio site, e passa por um filtro que tira scripts, iframes, formulários, atributos `on*`/`style` e links `javascript:`. A CSP bloqueia scripts e estilos embutidos. |
| Mapa da coleta | Sem iframe: o mapa roda no próprio site (Leaflet em `vendor/`). O que vem da Prefeitura e do OpenStreetMap entra na tela só como texto. O endereço digitado só vai para os serviços ao tocar em Buscar, e nada carrega antes de Mostrar o mapa. |
| CSP | `<meta http-equiv="Content-Security-Policy">` em cada página: tudo começa proibido e só o necessário é liberado (scripts, estilos e fontes do próprio site; conexão com o Supabase só em Perfil e Suporte; em Quem somos, só com os serviços do mapa e imagens das ruas do OpenStreetMap; nenhum iframe em página nenhuma). |
| Clickjacking | `js/protecao.js` esconde a página se ela for aberta dentro de um iframe de outro site. |
| Chave do Supabase | O site recusa chaves secretas (`chavePublica()` em `js/conta.js`). |
| Origem da Edge Function | Com o segredo `ORIGENS_PERMITIDAS`, a `excluir-conta` só responde ao endereço do site e recusa os outros (403). |
| Repositório público | `.gitignore` deixa de fora `.env`, chaves (`*.pem`, `*.key`), `node_modules/`, `dist/` e pastas locais do Supabase. Nenhuma senha ou chave secreta no código. `SECURITY.md` explica como avisar sobre falhas em particular. |
| Workflows do GitHub | Actions presas pelo commit (não pela tag, que pode ser trocada), permissões zeradas por padrão e liberadas por etapa, checkout sem guardar o token, instalação com `npm ci --ignore-scripts` e build barrado se houver falha conhecida (moderada ou maior) nas dependências do site. Conferido com o `zizmor` sem avisos. |
| Dependências | Versões exatas e `package-lock.json` no repositório. O `overrides` do `package.json` força versões corrigidas do `zod` e do `minimatch`, que vinham com falha por dentro do `javascript-obfuscator`. `npm audit`: 0 vulnerabilidades. |
| Avisos automáticos | CodeQL analisa o JavaScript e os workflows a cada push, pull request e toda semana; Dependabot propõe atualizações de npm e das actions, esperando 7 dias depois de cada versão nova sair. |

### Testes feitos

- Banco de dados (Supabase real, 22 testes em transação desfeita): cadastro sem aceite recusado; um usuário não vê nem altera dados de outro; trocar `id`, e-mail ou `situacao` bloqueado; HTML nos campos recusado; data futura recusada; limite de relatos e de mensagens; visitante sem login bloqueado em todas as tabelas; exclusão em cascata. O Security Advisor do Supabase não aponta nenhum problema.
- Revisão de segurança (27/11/2026): regras do banco conferidas no projeto real só com consultas de leitura, Security e Performance Advisor sem avisos, Edge Function publicada igual à do repositório, biblioteca `supabase-js` sem vulnerabilidade conhecida na versão usada e hash SRI conferido.
- Revisão para o repositório público (01/12/2026): busca por chaves e senhas em todos os arquivos (só a chave pública e o hash SRI, que podem ficar), `npm audit` zerado, workflows conferidos com `zizmor` no modo mais rigoroso, ESLint com `eslint-plugin-security` e `eslint-plugin-no-unsanitized` sem nenhum uso de `innerHTML`, `eval` ou parecidos, nenhum link `target="_blank"` sem `noopener` nem script de fora, Security e Performance Advisor sem avisos e a Edge Function com a trava de origem testada localmente e publicada igual à do repositório.
- Navegação do celular (139 testes, em 390 × 664 e 412 × 780): ordem da barra, círculo do mapa centralizado e elevado, lupa e perfil no topo, destaques do Perfil e do Mapa, Quem somos sem o mapa no celular, links antigos e busca levando a `mapa.html`, aviso de cookies acima do círculo, foco visível, páginas sem rolagem e nada aparecendo no computador, no tablet e no celular deitado.
- Termos e checklist jurídico (42 testes): página dos termos, link no rodapé de todas as páginas, janelas dos termos e da política, busca, aceite no cadastro sem marcar a caixa ao abrir o link, pontos da LGPD na política, aviso no Fale com a equipe e celular sem rolagem.
- Mapa (34 testes, num Chromium com WebGL desligado): nada de fora antes do clique, mapa desenhado sem WebGL, busca pela Prefeitura e, se ela falhar, pelo Nominatim (só no Recife), toque no mapa, minha localização, endereço não achado, frequências traduzidas, dados hostis mostrados só como texto, botões de 48 px e a tela sem rolagem em 390×664 e 412×780.
- Segurança do front-end (Chromium, 11 testes): conteúdo perigoso na janela da política é limpo e não roda; mapa sem iframe e com conexões só aos serviços dele; endereços com código no `#` não executam nada; token no endereço é apagado; CSP sem `unsafe-inline`/`unsafe-eval` em todas as páginas.
- Site (Chromium, 60 testes com Supabase simulado, na versão de desenvolvimento e no `dist/`): Fale com a equipe fechado até o clique, Repita a senha com aviso ao vivo e olho nos dois campos, cadastro e Seus dados sem celular, skeleton aparecendo e sumindo na hora certa, cadastro que não revela e-mails já usados, medidor de senha, aceite, relato, XSS vindo do banco, apagar relato, seus dados, ordem das telas do Perfil, Mudar senha e Excluir conta recolhidos, Sair por último, paginação dos relatos, limite de tentativas (inclusive depois de recarregar), esqueci minha senha e link de recuperação, excluir conta, token no endereço, chave secreta recusada, suporte, barra de abas do celular e página sem rolagem. Nenhum erro de JavaScript ou de CSP.
- Lista de bairros (29 testes, celular e computador): abre para baixo, altura limitada, começa com 20 e carrega mais ao rolar até os 94, filtro sem acento, setas, Enter, Esc, toque e bairro fora da lista.
- App (25 testes): manifesto e ícones, service worker ativo, Chrome considera instalável, cache só com arquivos do site e sem dados de conta, páginas visitadas abrindo sem internet, Instalar o app em Conta acima de Mudar senha (Android, computador e passos no iPhone), versão do sistema igual à do `package.json` e tela Conta sem rolagem em 390×664.
- Altura do app (26 testes, em 5 tamanhos de celular): CSS sem `dvh`/`lvh`, a barra de baixo inteira na tela em todas as páginas antes e depois de tocar nas abas e nos itens da barra, janela da busca do topo ao fim da tela e aviso de cookies logo acima do círculo do mapa. Com o aviso de cookies fechado, as telas saíram idênticas pixel a pixel às da versão anterior.
- Atualização do app (3 testes, servidor com o mesmo cache de 10 minutos do GitHub Pages): publicando com o app aberto, o cache novo guarda o estilo novo e a página seguinte já usa ele.
- Cookies (34 testes): aviso na primeira visita, por cima da página e acima da barra de abas, Ver a política abrindo a seção certa, Entendi lembrado, nenhum cookie gravado, visitante com só o registro do aviso no navegador e mapa externo só no clique.
- Trilha: link e página atual com o mesmo centro vertical e centralizados em todas as páginas.
- Bloqueios de produção (22 testes no `dist/`): clique direito, Ctrl+U, Ctrl+S, F12 e atalhos do DevTools bloqueados; Tab, Enter, Espaço, Esc, setas e Ctrl+C livres; campos e contatos selecionáveis; trava do DevTools só depois da primeira interação, pausando a página com depurador aberto e sem afetar quem navega.
- Celular: em 390×664 e 412×780, a página não rola e todas as telas cabem no visor, inclusive as do Perfil com login, com alvos de 48 px e texto de 16 px.
- Layout: sem rolagem lateral de 320 px a 1920 px; HTML validado com `html-validate`; axe sem problemas além do logotipo.

## Acessibilidade e desempenho

- Navegação por teclado com foco visível, link "Pular para o conteúdo", abas com setas, janelas (`<dialog>`) que prendem o foco e fecham com Esc.
- As telas do celular têm nomes e estado (`aria-current`) para leitores de tela; o foco que cai numa tela escondida leva até ela.
- Contraste conferido: textos longos ficam em painéis claros; sobre o verde, só textos grandes ou em negrito.
- Respeita "reduzir movimento" do aparelho.
- Imagens em WebP com tamanho definido (sem pulos na tela) e fonte própria com `font-display: swap`. Nenhum script, fonte ou plugin de fora: tudo é servido pelo próprio site.
- Carregamento sob demanda (lazy loading):
  - as imagens dos cartões só baixam quando chegam perto da tela (também quando a tela do celular passa para o lado);
  - o ícone da janela de instalação usa `loading="lazy"`;
  - o mapa (Leaflet, ruas e áreas de coleta) só carrega ao tocar em Mostrar o mapa, e as ruas só nos pedaços que aparecem;
  - no Suporte, a biblioteca do Supabase, o React do esqueleto e o código da conta (cerca de 100 KB compactados) só baixam quando a pessoa abre "Escrever para a equipe". Quem só lê as dúvidas baixa 75 KB no total.
- A imagem principal do Início não é carregada sob demanda de propósito: ela aparece logo na abertura e é pré-carregada com prioridade alta.
- Lighthouse no celular, com compactação (02/12/2026): 100 de desempenho em Início, Suporte, Perfil, Mapa e Blog. No Suporte, o LCP caiu de 2,2 s para 1,5 s e o tempo de bloqueio de 40 ms para 0 depois do carregamento sob demanda. Sem compactação no servidor o Perfil cai para 84, por isso ela importa.

## Onde editar

- Cores e fontes: tokens em `:root`, no topo de `css/style.css` (verde `#3B9759`, verde escuro `#3c7b51`, verde vivo `#0FC94D`, azul petróleo `#013E5A` e `#02557c`, claro `#F8F9FA`).
- Menu, barra de abas do celular e rodapé: repetidos em cada página HTML. Ao mudar um item, mude em todas.
- Busca: a lista do que pode ser encontrado é o `INDICE` em `js/site.js`. Ao criar um artigo ou uma dúvida, inclua uma linha lá.
- Telas do celular: cada `<section class="tela">` dentro de um bloco `data-telas` vira uma tela, e o link correspondente em `.telas-nav` vira a aba.
- Tipos de problema e situações dos relatos: `TIPOS_PONTO` e `SITUACOES` em `js/perfil.js`. Os valores precisam ser os mesmos das regras do banco em `supabase/migrations/`.
- Artigos do blog: cada artigo é um `<article class="painel artigo">` em `blog.html`, com um cartão na lista do topo.
- Política de privacidade e termos de uso: edite `privacidade.html` e `termos.html` (e a data no topo de cada um). As janelas do site leem o texto de lá.
- Mapa: `js/mapa.js` tem os endereços dos serviços (camada de setores de coleta, localizador da Prefeitura, Nominatim e ruas do OpenStreetMap) e a tradução das frequências. Se trocar algum serviço, atualize também o `connect-src` e o `img-src` da CSP em `quemsomos.html`.
- Bairros: a lista está no `<script type="application/json" id="bairros-recife">` de `perfil.html`.
- Ícone do app: os arquivos de `imagens/app/` e o `manifest.webmanifest`. Ao trocar o ícone, gere de novo as versões de 192, 512, maskable e iPhone.
- Skeleton loader: edite `src/skeleton.jsx` e rode `npm run esqueleto`. Os estilos estão em `css/style.css` (classes `.esq-*`).

## Créditos

- Dados da coleta: Prefeitura do Recife, programa Recife Limpa (Emlurb), camada "Setores de coleta de resíduos" do NGEO/SEPLAN, na plataforma ArcGIS.
- Mapa de ruas e busca de endereço reserva: © colaboradores do OpenStreetMap (ODbL).
- Leaflet: Volodymyr Agafonkin e colaboradores, licença BSD-2 (`vendor/leaflet-LICENSE.txt`).
- Fonte Nunito: The Nunito Project Authors, licença SIL Open Font License 1.1 (`fontes/OFL-Nunito.txt`).
- `supabase-js`: Supabase, licença MIT.
- React 18.3.1: Meta Platforms, licença MIT.
