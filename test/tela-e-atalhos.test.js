import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { criarTela, conferirAreaSegura } from '../src/tela.js'
import { ATALHOS_DO_SISTEMA, combinacaoDe, criarAtalhos, teclaDoEvento } from '../src/atalhos.js'
import {
  ATALHO_DA_CASCA,
  CHAVE_DA_CASCA,
  MODOS_DA_CASCA,
  gravarCasca,
  lerCasca,
} from '../src/casca.js'
import { variaveisDoAccent, contraste } from '../src/host/accent.js'
import { TEMAS, variaveisDoTema } from '../src/host/temas.js'
import { VARIAVEIS_DO_SISTEMA } from '../src/variaveis.js'
import { criarSistemaFalso } from '../src/host/falso.js'
import { definirApp } from '../src/index.js'

describe('tela (0.4.0)', () => {
  test('começa na mesa, com mouse e sem área segura', () => {
    const { tela } = criarTela()
    assert.equal(tela.modo(), 'mesa')
    assert.equal(tela.ponteiro(), 'fino')
    assert.deepEqual(tela.areaSegura(), { topo: 0, base: 0, inicio: 0, fim: 0 })
  })

  test('mudar avisa só quando algo mudou, e entrega uma cópia', () => {
    const t = criarTela()
    const vistos = []
    const parar = t.tela.aoMudar((estado) => vistos.push(estado))
    t.mudar({ modo: 'mesa' })
    t.mudar({ modo: 'celular', areaSegura: { topo: 47, base: 34 } })
    t.mudar({ areaSegura: { topo: 47, base: 34, inicio: 0, fim: 0 } })
    assert.equal(vistos.length, 1)
    assert.deepEqual(vistos[0], {
      modo: 'celular',
      ponteiro: 'fino',
      areaSegura: { topo: 47, base: 34, inicio: 0, fim: 0 },
    })
    vistos[0].areaSegura.topo = 999
    assert.equal(t.tela.areaSegura().topo, 47)
    parar()
    assert.equal(t.ouvintesVivos(), 0)
  })

  test('modo, ponteiro e área segura fora da forma são recusados', () => {
    const t = criarTela()
    assert.throws(() => t.mudar({ modo: 'tablet' }), /mesa ou celular/)
    assert.throws(() => t.mudar({ ponteiro: 'caneta' }), /fino ou grosso/)
    assert.throws(() => conferirAreaSegura({ topo: -1 }), /topo/)
    assert.throws(() => conferirAreaSegura({ base: Number.NaN }), /base/)
  })
})

describe('atalhos (0.4.0)', () => {
  test('a combinação tem a forma do useShortcuts do RoqueOS', () => {
    assert.equal(combinacaoDe({ tecla: 's', mod: true, shift: true }), 'mod+shift+s')
    assert.equal(combinacaoDe({ tecla: 'escape' }), 'escape')
    assert.deepEqual(teclaDoEvento({ key: ' ', metaKey: true }, { mac: true }), {
      tecla: 'space',
      mod: true,
      alt: false,
      shift: false,
      outro: false,
    })
    // No Windows o Cmd (meta) não é o mod: é o `outro`.
    const cmd = teclaDoEvento({ key: 'S', metaKey: true })
    assert.deepEqual([cmd.mod, cmd.outro], [false, true])
    // No Mac o Alt+S chega como "ß": a letra vem da tecla física.
    assert.equal(teclaDoEvento({ key: 'ß', code: 'KeyS', altKey: true }, { mac: true }).tecla, 's')
  })

  test('a tecla com o outro modificador (o Ctrl do Mac) não dispara o atalho puro', () => {
    const a = criarAtalhos()
    let n = 0
    a.atalhos.registrar({ tecla: 'd', rotulo: 'Duplicar' }, () => n++)
    assert.equal(a.disparar(teclaDoEvento({ key: 'd', ctrlKey: true }, { mac: true })), false)
    assert.equal(a.disparar(teclaDoEvento({ key: 'd' }, { mac: true })), true)
    assert.equal(n, 1)
  })

  test('dispara só com a janela ativa, e parar solta', () => {
    let ativa = true
    const a = criarAtalhos({ ativo: () => ativa })
    const vistos = []
    const parar = a.atalhos.registrar({ tecla: 'k', mod: true, rotulo: 'Buscar' }, (x) =>
      vistos.push(x),
    )
    assert.equal(a.disparar({ tecla: 'k', mod: true }), true)
    assert.deepEqual(vistos[0], {
      tecla: 'k',
      mod: true,
      shift: false,
      alt: false,
      rotulo: 'Buscar',
    })
    ativa = false
    assert.equal(a.disparar({ tecla: 'k', mod: true }), false)
    ativa = true
    parar()
    assert.equal(a.disparar({ tecla: 'k', mod: true }), false)
    assert.equal(a.ouvintesVivos(), 0)
  })

  test('a tecla do sistema e a repetida são recusadas com o código certo', () => {
    const { atalhos } = criarAtalhos()
    // O que o RoqueOS escuta de verdade: o layout pega as setas e o D com Cmd/Ctrl sem olhar
    // Shift nem Alt, a busca pega Cmd/Ctrl+Espaço, e a mesa pega o F4 com qualquer coisa.
    const doSistema = [
      { tecla: 'arrowleft', mod: true },
      { tecla: 'arrowleft', mod: true, alt: true },
      { tecla: 'arrowup', mod: true, shift: true },
      { tecla: 'd', mod: true },
      { tecla: 'd', mod: true, shift: true },
      { tecla: 'space', mod: true },
      { tecla: 'f4' },
      { tecla: 'f4', mod: true, shift: true },
    ]
    for (const t of doSistema) {
      assert.throws(
        () => atalhos.registrar({ ...t, rotulo: 'meu' }, () => {}),
        (e) => e.codigo === 'atalho-do-sistema',
        JSON.stringify(t),
      )
    }
    assert.equal(ATALHOS_DO_SISTEMA.length, 7)
    // O que fica livre: a mesma tecla sem o mod.
    assert.doesNotThrow(() => atalhos.registrar({ tecla: 'd', rotulo: 'Desenhar' }, () => {}))
    assert.doesNotThrow(() => atalhos.registrar({ tecla: 'space', rotulo: 'Tocar' }, () => {}))
    atalhos.registrar({ tecla: 'n', rotulo: 'Nova' }, () => {})
    assert.throws(
      () => atalhos.registrar({ tecla: 'n', rotulo: 'Outra' }, () => {}),
      (e) => e.codigo === 'atalho-repetido',
    )
    assert.deepEqual(
      atalhos.reservados().map((r) => r.combinacao),
      [
        'mod+arrowleft',
        'mod+arrowright',
        'mod+arrowup',
        'mod+arrowdown',
        'mod+d',
        'mod+space',
        'f4',
      ],
    )
  })

  test('atalho mal formado diz tudo de uma vez', () => {
    const { atalhos } = criarAtalhos()
    assert.throws(
      () => atalhos.registrar({ tecla: 'S', mod: 'sim' }, () => {}),
      (e) =>
        e.codigo === 'valor-invalido' &&
        /minúsculas/.test(e.message) &&
        /mod/.test(e.message) &&
        /rotulo/.test(e.message),
    )
    assert.throws(() => atalhos.registrar({ tecla: 'shift', rotulo: 'x' }, () => {}), /modificador/)
  })

  test('num campo de texto só passa o atalho com modificador e o Escape', () => {
    const a = criarAtalhos()
    let n = 0
    a.atalhos.registrar({ tecla: 'n', rotulo: 'Nova' }, () => n++)
    a.atalhos.registrar({ tecla: 'escape', rotulo: 'Fechar' }, () => n++)
    a.atalhos.registrar({ tecla: 's', mod: true, rotulo: 'Salvar' }, () => n++)
    assert.equal(a.disparar({ tecla: 'n' }, { emCampo: true }), false)
    assert.equal(a.disparar({ tecla: 'escape' }, { emCampo: true }), true)
    assert.equal(a.disparar({ tecla: 's', mod: true }, { emCampo: true }), true)
    assert.equal(n, 2)
  })

  test('o atalho da casca não é do sistema: todo app pode registrá-lo', () => {
    const { atalhos } = criarAtalhos()
    assert.doesNotThrow(() => atalhos.registrar({ ...ATALHO_DA_CASCA, rotulo: 'Menu' }, () => {}))
  })
})

describe('casca (0.4.0)', () => {
  const opcoes = { limites: [200, 320], larguraPadrao: 240 }

  test('lê o que gravou, preso aos limites', () => {
    assert.deepEqual(lerCasca(gravarCasca({ modo: 'trilho', largura: 260 }), opcoes), {
      modo: 'trilho',
      largura: 260,
    })
    assert.equal(lerCasca(gravarCasca({ modo: 'aberto', largura: 2000 }), opcoes).largura, 320)
    assert.equal(lerCasca(gravarCasca({ modo: 'aberto', largura: 10 }), opcoes).largura, 200)
  })

  test('texto quebrado, modo de outra versão e nada guardado voltam ao padrão', () => {
    assert.deepEqual(lerCasca('{quebrado', opcoes), { modo: 'aberto', largura: 240 })
    assert.deepEqual(lerCasca('{"modo":"recolhida","largura":"x"}', opcoes), {
      modo: 'aberto',
      largura: 240,
    })
    assert.deepEqual(lerCasca(null, { ...opcoes, modoPadrao: 'trilho' }), {
      modo: 'trilho',
      largura: 240,
    })
  })

  test('os números que o RoqueOS confere do lado dele', () => {
    assert.deepEqual(MODOS_DA_CASCA, ['aberto', 'trilho', 'escondido'])
    assert.equal(CHAVE_DA_CASCA, 'casca')
    assert.equal(combinacaoDe(ATALHO_DA_CASCA), 'mod+b')
  })
})

describe('o accent e os temas da janela falsa (0.4.0)', () => {
  const SUPERFICIE = { r: 30, g: 30, b: 30 }
  const tripla = (t) => {
    const [r, g, b] = t.split(',').map(Number)
    return { r, g, b }
  }

  // O pior fundo em que o texto do accent aparece: a própria cor a 24% sobre a superfície.
  const tinta = (sup, cor, t = 0.24) => ({
    r: Math.round(sup.r + (cor.r - sup.r) * t),
    g: Math.round(sup.g + (cor.g - sup.g) * t),
    b: Math.round(sup.b + (cor.b - sup.b) * t),
  })
  const CLARA = { r: 240, g: 240, b: 243 }

  test('o texto do accent dá 4,5:1 sobre a tinta dele nos dois temas, e o branco sobre o cheio', () => {
    for (const cor of ['#f59e0b', '#22c55e', '#007aff', '#ec4899', '#06b6d4', '#5856d6']) {
      const escuro = variaveisDoAccent(cor)
      const claro = variaveisDoAccent(cor, { claro: true })
      const base = tripla(escuro['--ros-app-accent-rgb'])
      assert.ok(
        contraste(tripla(escuro['--ros-app-accent-text-rgb']), tinta(SUPERFICIE, base)) >= 4.5,
        cor,
      )
      assert.ok(
        contraste(tripla(claro['--ros-app-accent-text-rgb']), tinta(CLARA, base)) >= 4.5,
        cor,
      )
      assert.ok(
        contraste({ r: 255, g: 255, b: 255 }, tripla(escuro['--ros-app-accent-fill-rgb'])) >= 4.5,
        cor,
      )
    }
  })

  test('o accent é o mesmo que a janela do RoqueOS calcula', () => {
    // Fixados contra o estiloDoAccent do RoqueOS em 28/11/2026: a conta aqui é uma cópia, e
    // isto pega a cópia que se afasta.
    assert.deepEqual(variaveisDoAccent('#f59e0b'), {
      '--ros-app-accent-rgb': '245, 158, 11',
      '--ros-app-accent-text-rgb': '245, 158, 11',
      '--ros-app-accent-fill-rgb': '159, 103, 7',
    })
    assert.equal(
      variaveisDoAccent('#f59e0b', { claro: true })['--ros-app-accent-text-rgb'],
      '135, 87, 6',
    )
  })

  test('cor cinza, quase branca ou inválida fica com o accent do tema', () => {
    for (const cor of ['#6b7280', '#fafafa', '#050505', 'azul', undefined]) {
      assert.deepEqual(variaveisDoAccent(cor), {}, String(cor))
    }
  })

  test('todo tema traz toda variável do contrato, e nenhuma vazia', () => {
    for (const tema of TEMAS) {
      const v = variaveisDoTema(tema)
      assert.deepEqual(Object.keys(v).sort(), [...VARIAVEIS_DO_SISTEMA].sort(), tema)
      for (const [nome, valor] of Object.entries(v)) assert.ok(valor.trim(), `${tema} ${nome}`)
    }
    assert.throws(() => variaveisDoTema('neon'), /tema/)
  })
})

describe('tela e atalhos no sistema falso', () => {
  test('o app que registra atalho e escuta a tela solta tudo ao desmontar', () => {
    const app = definirApp({
      id: 'casca',
      capacidades: ['tela', 'atalhos'],
      montar: (_el, sistema) => {
        const pararTela = sistema.tela.aoMudar(() => {})
        const pararAtalho = sistema.atalhos.registrar(
          { ...ATALHO_DA_CASCA, rotulo: 'Menu' },
          () => {},
        )
        return {
          desmontar() {
            pararTela()
            pararAtalho()
          },
        }
      },
    })
    const f = criarSistemaFalso({ tela: { modo: 'celular' } })
    assert.equal(f.sistema.tela.modo(), 'celular')
    const m = app.mount({}, f.sistema)
    assert.equal(f.ouvintesVivos(), 2)
    assert.equal(f.atalhos.disparar({ tecla: 'b', mod: true }), true)
    f.atalhos.ativar(false)
    assert.equal(f.atalhos.disparar({ tecla: 'b', mod: true }), false)
    m.desmontar()
    assert.equal(f.ouvintesVivos(), 0)
  })
})
