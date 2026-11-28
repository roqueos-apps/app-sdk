// O ACCENT DO APP NA JANELA FALSA (0.4.0).
//
// A janela do RoqueOS pinta o app com a `cor` do app.json: publica a cor e duas versões
// dela nas variáveis `--ros-app-accent-*`, e o app herda. Aqui é a mesma conta, para o
// `yarn dev` mostrar o item ativo do menu e o botão de destaque na cor que o RoqueOS vai
// mostrar, e com o contraste que ele vai ter:
//   - `text`: a cor clareada até 4,5:1 sobre o vidro escuro, contra o pior fundo em que
//     ela aparece (a própria cor a 24% sobre o vidro); no tema claro, escurecida até 4,5:1
//     sobre a superfície clara;
//   - `fill`: a cor escurecida até o texto branco por cima dar 4,5:1.
// Cor quase branca, quase preta ou cinza não vira accent: fica o do tema, como no RoqueOS.

const SUPERFICIE = { r: 30, g: 30, b: 30 }
const SUPERFICIE_CLARA = { r: 240, g: 240, b: 243 }
const BRANCO = { r: 255, g: 255, b: 255 }
const PRETO = { r: 0, g: 0, b: 0 }

const lerHex = (cor) => {
  let hex = String(cor ?? '').replace('#', '')
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('')
  const num = Number.parseInt(hex, 16)
  if (hex.length !== 6 || Number.isNaN(num)) return null
  return { r: (num >> 16) & 0xff, g: (num >> 8) & 0xff, b: num & 0xff }
}

const luminancia = ({ r, g, b }) => {
  const canal = (v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
}

/** Contraste WCAG entre duas cores { r, g, b }. */
export const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const mistura = (a, b, t) => ({
  r: Math.round(a.r + (b.r - a.r) * t),
  g: Math.round(a.g + (b.g - a.g) * t),
  b: Math.round(a.b + (b.b - a.b) * t),
})

// A cor como TEXTO: andar em direção a `alvo` até dar 4,5:1 sobre `fundo`.
const textoLegivel = (base, alvo, fundo) => {
  let cor = base
  for (let passo = 0.05; contraste(cor, fundo) < 4.5 && passo <= 1; passo += 0.05) {
    cor = mistura(base, alvo, passo)
  }
  return cor
}

// A cor como FUNDO CHEIO: escurecer até o branco por cima dar 4,5:1.
const fundoParaBranco = (base) => {
  let cor = base
  for (let passo = 0.05; contraste(BRANCO, cor) < 4.5 && passo <= 1; passo += 0.05) {
    cor = mistura(base, PRETO, passo)
  }
  return cor
}

const tripla = ({ r, g, b }) => `${r}, ${g}, ${b}`

/**
 * As variáveis do accent do app para a moldura, ou {} quando a cor não vira accent.
 * @param {string} cor o `cor` do app.json
 * @param {{ claro?: boolean }} [opcoes] o tema é o claro
 */
export function variaveisDoAccent(cor, { claro = false } = {}) {
  const rgb = lerHex(cor)
  if (!rgb) return {}
  const lum = luminancia(rgb)
  const croma = Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b)
  if (lum > 0.82 || lum < 0.03 || croma < 24) return {}
  const fundo = mistura(claro ? SUPERFICIE_CLARA : SUPERFICIE, rgb, 0.24)
  const texto = textoLegivel(rgb, claro ? PRETO : BRANCO, fundo)
  const cheio = fundoParaBranco(rgb)
  return {
    '--ros-app-accent-rgb': tripla(rgb),
    '--ros-app-accent-text-rgb': tripla(texto),
    '--ros-app-accent-fill-rgb': tripla(cheio),
  }
}
