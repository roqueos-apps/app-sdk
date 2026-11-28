// SISTEMA FALSO: o contrato inteiro em memória, para o teste do app.
//
// O teste monta o app com este sistema e confere o que ele fez: o que avisou,
// o que mediu, o que gravou, que arquivo salvou, que painel de IA abriu. E
// consegue mexer no mundo em volta do jeito que o RoqueOS mexe: trocar o idioma
// com a janela aberta, entrar e sair da conta, abrir a janela de novo com outro
// pedido, a pessoa aplicar o resultado da IA ou fechar o painel.
//
// As opcionais estão todas aqui, com a mesma semântica do sistema do RoqueOS,
// para o teste do app pegar o erro que o RoqueOS pegaria (gravar sem conta,
// coleção fora do mapa, campo de carimbo mandado pelo app, pasta não declarada,
// ref fabricada ou de outra sessão, anexo de outro app).

import { VERSAO_DO_CONTRATO } from '../contrato.js'
import { IDIOMA_CANONICO, normalizarIdioma } from '../idiomas.js'
import { conferirPedidoDeIa } from '../ia.js'
import { criarAbertura } from '../abertura.js'
import { criarTelaCheia } from '../janela.js'
import { criarTela } from '../tela.js'
import { criarAtalhos } from '../atalhos.js'
import { armazenamentoDoApp, armazenamentoEmMemoria } from './armazenamento.js'
import { criarColecoesEmMemoria } from './colecoes-em-memoria.js'
import { criarArquivosEmMemoria } from './arquivos-em-memoria.js'
import { criarAnexosEmMemoria } from './anexos-em-memoria.js'

export { criarBancoDeAnexos } from './anexos-em-memoria.js'

/**
 * @param {{
 *   appId?: string, idioma?: string, identidade?: { uid: string|null, nome: string|null },
 *   modoLeve?: boolean, colecoes?: string[], abertura?: object, agora?: () => number,
 *   pastas?: string[], telaCheiaPermitida?: boolean, bancoDeAnexos?: Map<string, Blob>,
 *   tela?: { modo?: string, ponteiro?: string, areaSegura?: object }, ativa?: boolean,
 * }} [opcoes] `tela` é o aparelho de partida (mesa, mouse, sem área segura), e `ativa` diz
 *   se a janela começa em foco (os atalhos só disparam nela). `bancoDeAnexos` dividido entre dois sistemas falsos é o mesmo app
 *   reaberto: o anexo guardado num o outro lê (`criarBancoDeAnexos` no pacote).
 */
export function criarSistemaFalso({
  appId = 'teste',
  idioma = IDIOMA_CANONICO,
  identidade = { uid: null, nome: null },
  modoLeve = false,
  colecoes = [],
  abertura = {},
  agora = () => Date.now(),
  pastas = [],
  telaCheiaPermitida = true,
  bancoDeAnexos,
  tela: telaInicial = {},
  ativa = true,
} = {}) {
  let idiomaAtual = normalizarIdioma(idioma)
  let quem = { ...identidade }
  const ouvintesDeIdioma = new Set()
  const ouvintesDeIdentidade = new Set()
  const storage = armazenamentoEmMemoria()
  const registro = {
    avisos: [],
    eventos: [],
    arquivos: [],
    paineis: [],
    pastasAbertas: [],
    telaCheia: [],
  }

  const ouvir = (conjunto) => (fn) => {
    conjunto.add(fn)
    return () => conjunto.delete(fn)
  }

  // A conta muda por dentro, e não pelo `identidade.aoMudar`, para as coleções não
  // contarem como ouvinte do app no teste do desmontar.
  let avisarConta = null
  const memoria = criarColecoesEmMemoria({
    nomes: colecoes,
    uidAtual: () => quem.uid,
    aoMudarConta: (fn) => {
      avisarConta = fn
      return () => (avisarConta = null)
    },
    agora,
  })
  const aberta = criarAbertura(abertura)
  const guardados = criarArquivosEmMemoria({
    pastas,
    uidAtual: () => quem.uid,
    agora,
    aoSalvar: (a) => registro.arquivos.push(a),
    aoAbrirPasta: (pasta) => registro.pastasAbertas.push(pasta),
  })
  const deAnexos = criarAnexosEmMemoria({
    appId,
    uidAtual: () => quem.uid,
    ...(bancoDeAnexos ? { banco: bancoDeAnexos } : {}),
  })
  let permitirTelaCheia = telaCheiaPermitida
  const tela = criarTelaCheia({
    aplicar: async (ligar) => {
      registro.telaCheia.push(ligar)
      return ligar && permitirTelaCheia
    },
  })
  const aparelho = criarTela(telaInicial)
  let janelaAtiva = ativa
  const teclas = criarAtalhos({ ativo: () => janelaAtiva })
  let painel = null

  function fecharPainel() {
    const atual = painel
    if (!atual) return
    painel = null
    atual.entrada.aberto = false
    atual.pedido.aoFechar?.()
  }

  const sistema = {
    versaoDoContrato: VERSAO_DO_CONTRATO,
    identidade: {
      atual: () => ({ ...quem }),
      aoMudar: ouvir(ouvintesDeIdentidade),
    },
    avisar(mensagem, { tipo = 'info', fixo = false, titulo } = {}) {
      registro.avisos.push({
        mensagem: String(mensagem),
        tipo,
        fixo,
        ...(titulo !== undefined ? { titulo: String(titulo) } : {}),
      })
    },
    idioma: {
      atual: () => idiomaAtual,
      aoMudar: ouvir(ouvintesDeIdioma),
    },
    desempenho: {
      modoLeve: () => modoLeve,
    },
    metricas: {
      evento(nome, dados = {}) {
        registro.eventos.push({ nome, dados })
      },
    },
    armazenamento: armazenamentoDoApp(appId, storage),
    colecoes: { abrir: (nome) => memoria.abrir(nome) },
    ia: {
      abrirPainel(pedido) {
        const p = conferirPedidoDeIa(pedido)
        // Um painel por janela, como no RoqueOS: o novo fecha o anterior.
        fecharPainel()
        const entrada = {
          tipo: p.tipo,
          acento: p.acento ?? null,
          titulo: p.titulo ?? null,
          aplica: typeof p.aplicar === 'function',
          acoes: (p.acoes ?? []).map((a) => a.id),
          aberto: true,
        }
        registro.paineis.push(entrada)
        const meu = { entrada, pedido: p }
        painel = meu
        return Object.freeze({
          fechar: () => {
            if (painel === meu) fecharPainel()
          },
        })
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
    /** O que o app fez: `avisos`, `eventos`, `arquivos` e `paineis`, na ordem. */
    registro,
    /** O Storage por baixo, com as chaves já no formato roqueos:<app>:<chave>. */
    storage,
    /** As coleções por baixo: `semear(nome, uid, docs)` e `guardado(nome, uid)`. */
    colecoes: memoria,
    /** Troca o idioma como o RoqueOS troca: com a janela aberta. */
    mudarIdioma(novo) {
      idiomaAtual = normalizarIdioma(novo)
      for (const fn of [...ouvintesDeIdioma]) fn(idiomaAtual)
    },
    /** Entra ou sai da conta: `{ uid, nome }`, ou `{ uid: null, nome: null }`. */
    mudarIdentidade(nova) {
      quem = { uid: nova?.uid ?? null, nome: nova?.nome ?? null }
      for (const fn of [...ouvintesDeIdentidade]) fn({ ...quem })
      avisarConta?.()
    },
    /** A janela aberta é chamada de novo, com outro pedido. */
    mudarAbertura: (novo) => aberta.mudar(novo),
    /**
     * Os Arquivos por baixo: `semear(pasta, arquivo)` põe um arquivo como se a
     * pessoa já o tivesse, e `guardados(pasta)` mostra o que há, como o Finder.
     */
    arquivos: {
      semear: guardados.semear,
      guardados: guardados.guardados,
      /** As refs emitidas nesta sessão, para o teste conferir que não vazam. */
      refs: guardados.refs,
    },
    /** Os anexos por baixo: `guardados()` lista os ids deste app na conta atual. */
    anexos: { guardados: deAnexos.guardados },
    /**
     * A pessoa usa o "abrir com" do Finder neste app: o arquivo entra nos Arquivos
     * (fora das pastas que o app declara) e chega pela abertura. Devolve a ref.
     */
    abrirCom(arquivo) {
      const entregue = guardados.entregar(arquivo)
      aberta.mudar({ arquivo: entregue })
      return entregue.ref
    },
    /** A tela cheia, do jeito que a pessoa e o navegador mexem nela. */
    telaCheia: {
      /** A pessoa sai por conta própria (Esc, o gesto do aparelho). */
      sair: () => tela.mudar(false),
      /** O próximo pedido é recusado, como o navegador faz sem gesto da pessoa. */
      recusar: (recusa = true) => (permitirTelaCheia = !recusa),
    },
    /** O aparelho muda: `mudar({ modo: 'celular', ponteiro: 'grosso', areaSegura })`. */
    tela: { mudar: (parcial) => aparelho.mudar(parcial) },
    /**
     * O teclado da janela: `disparar({ tecla: 's', mod: true })` é a pessoa apertando
     * (devolve se um atalho do app pegou), e `ativar(false)` tira o foco da janela.
     */
    atalhos: {
      disparar: (tecla, opcoes) => teclas.disparar(tecla, opcoes),
      ativar: (sim = true) => (janelaAtiva = Boolean(sim)),
    },
    /** O painel de IA aberto agora, do jeito que a pessoa mexe nele. */
    ia: {
      aberto: () => (painel ? { ...painel.entrada } : null),
      /** O conteúdo que o app entrega, lido como o painel lê. */
      contexto: async () => (painel ? painel.pedido.contexto() : null),
      /** A pessoa aplica um resultado: chega ao `aplicar` do app. */
      aplicar(texto) {
        if (!painel?.pedido.aplicar) throw new Error('nenhum painel aberto que aplica')
        painel.pedido.aplicar(String(texto))
      },
      /** A pessoa fecha o painel. */
      fechar: () => fecharPainel(),
    },
    /** Quantos ouvintes ainda estão presos: o teste do desmontar confere que voltou a zero. */
    ouvintesVivos: () =>
      ouvintesDeIdioma.size +
      ouvintesDeIdentidade.size +
      memoria.ouvintesVivos() +
      aberta.ouvintesVivos() +
      tela.ouvintesVivos() +
      aparelho.ouvintesVivos() +
      teclas.ouvintesVivos() +
      (painel ? 1 : 0),
  }
}
