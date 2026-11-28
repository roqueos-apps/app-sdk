// A CAPACIDADE `atalhos`: tecla de atalho do app sem brigar com a do sistema (0.4.0).
//
//   const parar = sistema.atalhos.registrar({ tecla: 's', mod: true, rotulo: 'Salvar' }, salvar)
//   sistema.atalhos.reservados()   // [{ combinacao: 'mod+d', tecla: 'd', mod: true, ... }]
//
// Por que o sistema, e não um `window.addEventListener('keydown')` do app: o app no
// mesmo documento escuta a página inteira, então o Ctrl+S dele salva mesmo com outra
// janela em foco, e o Ctrl+D que o sistema usa para mostrar a mesa chega aos dois. O
// sistema sabe qual janela está ativa e quais teclas são dele. O atalho registrado só
// dispara com a janela do app ativa, e a tecla do sistema é recusada na hora de
// registrar, com `atalho-do-sistema`, em vez de dar certo pela metade.
//
// `mod` é Ctrl no Windows e no Linux e Cmd no Mac, o mesmo `mod` do RoqueOS e do
// jogo-sdk. A tecla é a do `KeyboardEvent.key` em minúsculas (`s`, `escape`,
// `arrowleft`, `space` para o espaço). Num campo de texto, só passa o atalho com
// modificador e o Escape: digitar "s" numa busca não é atalho.

import { ErroDoSistema } from './erros.js'

/**
 * O que o RoqueOS já usa e um app não pode pegar. Muda só com o sistema.
 *
 * O sistema escuta essas teclas sem olhar Shift nem Alt (o encaixe da janela pega Cmd+Shift+←
 * do mesmo jeito que Cmd+←), então a reserva vale para toda variação com Shift e Alt. O F4
 * (o Launchpad) vale com qualquer modificador. A lista e o código do RoqueOS são conferidos
 * um contra o outro por um teste do RoqueOS (`casca-e-temas-do-sdk.spec.js`).
 */
export const ATALHOS_DO_SISTEMA = Object.freeze(
  [
    { tecla: 'arrowleft', mod: true, rotulo: 'encaixar a janela à esquerda' },
    { tecla: 'arrowright', mod: true, rotulo: 'encaixar a janela à direita' },
    { tecla: 'arrowup', mod: true, rotulo: 'maximizar a janela' },
    { tecla: 'arrowdown', mod: true, rotulo: 'restaurar a janela' },
    { tecla: 'd', mod: true, rotulo: 'mostrar a mesa' },
    { tecla: 'space', mod: true, rotulo: 'abrir a busca' },
    { tecla: 'f4', mod: false, rotulo: 'abrir o Launchpad', comQualquerMod: true },
  ].map((a) => Object.freeze({ shift: false, alt: false, comQualquerMod: false, ...a })),
)

/** A tecla pedida cai numa reservada? Shift e Alt não importam; o mod só não importa no F4. */
const reservadaPor = (reservados, { tecla, mod }) =>
  reservados.find((r) => r.tecla === tecla && (r.comQualquerMod || r.mod === mod)) ?? null

const MODIFICADORES = new Set(['control', 'meta', 'alt', 'shift'])

/** A forma de texto de um atalho, a mesma do `useShortcuts` do RoqueOS: `mod+alt+shift+s`. */
export function combinacaoDe({ tecla, mod = false, alt = false, shift = false }) {
  return [mod && 'mod', alt && 'alt', shift && 'shift', tecla].filter(Boolean).join('+')
}

/**
 * Confere e copia um atalho pedido pelo app.
 * @param {{ tecla: string, mod?: boolean, shift?: boolean, alt?: boolean, rotulo: string }} atalho
 */
export function conferirAtalho(atalho) {
  if (!atalho || typeof atalho !== 'object') {
    throw new ErroDoSistema('valor-invalido', 'registrar({ tecla, mod, shift, alt, rotulo }, fn)')
  }
  const { tecla, mod = false, shift = false, alt = false, rotulo } = atalho
  const problemas = []
  if (typeof tecla !== 'string' || !tecla || tecla !== tecla.toLowerCase().trim()) {
    problemas.push('tecla é o KeyboardEvent.key em minúsculas ("s", "escape", "arrowleft")')
  } else if (MODIFICADORES.has(tecla)) {
    problemas.push(`"${tecla}" sozinha não é atalho, é modificador`)
  }
  for (const [nome, valor] of Object.entries({ mod, shift, alt })) {
    if (typeof valor !== 'boolean') problemas.push(`${nome} é true ou false`)
  }
  if (typeof rotulo !== 'string' || !rotulo.trim()) {
    problemas.push('rotulo é o que o atalho faz, no idioma de quem usa (aparece na dica)')
  }
  if (problemas.length) throw new ErroDoSistema('valor-invalido', problemas.join('; '))
  return Object.freeze({ tecla, mod, shift, alt, rotulo: rotulo.trim() })
}

/**
 * Lê uma tecla do navegador na forma do contrato. `mac` diz se o `mod` é o Cmd.
 *
 * `outro` é o modificador principal que NÃO é o `mod` (o Ctrl no Mac, o Win nos outros). Ele
 * não faz parte de atalho nenhum, mas a tecla que chega com ele não é a tecla pura: no Mac o
 * Ctrl+D é do sistema, e não pode disparar o "d" do app.
 *
 * Com Alt, a letra vem do `code` (a tecla física): no Mac o Alt+S chega como "ß" no `key`, e
 * um atalho `alt+s` nunca casaria.
 * @param {{ key?: string, metaKey?: boolean, ctrlKey?: boolean, altKey?: boolean, shiftKey?: boolean }} e
 */
export function teclaDoEvento(e, { mac = false } = {}) {
  const letraFisica = /^Key([A-Z])$/.exec(e.code ?? '')
  const tecla =
    e.altKey && letraFisica
      ? letraFisica[1].toLowerCase()
      : e.key === ' '
        ? 'space'
        : String(e.key ?? '').toLowerCase()
  return {
    tecla,
    mod: Boolean(mac ? e.metaKey : e.ctrlKey),
    alt: Boolean(e.altKey),
    shift: Boolean(e.shiftKey),
    outro: Boolean(mac ? e.ctrlKey : e.metaKey),
  }
}

/**
 * Os atalhos de uma janela, iguais nos três sistemas. O sistema chama `disparar` com a
 * tecla que chegou (já na forma de `teclaDoEvento`), e ele devolve true quando um
 * atalho do app pegou a tecla: aí o sistema dá o `preventDefault`.
 * @param {{ ativo?: () => boolean, reservados?: readonly object[] }} [opcoes]
 */
export function criarAtalhos({ ativo = () => true, reservados = ATALHOS_DO_SISTEMA } = {}) {
  const registrados = new Map()

  return {
    atalhos: Object.freeze({
      registrar(atalho, fn) {
        const a = conferirAtalho(atalho)
        if (typeof fn !== 'function') {
          throw new ErroDoSistema('valor-invalido', 'registrar(atalho, fn): fn é a função')
        }
        const combo = combinacaoDe(a)
        const doSistema = reservadaPor(reservados, a)
        if (doSistema) {
          throw new ErroDoSistema(
            'atalho-do-sistema',
            `${combo} é do RoqueOS (${doSistema.rotulo})`,
          )
        }
        if (registrados.has(combo)) {
          throw new ErroDoSistema('atalho-repetido', `${combo} já está registrado por este app`)
        }
        const entrada = { atalho: a, fn }
        registrados.set(combo, entrada)
        return () => {
          if (registrados.get(combo) === entrada) registrados.delete(combo)
        }
      },
      reservados: () =>
        reservados.map((r) => ({
          combinacao: combinacaoDe(r),
          tecla: r.tecla,
          mod: r.mod,
          shift: r.shift,
          alt: r.alt,
          comQualquerMod: r.comQualquerMod,
          rotulo: r.rotulo,
        })),
    }),
    /**
     * Uma tecla chegou. `emCampo` diz que o foco está num campo de texto.
     * @returns {boolean} se um atalho do app pegou
     */
    disparar(tecla, { emCampo = false } = {}) {
      if (!ativo() || tecla.outro) return false
      const combo = combinacaoDe(tecla)
      const entrada = registrados.get(combo)
      if (!entrada) return false
      const comModificador = tecla.mod || tecla.alt
      if (emCampo && !comModificador && tecla.tecla !== 'escape') return false
      entrada.fn({ ...entrada.atalho })
      return true
    },
    ouvintesVivos: () => registrados.size,
  }
}
