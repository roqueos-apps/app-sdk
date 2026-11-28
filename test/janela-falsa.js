// Uma janela de navegador mínima para os testes do sistema de desenvolvimento,
// com um DOM de brinquedo que só sabe o que a janela falsa usa: criar elemento,
// pendurar filho, classe, estilo, atributo e evento. `storageQuebrado` imita o
// Safari em modo privado, que lança no getItem.

function elemento(tag) {
  const ouvintes = {}
  const classes = new Set()
  const el = {
    tagName: tag.toUpperCase(),
    filhos: [],
    style: {
      propriedades: {},
      setProperty(k, v) {
        el.style.propriedades[k] = String(v)
      },
      getPropertyValue: (k) => el.style.propriedades[k] ?? '',
    },
    dataset: {},
    checked: false,
    atributos: {},
    textContent: '',
    value: '',
    className: '',
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, ligar = !classes.has(c)) => (ligar ? classes.add(c) : classes.delete(c), ligar),
      contains: (c) => classes.has(c) || el.className.split(' ').includes(c),
    },
    insertBefore(filho, antes) {
      const i = el.filhos.indexOf(antes)
      el.filhos.splice(i < 0 ? el.filhos.length : i, 0, filho)
      return filho
    },
    appendChild(filho) {
      el.filhos.push(filho)
      return filho
    },
    append(...filhos) {
      el.filhos.push(...filhos)
    },
    setAttribute(k, v) {
      el.atributos[k] = String(v)
    },
    addEventListener: (ev, fn) => (ouvintes[ev] ??= []).push(fn),
    emitir(ev) {
      for (const fn of ouvintes[ev] ?? []) fn({ target: el })
    },
  }
  return el
}

export function janelaFalsa({
  language = 'pt-BR',
  storageQuebrado = false,
  dados = new Map(),
  href = 'http://localhost:5173/',
  midias = {},
} = {}) {
  const ouvintes = {}
  const consultas = {}
  const quebra = () => {
    throw new Error('SecurityError')
  }
  const storage = storageQuebrado
    ? { getItem: quebra, setItem: quebra, removeItem: quebra }
    : {
        getItem: (k) => (dados.has(k) ? dados.get(k) : null),
        setItem: (k, v) => dados.set(k, String(v)),
        removeItem: (k) => dados.delete(k),
      }
  const document = {
    head: elemento('head'),
    body: elemento('body'),
    documentElement: Object.assign(elemento('html'), { lang: '', dir: '' }),
    createElement: elemento,
  }
  return {
    dados,
    document,
    navigator: { language },
    location: { href },
    // `midias` liga uma consulta de mídia: { '(max-width: 768px)': true }. Trocar depois
    // com `mudarMidia(consulta, valor)` avisa quem escuta, como o navegador.
    matchMedia(q) {
      const lista = { matches: Boolean(midias[q]), ouvintes: [] }
      lista.addEventListener = (ev, fn) => ev === 'change' && lista.ouvintes.push(fn)
      ;(consultas[q] ??= []).push(lista)
      return lista
    },
    mudarMidia(q, valor) {
      midias[q] = valor
      for (const lista of consultas[q] ?? []) {
        lista.matches = Boolean(valor)
        for (const fn of lista.ouvintes) fn({ matches: lista.matches })
      }
    },
    localStorage: storage,
    addEventListener: (ev, fn) => (ouvintes[ev] ??= []).push(fn),
    emitir(ev, evento) {
      for (const fn of ouvintes[ev] ?? []) fn(evento)
    },
  }
}
