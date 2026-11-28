# Changelog

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e o projeto
usa [versionamento semântico](https://semver.org/lang/pt-BR/) sobre o contrato: capacidade
nova e opcional é versão menor, e acrescentar função a uma opcional também; tirar função ou
mudar a forma ou o sentido de uma capacidade é versão nova do contrato.

## [Não lançado]

## [0.4.0] - 2026-11-28

O que a casca de app precisa para sair igual dentro e fora do RoqueOS: o menu da esquerda
que abre, recolhe num trilho e esconde, e que no celular vira cabeçalho com gaveta. O
contrato continua o 1: um app 0.3.0 monta igual, e nenhum app quebra em runtime.

### Adicionado

- `tela`, opcional nova: `modo()` devolve `mesa` ou `celular`, `ponteiro()` devolve `fino`
  ou `grosso`, `areaSegura()` devolve `{ topo, base, inicio, fim }` em px, e `aoMudar(fn)`
  avisa a troca. Celular é decisão do RoqueOS, pela largura da tela (768), e não da janela:
  as Notas mediam a janela e os apps de dentro a tela, e os dois já divergiam.
- `atalhos`, opcional nova: `registrar({ tecla, mod, shift, alt, rotulo }, fn)` devolve
  `parar()`, e o atalho só dispara com a janela do app ativa; num campo de texto só passa o
  atalho com modificador e o Escape. A tecla que o RoqueOS usa é recusada com o código novo
  `atalho-do-sistema`, com qualquer Shift e Alt junto, porque o RoqueOS escuta sem olhar
  os dois: Cmd/Ctrl com as setas (encaixar a janela), com D (mostrar a mesa) e com Espaço (a
  busca), e o F4 com qualquer modificador (o Launchpad). A repetida volta `atalho-repetido`,
  e `reservados()` lista as do sistema. A tecla que chega com o modificador que não é o
  `mod` (o Ctrl no Mac) não dispara atalho puro, e com Alt a letra vem da tecla física
  (no Mac o Alt+S chega como "ß").
- Os números da casca, para o RoqueOS e o kit de interface lerem do mesmo lugar
  (`src/casca.js`): `MODOS_DA_CASCA` (`aberto`, `trilho`, `escondido`), `LARGURA_DO_TRILHO`
  (64), `CASCA_COMPACTA_ABAIXO` (560), `CONTEUDO_MINIMO_DA_CASCA` (480), `PASSO_DO_DIVISOR`
  (16), `ATALHO_DA_CASCA` (Cmd+B no Mac, Ctrl+B nos outros) e `CHAVE_DA_CASCA` (`casca`,
  no `armazenamento`, lida por `lerCasca` presa aos limites e gravada por `gravarCasca`).
- `VARIAVEIS_DO_SISTEMA` passa de 13 para 60: o accent da janela (`--ros-app-accent-*` e
  `--ros-on-accent-rgb`), as bordas e o hover do tema, as superfícies, os tons de estado, e
  as escalas de raio, espaço, texto, movimento e desfoque. Todas já existiam no `:root` do
  RoqueOS. Com o accent liberado, o app deixa de cravar a própria cor. O vidro da gaveta
  (`--ros-drawer-bg-*`) fica fora: no `:root` ele é escuro em todo tema.
- `VARIAVEIS_COM_RESERVA_DO_AMBIENTE`: as quatro `--safe-area-inset-*`, que vêm do app
  nativo e não do tema.
- A janela falsa do `yarn dev` ganha um seletor dos cinco temas do RoqueOS (as variáveis do
  contrato com os valores de cada tema, lidos do CSS compilado do RoqueOS, e o accent
  calculado do `cor` do app.json com o mesmo contraste da janela de verdade, escritos na
  moldura e no `<html>` para o que o app teleporta), a caixa **Celular** (marcada vence a tela
  de verdade; desmarcada volta a segui-la) e os parâmetros `?tema=`, `?celular=1` e
  `?area-segura=topo,base,inicio,fim`, que só vale no celular e vai também para as
  `--safe-area-inset-*` do `<html>`.
- O sistema falso ganha `tela: { mudar }`, `atalhos: { disparar, ativar }` e as opções
  `tela` e `ativa`. Atalho registrado e ouvinte da tela contam em `ouvintesVivos()`.

- Documentação no padrão da família (`docs/docs.json`): o principal em inglês em `docs/` (GETTING-STARTED,
  ARCHITECTURE, REFERENCE, OPERATIONS, WHEN-IT-BREAKS, GLOSSARY, EXTENDING, INTEGRATIONS,
  THREAT-MODEL, TESTING) e o par em português em `docs/pt-BR/`. O README passa a ser em inglês,
  com o par em `README.pt-BR.md`; o CONTRIBUTING também, com o par em `docs/pt-BR/CONTRIBUTING.md`.
  Nenhuma mudança de código nem de contrato.

### Mudado

- O `app check` reprova `var(--safe-area-inset-*)` sem o `env()` como reserva, e qualquer
  `--safe-area-*` fora das quatro. **Quebra o CI** do app que lê a área segura sem reserva
  (no runtime nada muda); o conserto é `var(--safe-area-inset-bottom, env(safe-area-inset-bottom))`.
- A mensagem de variável fora da lista aponta para `VARIAVEIS_DO_SISTEMA` em vez de listar
  as 60. O `app check` também reprova o app que declara `--safe-area-*`, que zeraria o
  valor do app nativo para o documento inteiro.

## [0.3.0] - 2026-09-28

O que a Lousa, a Câmera, a Captura de tela, os visualizadores e o Letreiro precisam para sair do
RoqueOS. O contrato continua o 1: um app 0.2.0 monta igual. A 0.2.0 e a 0.3.0 entraram na
`main` por merge, sem squash, e por isso os commits das duas tags estão nela.

### Adicionado

- `arquivos`: `listar(pasta, { tipos })` devolve `[{ ref, nome, tipo, tamanho, modificadoEm }]`,
  os mais novos primeiro; `ler(ref)` devolve o Blob; `abrirPasta(pasta)` mostra a pasta no
  Finder. As pastas `Imagens` e `Videos` entram na lista (identificadores sem acento; o nome
  que a pessoa vê é do sistema). Listar e abrir só a pasta declarada em `pastas` no app.json
  (`pasta-nao-declarada`); salvar continua livre em qualquer pasta da lista.
- A ref de arquivo é opaca: presa ao app e à sessão, sem caminho nem nome no texto. Ref
  fabricada, de outro app ou guardada de ontem rejeita com `ref-invalida`. `criarCofreDeRefs`
  é o cofre que os três sistemas usam.
- `salvar` devolve também `ref`, que lê o que acabou de ser salvo.
- `abertura`: o "abrir com" do Finder chega como `{ arquivo: { ref, nome, tipo } }` ao app que
  declara o tipo em `abre` no app.json, e esse arquivo o app lê mesmo sem ter declarado a
  pasta dele.
- `colecoes.abrir(nome).ler(id)`: um documento só, sem assinar a coleção (null quando não
  existe ou sem conta). Para documento grande que se abre um de cada vez, como o quadro da Lousa.
- `anexos`, opcional nova: `guardar(blob)` devolve `{ id }`, `ler(id)` devolve o Blob e
  `apagar(id)` tira. Bytes do app na conta da pessoa (a imagem colada no quadro da Lousa), por
  um id que dura entre sessões e aparelhos e que é do app e da conta. Nunca há URL durável no
  contrato. Sem conta rejeita; acima de 10 MB (`TAMANHO_MAXIMO_DE_ANEXO`), `grande-demais`.
  `gerarIdDeAnexo`, `conferirIdDeAnexo` e `conferirConteudoDeAnexo` para os três sistemas.
- `ia.abrirPainel` aceita `acoes`: até seis ações do app somadas às do catálogo do tipo,
  `{ id, rotulo, prompt, icone }`, com o rótulo já no idioma de quem usa. A Lousa agrupa um
  brainstorm em temas e tira dele as ações a fazer; sem isto, perderia as duas ao sair do
  RoqueOS. `MAXIMO_DE_ACOES_DE_IA`.
- `janela`, opcional nova: `telaCheia(true | false)` resolve com o estado real,
  `emTelaCheia()` e `aoMudarTelaCheia(fn)`. É o sistema quem faz a tela cheia, porque no RoqueOS
  ela escreve no `<html>`, o que um app não pode.
- `app.json` ganha `pastas` (com `arquivos`) e `abre` (padrões de tipo como `image/*`, com
  `abertura` e `arquivos`).
- `app check` reprova `listar('X')` ou `abrirPasta('X')` no `src/` sem `X` em `pastas`.
- Códigos de erro `pasta-nao-declarada`, `ref-invalida`, `nao-encontrado` e `grande-demais`.
- Sistema falso com `bancoDeAnexos` (`criarBancoDeAnexos`, para o mesmo app reaberto) e
  `anexos.guardados()`.
- Sistema falso com `pastas` e `telaCheiaPermitida`, `registro.pastasAbertas` e
  `registro.telaCheia`, `arquivos.semear`/`arquivos.guardados`, `abrirCom` e
  `telaCheia.sair`/`telaCheia.recusar`.
- Sistema de desenvolvimento: o que a sessão salvou aparece no `listar`; o app com `abre` ganha
  um "Abrir arquivo" na barra da janela falsa; a tela cheia estica a janela, e Esc sai.
- `bin/tag-na-main.mjs` e o workflow `tag`: tag de release só em commit que já está na `main`.
  A v0.2.0 reprovava nele enquanto o commit dela estava só no PR #4, e é por isso que a regra
  existe; com o PR #4 mergeado sem squash, ela passa.

### Mudado

- O texto do contrato diz que acrescentar função a uma opcional é versão menor.

### Corrigido

- O teste do `tag-na-main` herdava o `GIT_DIR` do hook de pre-push. Numa worktree, o `git init`
  e o `git commit` dele escreviam no clone de verdade (gravaram `core.bare = true` e andaram um
  branch). O repositório de teste e o `tagNaMain` com `cwd` explícito rodam o git sem as
  variáveis `GIT_*`, e um teste prova que o `GIT_DIR` de fora não é tocado.

## [0.2.0] - 2026-09-27

As quatro capacidades opcionais que as Notas precisam para sair do RoqueOS. O contrato
continua o 1: um app 0.1.0 monta igual.

### Adicionado

- `colecoes`: `abrir(nome)` com `observar`, `criar`, `atualizar` e `apagar` sobre documentos
  na conta da pessoa. O sistema carimba `criadoEm` e `atualizadoEm` em milissegundos e recusa
  o app que tenta gravar um deles; `atualizar` troca só os campos enviados, para dois donos
  escreverem no mesmo documento sem um apagar o outro; a lista segue a conta, e sem conta
  gravar rejeita. Só abre a coleção que está no mapa do sistema.
- `ia`: `abrirPainel({ ancora, tipo, contexto, aplicar, acento, titulo, aoFechar })` abre o
  painel de IA do sistema dentro de um elemento do app. Um painel por janela; o sistema fecha
  sozinho quando a janela desmonta.
- `arquivos`: `salvar({ nome, conteudo, tipo, pasta })` guarda nos Arquivos da pessoa, numa
  pasta da lista (`Documentos`), sem sobrescrever.
- `abertura`: `atual()` e `aoMudar(fn)`, o que quem abriu a janela mandou e o pedido novo
  com ela aberta.
- `avisar` aceita `titulo`.
- `ErroDoSistema` com `codigo`, que toda opcional devolve quando falha, em vez de fingir.
- `app.json` ganha `colecoes`, os nomes das coleções que o app abre (obrigatório com a
  capacidade `colecoes`), para o RoqueOS conferir o mapa no build.
- `app check` reprova a opcional usada no `src/` sem estar em `capacidades`.
- `VARIAVEIS_DO_SISTEMA` ganha as bases que um tema do RoqueOS redefine, para o kit de
  interface (`@roqueos-apps/ui`) acompanhar o tema: `--ros-text-rgb`, `--ros-fill-rgb`,
  `--ros-line-rgb`, `--ros-scrim-rgb`, `--ros-shadow-rgb`, `--ros-surface-0-rgb` e
  `--ros-danger-rgb`.
- Sistema falso com as quatro, e com `mudarAbertura`, `colecoes.semear`,
  `colecoes.guardado`, `ia.aplicar` e `ia.fechar` para o teste do app.

### Mudado

- O sistema de desenvolvimento entra numa conta local (`?convidado=1` volta ao convidado),
  guarda as coleções no `localStorage` do app, mostra onde o painel de IA abriria, transforma
  salvar em Arquivos em download e lê `?abertura=` da URL.

## [0.1.0] - 2026-09-27

### Adicionado

- `definirApp({ id, capacidades, montar })` e o `mount(el, sistema, { windowId, ativo })`, que
  confere o sistema antes de montar e recusa com a lista inteira do que falta.
- Contrato v1 com seis capacidades obrigatórias, vindas do `jogo-sdk`, que as prova em vinte
  jogos: `identidade`, `avisar`, `idioma`, `desempenho`, `metricas` e `armazenamento`.
- `validarManifesto` para o `app.json`: id permanente, camada (`primeira-parte` ou
  `comunidade`), nome e descrição nos idiomas da camada, ícone, cor, categoria (sem `system`),
  janela, capacidades, autor e licença. Campo desconhecido reprova.
- `VARIAVEIS_DO_SISTEMA`: as seis variáveis CSS do tema do RoqueOS que um app pode usar, as
  que a Calculadora usa (`--ros-white-rgb`, `--ros-black-rgb`, `--ros-border-dim`,
  `--ros-text-100`, `--ros-shadow-30`, `--ros-shadow-50`).
- Sistema de desenvolvimento com `montarNaJanelaFalsa` (tamanho do manifesto, nome no idioma,
  seletor dos dez idiomas, árabe em RTL, `?idioma=` na URL) e sistema falso para teste.
- `app check`: scripts de instalação, manifesto, textos nos idiomas, origem dos assets, sem
  Firebase, sem import de dentro do RoqueOS (JavaScript, `.vue` e SCSS, e o Quasar), e só as
  variáveis `--ros-*` do contrato, sem declarar nenhuma.
