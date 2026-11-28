// A CASCA DE APP: os números que o RoqueOS e o kit de interface dividem (0.4.0).
//
// A casca é o menu da esquerda de um app com navegação, que a pessoa deixa aberto (com a
// largura que quiser), recolhe num trilho de ícones ou esconde, e que no celular vira um
// cabeçalho com gaveta. No RoqueOS ela é a `ROSAppShell`; num app de fora, a peça do
// `@roqueos-apps/ui`. Os dois lados leem daqui o que precisa ser igual, e o RoqueOS tem
// um teste que reprova quando a casca dele se afasta destes números
// (`tests/unit/architecture/casca-e-temas-do-sdk.spec.js`, desde que ele pina a 0.4.0).
//
// Persistência: o app guarda a escolha pelo `armazenamento`, na chave CHAVE_DA_CASCA,
// em JSON `{ "modo": "trilho", "largura": 260 }`. A largura lida volta presa aos limites
// do app, e o modo fora da lista volta ao padrão: a chave gravada por outra versão não
// abre um menu de 2000px.
//
// Dentro do RoqueOS a casca guarda em duas preferências (`<base>-modo` e
// `<base>-sidebar-width`). O app que sai do núcleo e já tinha casca lá dentro traz as duas
// para esta chave uma vez, pelas `CHAVES_ANTIGAS` do sistema do RoqueOS, como as Notas
// trouxeram as preferências delas: ninguém perde o menu que tinha.

/** Os três estados do menu no desktop. */
export const MODOS_DA_CASCA = Object.freeze(['aberto', 'trilho', 'escondido'])

/** A largura do trilho de ícones, em px. */
export const LARGURA_DO_TRILHO = 64

/**
 * A casca fica compacta (cabeçalho e gaveta, como no celular) quando a raiz dela tem menos
 * que isto, mesmo na mesa: é a janela estreita.
 */
export const CASCA_COMPACTA_ABAIXO = 560

/** Quando o conteúdo ficaria com menos que isto ao lado do menu aberto, o menu vira trilho sozinho, sem gravar. */
export const CONTEUDO_MINIMO_DA_CASCA = 480

/** O passo do divisor pelas setas do teclado, em px. */
export const PASSO_DO_DIVISOR = 16

/**
 * O atalho que alterna o menu: Cmd+B no Mac, Ctrl+B nos outros. Igual em todo app, de
 * dentro ou de fora, para a mão não precisar saber de quem é a janela. O `rotulo` é do
 * app, no idioma de quem usa.
 */
export const ATALHO_DA_CASCA = Object.freeze({ tecla: 'b', mod: true, shift: false, alt: false })

/** A chave do `armazenamento` onde o app guarda a casca. */
export const CHAVE_DA_CASCA = 'casca'

/**
 * Lê o que o app guardou da casca, sem confiar no texto.
 * @param {string | null} texto o que `armazenamento.ler(CHAVE_DA_CASCA)` devolveu
 * @param {{ limites: [number, number], modoPadrao?: string, larguraPadrao?: number }} opcoes
 * @returns {{ modo: string, largura: number }}
 */
export function lerCasca(texto, { limites, modoPadrao = 'aberto', larguraPadrao = 240 }) {
  const [minimo, maximo] = limites
  const prender = (n) => Math.min(maximo, Math.max(minimo, Math.round(n)))
  let guardado = {}
  try {
    guardado = JSON.parse(texto ?? '{}') ?? {}
  } catch {
    guardado = {}
  }
  const modo = MODOS_DA_CASCA.includes(guardado.modo)
    ? guardado.modo
    : MODOS_DA_CASCA.includes(modoPadrao)
      ? modoPadrao
      : 'aberto'
  const largura =
    typeof guardado.largura === 'number' &&
    Number.isFinite(guardado.largura) &&
    guardado.largura > 0
      ? prender(guardado.largura)
      : prender(larguraPadrao)
  return { modo, largura }
}

/** O texto a gravar no `armazenamento`. */
export const gravarCasca = ({ modo, largura }) => JSON.stringify({ modo, largura })
