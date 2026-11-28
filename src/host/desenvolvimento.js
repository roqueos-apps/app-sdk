// SISTEMA DE DESENVOLVIMENTO: o app rodando sozinho, sem o RoqueOS em volta.
//
// É o que roda no `yarn dev` de um repo de app, e o que deixa alguém de fora
// contribuir sem conta, sem Firebase de produção e sem o código do RoqueOS.
// Tudo aqui usa só o navegador: localStorage no lugar do armazenamento do
// sistema, console no lugar dos avisos e das métricas.
//
// `montarNaJanelaFalsa` põe o app numa janela parecida com a do RoqueOS, com o
// tamanho do `app.json`, o nome no idioma atual e um seletor dos dez idiomas: é
// assim que quem contribui vê o árabe da direita para a esquerda e o texto longo
// do alemão sem instalar o RoqueOS.
//
// Desde a 0.4.0 a janela falsa também tem um seletor dos temas do RoqueOS (as variáveis
// do contrato com os valores de cada tema, e o accent calculado do `cor` do app.json), e a
// URL simula o aparelho: `?celular=1` põe a tela em modo celular, `?area-segura=47,34,0,0`
// dá a área segura do iPhone (topo, base, início, fim, em px) e `?tema=claro` abre num tema.

import { VERSAO_DO_CONTRATO } from '../contrato.js'
import { IDIOMAS, normalizarIdioma } from '../idiomas.js'
import { conferirPedidoDeIa } from '../ia.js'
import { criarAbertura } from '../abertura.js'
import { criarTelaCheia } from '../janela.js'
import { criarTela } from '../tela.js'
import { criarAtalhos, teclaDoEvento } from '../atalhos.js'
import { TEMAS, variaveisDoTema } from './temas.js'
import { variaveisDoAccent } from './accent.js'
import { armazenamentoDoApp, armazenamentoEmMemoria, storageDoNavegador } from './armazenamento.js'
import { criarColecoesEmMemoria } from './colecoes-em-memoria.js'
import { criarArquivosEmMemoria } from './arquivos-em-memoria.js'
import { criarAnexosEmMemoria } from './anexos-em-memoria.js'

/** Idiomas que correm da direita para a esquerda. */
const RTL = new Set(['ar-AR'])

/**
 * A conta de quem desenvolve. No `yarn dev` a pessoa está "entrada" numa conta
 * local, para a coleção e o salvar em Arquivos funcionarem sem Firebase;
 * `?convidado=1` na URL mostra o app como o convidado vê.
 */
export const CONTA_DE_DESENVOLVIMENTO = Object.freeze({ uid: 'local', nome: 'Você' })

/**
 * @param {{
 *   appId: string, janela?: any, registro?: Pick<Console, 'info'|'debug'>, idioma?: string,
 *   colecoes?: string[], pastas?: string[],
 *   aoTelaCheia?: (ligar: boolean) => boolean | Promise<boolean>,
 * }} opcoes
 * @returns {{ sistema: object, mudarIdioma: (novo: string) => void }}
 */
export function criarSistemaDeDesenvolvimento({
  appId,
  janela = globalThis,
  registro = console,
  idioma,
  colecoes = [],
  pastas = [],
  aoTelaCheia = (ligar) => ligar,
} = {}) {
  if (typeof appId !== 'string' || !/^[a-z][a-z0-9]*$/.test(appId)) {
    throw new TypeError(
      `criarSistemaDeDesenvolvimento precisa do id do app, veio ${JSON.stringify(appId)}`,
    )
  }
  const nav = janela.navigator ?? {}
  const parametro = (nome) => {
    try {
      return new URL(janela.location?.href ?? '').searchParams.get(nome)
    } catch {
      return null
    }
  }
  // `?idioma=ja-JP` na URL vence o idioma do navegador: é o jeito de abrir o app
  // direto em outro idioma, e de mandar o link para quem revisa a tradução.
  const daUrl = parametro('idioma')
  const daUrlLeve = parametro('leve') === '1'
  const daUrlCelular = parametro('celular') === '1'
  const areaDaUrl = (() => {
    const partes = (parametro('area-segura') ?? '').split(',').map(Number)
    if (partes.length !== 4 || partes.some((n) => !Number.isFinite(n) || n < 0)) return undefined
    const [topo, base, inicio, fim] = partes
    return { topo, base, inicio, fim }
  })()
  const quem = parametro('convidado') === '1' ? { uid: null, nome: null } : CONTA_DE_DESENVOLVIMENTO
  // `?abertura={"nota":"x"}` abre o app como se outro pedaço do sistema tivesse pedido.
  const aberta = criarAbertura(
    (() => {
      try {
        return JSON.parse(parametro('abertura') ?? '{}')
      } catch {
        return {}
      }
    })(),
  )
  const storage = storageDoNavegador(janela) ?? armazenamentoEmMemoria()
  const memoria = criarColecoesEmMemoria({
    nomes: colecoes,
    uidAtual: () => quem.uid,
    aoMudarConta: () => () => {},
    // A coleção fica no localStorage, no espaço do app, para continuar depois do F5.
    persistencia: {
      ler: (k) => storage.getItem(`roqueos:${appId}:${k}`),
      gravar: (k, v) => storage.setItem(`roqueos:${appId}:${k}`, v),
    },
  })
  // Os Arquivos ficam em memória: o que a sessão salvou aparece no listar, e salvar
  // também baixa o arquivo, que é o mais perto do Finder que o navegador puro chega.
  const guardados = criarArquivosEmMemoria({
    pastas,
    uidAtual: () => quem.uid,
    aoSalvar(a) {
      const URLs = janela.URL
      if (typeof URLs?.createObjectURL === 'function' && janela.document) {
        const blob =
          typeof a.conteudo === 'string' ? new Blob([a.conteudo], { type: a.tipo }) : a.conteudo
        const url = URLs.createObjectURL(blob)
        const link = janela.document.createElement('a')
        link.href = url
        link.download = a.nome
        link.click?.()
        URLs.revokeObjectURL?.(url)
      }
      registro.info(`[${appId}] salvaria em ${a.pasta}/${a.nome}`)
    },
    aoAbrirPasta: (pasta) => registro.info(`[${appId}] abriria o Finder em ${pasta}`),
  })
  const tela = criarTelaCheia({ aplicar: async (ligar) => Boolean(await aoTelaCheia(ligar)) })
  // Os anexos ficam em memória, como os Arquivos: duram enquanto a página está aberta
  // (fechar e abrir o app de novo os acha) e somem no F5. No RoqueOS eles moram na
  // conta; aqui a imagem de um quadro salvo antes do F5 aparece quebrada, e é isso.
  const deAnexos = criarAnexosEmMemoria({ appId, uidAtual: () => quem.uid })
  // O aparelho: celular pela largura da TELA (768, a mesma do RoqueOS) ou por ?celular=1,
  // e o ponteiro pelo (pointer: coarse). Girar o aparelho e ligar um mouse avisam o app.
  const consulta = (q) => janela.matchMedia?.(q) ?? null
  const telaEstreita = consulta('(max-width: 768px)')
  const toque = consulta('(pointer: coarse)')
  // A escolha de quem desenvolve (?celular=1 ou a caixa Celular) vence a tela de verdade até
  // ser desfeita: ligar um mouse não pode voltar para mesa uma moldura de celular.
  let celularEscolhido = daUrlCelular ? true : null
  const zero = { topo: 0, base: 0, inicio: 0, fim: 0 }
  const lerAparelho = () => {
    const modo = (celularEscolhido ?? telaEstreita?.matches === true) ? 'celular' : 'mesa'
    return {
      modo,
      ponteiro: toque?.matches === true ? 'grosso' : 'fino',
      // Na mesa não há área segura; no celular, a do ?area-segura (ou nenhuma).
      areaSegura: modo === 'celular' ? (areaDaUrl ?? zero) : zero,
    }
  }
  const aparelho = criarTela(lerAparelho())
  for (const q of [telaEstreita, toque]) {
    q?.addEventListener?.('change', () => aparelho.mudar(lerAparelho()))
  }
  // Os atalhos: a página inteira é a janela do app, e ela está ativa enquanto tem o foco.
  let ativa = true
  const teclas = criarAtalhos({ ativo: () => ativa })
  const mac = /Mac|iPhone|iPad/i.test(nav.platform ?? '')
  if (typeof janela.addEventListener === 'function') {
    janela.addEventListener('focus', () => (ativa = true))
    janela.addEventListener('blur', () => (ativa = false))
    janela.addEventListener('keydown', (e) => {
      if (e.defaultPrevented) return
      const emCampo = Boolean(
        e.target?.closest?.(
          'input, textarea, select, [contenteditable=""], [contenteditable="true"]',
        ),
      )
      if (teclas.disparar(teclaDoEvento(e, { mac }), { emCampo })) e.preventDefault?.()
    })
  }
  let painel = null
  let idiomaAtual = normalizarIdioma(idioma ?? daUrl ?? nav.language)
  const ouvintesDeIdioma = new Set()
  const avisarIdioma = () => {
    for (const fn of [...ouvintesDeIdioma]) fn(idiomaAtual)
  }
  if (typeof janela.addEventListener === 'function') {
    janela.addEventListener('languagechange', () => {
      idiomaAtual = normalizarIdioma(nav.language)
      avisarIdioma()
    })
  }

  const sistema = {
    versaoDoContrato: VERSAO_DO_CONTRATO,
    identidade: {
      atual: () => ({ ...quem }),
      aoMudar: () => () => {},
    },
    // Aqui o aviso é uma linha no console; o fixo sai marcado, para quem
    // desenvolve ver que aquele a pessoa teria de fechar.
    avisar(mensagem, { tipo = 'info', fixo = false, titulo } = {}) {
      registro.info(
        `[${appId}] ${tipo}${fixo ? ' (fixo, até a pessoa fechar)' : ''}: ${titulo ? `${titulo}: ` : ''}${mensagem}`,
      )
    },
    idioma: {
      atual: () => idiomaAtual,
      aoMudar(fn) {
        ouvintesDeIdioma.add(fn)
        return () => ouvintesDeIdioma.delete(fn)
      },
    },
    // O mesmo critério do jogo-sdk: tela de toque ou pouca memória pede o perfil leve.
    // `?leve=1` na URL força, para quem desenvolve ver o app como o aparelho fraco vê.
    desempenho: {
      modoLeve() {
        if (daUrlLeve) return true
        const toque = janela.matchMedia?.('(pointer: coarse)')?.matches === true
        const memoriaCurta = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4
        return toque || memoriaCurta
      },
    },
    metricas: {
      evento(nome, dados = {}) {
        registro.debug(`[${appId}] evento ${nome}`, dados)
      },
    },
    armazenamento: armazenamentoDoApp(appId, storage),
    colecoes: { abrir: (nome) => memoria.abrir(nome) },
    // O painel de IA é do RoqueOS, com os agentes da pessoa. Aqui ele é um aviso
    // no lugar certo, para quem desenvolve ver onde o painel apareceria.
    ia: {
      abrirPainel(pedido) {
        const p = conferirPedidoDeIa(pedido)
        painel?.fechar()
        const doc = p.ancora.ownerDocument ?? janela.document
        const caixa = doc.createElement('div')
        caixa.className = 'ros-dev-ia'
        caixa.setAttribute('role', 'dialog')
        const texto = doc.createElement('p')
        texto.textContent =
          'A IA roda dentro do RoqueOS, com os agentes de quem usa. Aqui no yarn dev o painel é só este aviso.'
        const botao = doc.createElement('button')
        botao.textContent = 'Fechar'
        caixa.append(texto)
        // As ações do app aparecem pelo rótulo, para quem desenvolve conferir o texto.
        if (p.acoes?.length) {
          const lista = doc.createElement('p')
          lista.textContent = `Ações do app: ${p.acoes.map((a) => a.rotulo).join(' · ')}`
          caixa.append(lista)
        }
        caixa.append(botao)
        p.ancora.appendChild(caixa)
        let aberto = true
        const este = {
          fechar() {
            if (!aberto) return
            aberto = false
            caixa.remove?.()
            if (painel === este) painel = null
            p.aoFechar?.()
          },
        }
        botao.addEventListener('click', () => este.fechar())
        painel = este
        registro.info(`[${appId}] painel de IA (${p.tipo}) aberto`)
        return Object.freeze({ fechar: () => este.fechar() })
      },
    },
    arquivos: guardados.arquivos,
    abertura: aberta.abertura,
    janela: tela.janela,
    anexos: deAnexos.anexos,
    tela: aparelho.tela,
    atalhos: teclas.atalhos,
  }

  return {
    sistema,
    mudarAbertura: (novo) => aberta.mudar(novo),
    /** O "abrir com" do yarn dev: um arquivo escolhido na barra da janela falsa. */
    abrirCom(arquivo) {
      const entregue = guardados.entregar(arquivo)
      aberta.mudar({ arquivo: entregue })
      return entregue.ref
    },
    /** A caixa Celular da janela falsa: true, false, ou null para voltar a seguir a tela. */
    escolherCelular(celular) {
      celularEscolhido = celular
      aparelho.mudar(lerAparelho())
    },
    /** A pessoa saiu da tela cheia por conta própria. */
    sairDaTelaCheia: () => tela.mudar(false),
    mudarIdioma(novo) {
      idiomaAtual = normalizarIdioma(novo)
      avisarIdioma()
    },
  }
}

const ESTILO_DA_JANELA = `
.ros-dev-mesa{min-height:100vh;margin:0;display:grid;place-items:center;
  background:radial-gradient(circle at 30% 20%,#2b3a55,#11151d 70%);font-family:system-ui,sans-serif}
.ros-dev-janela{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;resize:both;
  background:#1d2129;box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.ros-dev-barra{display:flex;align-items:center;gap:8px;height:36px;padding:0 10px;
  background:#262b35;color:#e9eaed;font-size:13px;user-select:none}
.ros-dev-barra b{flex:1;font-weight:600;text-align:center}
.ros-dev-celular{display:flex;align-items:center;gap:4px;font-size:12px;cursor:pointer}
.ros-dev-barra select{background:#1d2129;color:#e9eaed;border:1px solid #3a4150;border-radius:6px;font-size:12px}
.ros-dev-palco{position:relative;flex:1;min-height:0}
.ros-dev-janela--celular{width:390px!important;height:844px!important;resize:none}
.ros-dev-janela--cheia{position:fixed;inset:0;width:auto!important;height:auto!important;border-radius:0;z-index:100}
.ros-dev-janela--cheia .ros-dev-barra{display:none}
.ros-dev-ia{position:absolute;inset:auto 12px 12px 12px;z-index:10;padding:12px 14px;border-radius:10px;
  background:#262b35;color:#e9eaed;font:13px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.ros-dev-ia p{margin:0 0 8px}
`

/**
 * Monta o app numa janela falsa do RoqueOS, no `document` da página.
 * @param {{ id: string, mount: Function }} app o que `definirApp` devolve
 * @param {{ manifesto: object, alvo?: any, janela?: any, registro?: object }} opcoes
 * @returns {{ sistema: object, montagem: object, mudarIdioma: Function }}
 */
export function montarNaJanelaFalsa(app, { manifesto, alvo, janela = globalThis, registro } = {}) {
  const doc = janela.document
  // A moldura existe antes do sistema: é ela que a tela cheia do yarn dev estica.
  const moldura = doc.createElement('div')
  const { sistema, mudarIdioma, abrirCom, sairDaTelaCheia, escolherCelular } =
    criarSistemaDeDesenvolvimento({
      appId: app.id,
      janela,
      registro,
      colecoes: manifesto?.colecoes ?? [],
      pastas: manifesto?.pastas ?? [],
      aoTelaCheia(ligar) {
        moldura.classList.toggle('ros-dev-janela--cheia', ligar)
        return ligar
      },
    })
  const estilo = doc.createElement('style')
  estilo.textContent = ESTILO_DA_JANELA
  doc.head.appendChild(estilo)

  const mesa = alvo ?? doc.body
  mesa.classList.add('ros-dev-mesa')
  moldura.className = 'ros-dev-janela'
  const j = manifesto?.janela ?? {}
  moldura.style.width = `${j.largura ?? 480}px`
  moldura.style.height = `${(j.altura ?? 640) + 36}px`
  moldura.style.minWidth = `${j.minLargura ?? 240}px`
  moldura.style.minHeight = `${(j.minAltura ?? 240) + 36}px`

  const barra = doc.createElement('div')
  barra.className = 'ros-dev-barra'
  const titulo = doc.createElement('b')
  const seletor = doc.createElement('select')
  seletor.setAttribute('aria-label', 'Idioma')
  for (const idioma of IDIOMAS) {
    const opcao = doc.createElement('option')
    opcao.value = idioma
    opcao.textContent = idioma
    seletor.appendChild(opcao)
  }
  // O tema do RoqueOS: as variáveis do contrato com os valores daquele tema, e o accent
  // do app calculado da `cor`, como a janela do RoqueOS faz. Escrito na moldura, e não no
  // <html>: o app herda dali, e a página em volta não muda.
  const temas = doc.createElement('select')
  temas.setAttribute('aria-label', 'Tema')
  for (const tema of TEMAS) {
    const opcao = doc.createElement('option')
    opcao.value = tema
    opcao.textContent = tema
    temas.appendChild(opcao)
  }
  const aplicarTema = (tema) => {
    const valores = {
      ...variaveisDoTema(tema),
      ...variaveisDoAccent(manifesto?.cor, { claro: tema === 'claro' }),
    }
    // Na moldura e no <html>: o que o app teleporta para o <body> (folha, gaveta) também
    // precisa do tema, como no RoqueOS, onde as variáveis moram no :root.
    for (const [nome, valor] of Object.entries(valores)) {
      moldura.style.setProperty(nome, valor)
      doc.documentElement.style?.setProperty?.(nome, valor)
    }
    moldura.dataset.rosTema = tema
    temas.value = tema
  }
  let temaDaUrl = null
  try {
    temaDaUrl = new URL(janela.location?.href ?? '').searchParams.get('tema')
  } catch {
    temaDaUrl = null
  }
  aplicarTema(TEMAS.includes(temaDaUrl) ? temaDaUrl : 'padrao')
  temas.addEventListener('change', () => aplicarTema(temas.value))
  // O aparelho: a moldura vira um celular de 390 por 844 e a tela passa a modo celular.
  const celular = doc.createElement('input')
  celular.type = 'checkbox'
  celular.setAttribute('aria-label', 'Celular')
  celular.title = 'Celular'
  const aplicarCelular = (ligado) => {
    moldura.classList.toggle('ros-dev-janela--celular', ligado)
    celular.checked = ligado
  }
  // A área segura também vai para o CSS, na forma que o app check exige que o app leia
  // (`var(--safe-area-inset-bottom, env(...))`): no app nativo é ele quem define estas.
  const aplicarAreaSegura = ({ topo, base, inicio, fim }) => {
    const rtl = doc.documentElement.dir === 'rtl'
    const lados = { top: topo, bottom: base, left: rtl ? fim : inicio, right: rtl ? inicio : fim }
    for (const [lado, px] of Object.entries(lados)) {
      doc.documentElement.style?.setProperty?.(`--safe-area-inset-${lado}`, `${px}px`)
    }
  }
  const aplicarAparelho = () => {
    aplicarCelular(sistema.tela.modo() === 'celular')
    aplicarAreaSegura(sistema.tela.areaSegura())
  }
  aplicarAparelho()
  sistema.tela.aoMudar(aplicarAparelho)
  // Marcada força o celular; desmarcada volta a seguir a tela de verdade.
  celular.addEventListener('change', () => escolherCelular(celular.checked ? true : null))
  // A caixa vai com o nome ao lado, e o rótulo inteiro é clicável.
  const rotuloDoCelular = doc.createElement('label')
  rotuloDoCelular.className = 'ros-dev-celular'
  const textoDoCelular = doc.createElement('span')
  textoDoCelular.textContent = 'Celular'
  rotuloDoCelular.append(celular, textoDoCelular)
  barra.append(titulo, rotuloDoCelular, temas, seletor)
  // O app que abre arquivo ganha um "Abrir arquivo" na barra: é o "abrir com" do Finder.
  if (Array.isArray(manifesto?.abre) && manifesto.abre.length) {
    const escolher = doc.createElement('input')
    escolher.type = 'file'
    escolher.accept = manifesto.abre.join(',')
    escolher.setAttribute('aria-label', 'Abrir arquivo com o app')
    escolher.addEventListener('change', () => {
      const f = escolher.files?.[0]
      if (f) abrirCom({ nome: f.name, tipo: f.type || 'application/octet-stream', conteudo: f })
    })
    barra.insertBefore(escolher, seletor)
  }
  // Esc sai da tela cheia, como no RoqueOS.
  janela.addEventListener?.('keydown', (e) => {
    if (e.key === 'Escape' && sistema.janela.emTelaCheia()) {
      moldura.classList.remove('ros-dev-janela--cheia')
      sairDaTelaCheia()
    }
  })

  const palco = doc.createElement('div')
  palco.className = 'ros-dev-palco'
  moldura.append(barra, palco)
  mesa.appendChild(moldura)

  const aplicarIdioma = (idioma) => {
    titulo.textContent = manifesto?.nome?.[idioma] ?? manifesto?.nome?.['pt-BR'] ?? app.id
    seletor.value = idioma
    // Como o RoqueOS faz: a direção vem do idioma, no documento inteiro.
    doc.documentElement.lang = idioma
    doc.documentElement.dir = RTL.has(idioma) ? 'rtl' : 'ltr'
  }
  aplicarIdioma(sistema.idioma.atual())
  sistema.idioma.aoMudar(aplicarIdioma)
  seletor.addEventListener('change', () => mudarIdioma(seletor.value))

  const montagem = app.mount(palco, sistema, { windowId: `dev-${app.id}`, ativo: true })
  // Trocar de aba ou de janela é o equivalente a perder o foco no RoqueOS.
  janela.addEventListener?.('focus', () => montagem.ativar(true))
  janela.addEventListener?.('blur', () => montagem.ativar(false))
  return { sistema, montagem, mudarIdioma }
}
