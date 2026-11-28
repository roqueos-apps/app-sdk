// A CAPACIDADE `tela`: em que aparelho o app está sendo usado (0.4.0).
//
//   sistema.tela.modo()        // 'mesa' ou 'celular'
//   sistema.tela.ponteiro()    // 'fino' (mouse) ou 'grosso' (dedo)
//   sistema.tela.areaSegura()  // { topo, base, inicio, fim } em px, o que sobra para o app cobrir
//   const parar = sistema.tela.aoMudar(({ modo, ponteiro, areaSegura }) => ...)
//
// Por que o sistema, e não o app medindo a própria raiz: "celular" é uma decisão do
// RoqueOS, tomada uma vez, pela largura da TELA (768), e não da janela. Uma janela
// estreita num monitor grande continua sendo mesa, e o app que mede a raiz vira
// celular nela. Os apps de dentro decidem pela tela; as Notas mediam a janela; os dois
// já divergiam. Mesmo motivo do `desempenho.modoLeve`: o sistema decide, o app segue.
//
// A área segura é o que a janela ainda não descontou: no celular a janela ocupa a tela
// inteira e o app é quem precisa fugir do entalhe e da barra do iPhone; na mesa é tudo 0.
// `inicio` e `fim` seguem a direção do texto (no árabe, `inicio` é a direita).
//
// O "celular" do sistema troca o menu da esquerda pela gaveta. Dentro da mesa, a casca
// ainda vira compacta quando a janela fica estreita (CASCA_COMPACTA_ABAIXO, em src/casca.js): isso é
// medida do app, e é a única que ele faz.

export const MODOS_DE_TELA = Object.freeze(['mesa', 'celular'])
export const PONTEIROS = Object.freeze(['fino', 'grosso'])
const LADOS = Object.freeze(['topo', 'base', 'inicio', 'fim'])

const areaZerada = () => ({ topo: 0, base: 0, inicio: 0, fim: 0 })

/** Confere e copia uma área segura: quatro números finitos, nenhum negativo. */
export function conferirAreaSegura(area) {
  if (!area || typeof area !== 'object') {
    throw new TypeError('areaSegura é { topo, base, inicio, fim } em px')
  }
  const copia = areaZerada()
  for (const lado of LADOS) {
    const valor = area[lado] ?? 0
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
      throw new TypeError(`areaSegura.${lado} precisa ser um número de px, 0 ou mais`)
    }
    copia[lado] = valor
  }
  return copia
}

/**
 * O estado da tela de uma janela, igual nos três sistemas. `mudar(parcial)` é como o
 * sistema avisa: o aparelho girou, a pessoa ligou um mouse, a janela foi para a tela cheia.
 * @param {{ modo?: string, ponteiro?: string, areaSegura?: object }} [inicial]
 */
export function criarTela({ modo = 'mesa', ponteiro = 'fino', areaSegura } = {}) {
  const conferir = (parcial) => {
    if (parcial.modo !== undefined && !MODOS_DE_TELA.includes(parcial.modo)) {
      throw new TypeError(`modo é ${MODOS_DE_TELA.join(' ou ')}, veio ${parcial.modo}`)
    }
    if (parcial.ponteiro !== undefined && !PONTEIROS.includes(parcial.ponteiro)) {
      throw new TypeError(`ponteiro é ${PONTEIROS.join(' ou ')}, veio ${parcial.ponteiro}`)
    }
  }
  conferir({ modo, ponteiro })
  let estado = {
    modo,
    ponteiro,
    areaSegura: areaSegura ? conferirAreaSegura(areaSegura) : areaZerada(),
  }
  const ouvintes = new Set()
  const copia = () => ({ ...estado, areaSegura: { ...estado.areaSegura } })

  return {
    tela: Object.freeze({
      modo: () => estado.modo,
      ponteiro: () => estado.ponteiro,
      areaSegura: () => ({ ...estado.areaSegura }),
      aoMudar(fn) {
        if (typeof fn !== 'function') throw new TypeError('aoMudar(fn)')
        ouvintes.add(fn)
        return () => ouvintes.delete(fn)
      },
    }),
    /** O sistema muda por fora. Só avisa quando algo mudou de verdade. */
    mudar(parcial = {}) {
      conferir(parcial)
      const novo = {
        modo: parcial.modo ?? estado.modo,
        ponteiro: parcial.ponteiro ?? estado.ponteiro,
        areaSegura: parcial.areaSegura
          ? conferirAreaSegura(parcial.areaSegura)
          : { ...estado.areaSegura },
      }
      const igual =
        novo.modo === estado.modo &&
        novo.ponteiro === estado.ponteiro &&
        LADOS.every((l) => novo.areaSegura[l] === estado.areaSegura[l])
      if (igual) return
      estado = novo
      for (const fn of [...ouvintes]) fn(copia())
    },
    ouvintesVivos: () => ouvintes.size,
  }
}
