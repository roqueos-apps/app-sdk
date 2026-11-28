// AS VARIÁVEIS CSS DO SISTEMA QUE UM APP PODE USAR.
//
// Um app de primeira parte roda no mesmo documento do RoqueOS, então enxerga as
// custom properties do `:root` do sistema (`var(--ros-...)`). Isso é dependência
// de verdade, só que invisível: `var()` não é import, e nenhum grafo de build a
// vê. Se o RoqueOS renomeia uma variável, o app perde a cor em silêncio; se o
// app copia o valor para não depender, ele deixa de acompanhar o tema claro e
// escuro.
//
// Então a dependência vira contrato, com os dois lados travados:
//   - aqui, o `app check` reprova `var(--ros-...)` fora desta lista no código e
//     no estilo do app;
//   - no RoqueOS, um teste reprova quando alguma destas deixa de existir no
//     `:root` do tema.
//
// A lista nasce com o que tem uso (as seis da Calculadora) e cresce com o kit
// de interface. Variável nova aqui é mudança menor; tirar uma é quebra.
//
// O prefixo `--ros-` é do sistema. A variável que é do app usa outro prefixo
// (`--calc-fundo`), e o `app check` reprova o app que declara `--ros-*`: no mesmo
// documento, uma declaração no lugar errado repinta o desktop inteiro.

export const VARIAVEIS_DO_SISTEMA = Object.freeze([
  // Componentes de cor em "r, g, b", para `rgba(var(--ros-white-rgb), .4)`: o alpha
  // continua do app, a cor é do sistema.
  '--ros-white-rgb',
  '--ros-black-rgb',
  // A borda discreta do tema, que já leva o alpha e muda com o tema claro.
  '--ros-border-dim',
  // O texto principal do tema (claro no escuro, escuro no claro).
  '--ros-text-100',
  // As sombras do tema, com o alpha já dentro: 30% e 50%.
  '--ros-shadow-30',
  '--ros-shadow-50',
  // 0.2.0, com o kit de interface (`@roqueos-apps/ui`): as bases do tema em "r, g, b", que
  // são o que um tema do RoqueOS redefine (`temas.scss`). Com elas o kit compõe qualquer
  // degrau (`rgba(var(--ros-fill-rgb), .08)`) e acompanha o tema, em vez de copiar os
  // quarenta degraus nomeados (`--ros-fill-08`, `--ros-text-70`) que o sistema deriva delas.
  '--ros-text-rgb',
  '--ros-fill-rgb',
  '--ros-line-rgb',
  '--ros-scrim-rgb',
  '--ros-shadow-rgb',
  // A superfície do tema (janela, folha, cartão), para o painel opaco do kit.
  '--ros-surface-0-rgb',
  // O vermelho de ação destrutiva, que um tema pode mudar.
  '--ros-danger-rgb',

  // 0.4.0, para a casca de app (menu da esquerda, trilho, gaveta) sair igual dos dois lados.
  // Todas já existiam no `:root` do RoqueOS; entrar aqui só torna a dependência contrato.
  //
  // O accent da janela. A janela do RoqueOS publica a cor do app nestas três (ROSWindow), e
  // o app herda: o item ativo do menu, o anel de foco e o botão de destaque saem na cor do
  // app em qualquer tema, sem o app cravar um hex. `fill` é a versão que leva texto branco
  // por cima (4,5:1), `text` a que serve de texto sobre o vidro, e `on-accent` o texto que
  // vai em cima do accent puro.
  '--ros-app-accent-rgb',
  '--ros-app-accent-text-rgb',
  '--ros-app-accent-fill-rgb',
  '--ros-on-accent-rgb',
  // As bordas e o hover do tema. Não se derivam das bases: o hover é fill .15 no padrão e
  // .08 no Oceano, e um kit que compõe o degrau por conta própria erra em dois temas.
  '--ros-hover-bg',
  '--ros-border-muted',
  '--ros-border-subtle',
  '--ros-divider',
  // As superfícies: o fundo do menu, do cabeçalho do celular, da gaveta e do painel opaco.
  // O vidro da gaveta do RoqueOS (`--ros-drawer-bg-*`) fica fora de propósito: no `:root`
  // ele é escuro em todo tema, e é a ROSDrawer quem troca no claro. Um app que lesse dali
  // pintaria a gaveta escura no tema claro; a gaveta do kit se faz com a superfície 1.
  '--ros-surface-0',
  '--ros-surface-1-rgb',
  '--ros-bg-dark',
  // Os tons de estado: o botão de perigo com texto branco (4,8:1), o texto vermelho sobre a
  // própria tinta, e o âmbar, o verde e o azul do selo e da contagem.
  '--ros-danger-strong-rgb',
  '--ros-danger-text-rgb',
  '--ros-on-danger-rgb',
  '--ros-warning-rgb',
  '--ros-success-rgb',
  '--ros-info-rgb',
  // A escala de raio (4, 8, 12, 18, 24 e a pílula), no lugar dos 10, 16 e 20 cravados.
  '--ros-radius-xs',
  '--ros-radius-sm',
  '--ros-radius-md',
  '--ros-radius-lg',
  '--ros-radius-xl',
  '--ros-radius-pill',
  // A escala de espaço, de 4 em 4.
  '--ros-space-1',
  '--ros-space-2',
  '--ros-space-3',
  '--ros-space-4',
  '--ros-space-5',
  '--ros-space-6',
  '--ros-space-7',
  '--ros-space-8',
  '--ros-space-10',
  '--ros-space-12',
  // A escala de texto e os dois pesos que a casca usa.
  '--ros-text-xs',
  '--ros-text-sm',
  '--ros-text-base',
  '--ros-text-md',
  '--ros-text-lg',
  '--ros-font-medium',
  '--ros-font-semibold',
  // O movimento. O perfil leve do RoqueOS encurta as durações e zera o desfoque por estas
  // variáveis: o app que as usa fica leve sozinho, sem receber nada por prop.
  '--ros-duration-fast',
  '--ros-duration-normal',
  '--ros-duration-slow',
  '--ros-duration-slower',
  '--ros-ease-default',
  '--ros-blur-lg',
  '--ros-blur-xl',
])

// AS VARIÁVEIS QUE VÊM DO AMBIENTE, E NÃO DO TEMA (0.4.0).
//
// A área segura do aparelho (o entalhe e a barra do iPhone) chega como
// `--safe-area-inset-*` pelo app nativo, e no navegador só existe o `env()`. Por isso elas
// ficam fora da lista de cima: o RoqueOS não promete que existem no `:root` (no navegador
// comum não existem), e o app que lê sem reserva fica com 0 no iPhone do navegador. O
// `app check` exige a forma `var(--safe-area-inset-bottom, env(safe-area-inset-bottom))`.
export const VARIAVEIS_COM_RESERVA_DO_AMBIENTE = Object.freeze([
  '--safe-area-inset-top',
  '--safe-area-inset-bottom',
  '--safe-area-inset-left',
  '--safe-area-inset-right',
])
