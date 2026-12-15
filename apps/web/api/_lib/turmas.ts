import { BUGS } from "../../src/content/bugs.js";
import {
  agregarTurma,
  gerarFicha,
  normalizarProgresso,
  type Ficha,
} from "../../src/lib/progresso.js";
import { obterArmazenamento } from "./armazenamento.js";
import {
  conferirPin,
  criarSessaoProfessor,
  gerarCodigoTurma,
  gerarPin,
  gerarTokenEstudante,
  hashPin,
  idDoToken,
} from "./seguranca.js";
import type {
  EstudanteConectado,
  MetaTurma,
  RegistroEstudante,
  ResultadoProgresso,
  TurmaCriada,
} from "./tipos.js";

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

const BUGS_RESUMO = BUGS.map((bug) => ({ id: bug.id, titulo: bug.titulo }));

export function validarApelido(bruto: string): string {
  const apelido = bruto.trim().replace(/\s+/g, " ");
  if (apelido.length < 2 || apelido.length > 30) {
    throw new ErroApi(400, "O apelido precisa ter entre 2 e 30 caracteres.");
  }
  if (!/^[\p{L}\p{N} ._-]+$/u.test(apelido)) {
    throw new ErroApi(400, "Use apenas letras, números, espaço, ponto, hífen ou sublinhado.");
  }
  return apelido;
}

async function metaOuErro(codigo: string): Promise<MetaTurma> {
  const meta = await obterArmazenamento().lerMeta(codigo);
  if (!meta) throw new ErroApi(404, "Turma não encontrada. Confira o código com o professor.");
  return meta;
}

export async function criarTurma(): Promise<TurmaCriada> {
  const armazenamento = obterArmazenamento();
  const pin = gerarPin();
  const { hash, sal } = hashPin(pin);
  for (let tentativa = 0; tentativa < 8; tentativa += 1) {
    const codigo = gerarCodigoTurma();
    if (await armazenamento.lerMeta(codigo)) continue;
    const meta: MetaTurma = {
      versao: 1,
      codigo,
      pinHash: hash,
      pinSalt: sal,
      criadaEm: new Date().toISOString(),
    };
    await armazenamento.gravarMeta(meta);
    return { codigo, pin, criadaEm: meta.criadaEm };
  }
  throw new ErroApi(503, "Não foi possível gerar um código livre. Tente de novo.");
}

export async function entrarNaTurma(codigo: string, apelidoBruto: string): Promise<EstudanteConectado> {
  const meta = await metaOuErro(codigo);
  const apelido = validarApelido(apelidoBruto);
  const token = gerarTokenEstudante();
  const agora = new Date().toISOString();
  const registro: RegistroEstudante = {
    versao: 1,
    turma: meta.codigo,
    apelido,
    criadoEm: agora,
    atualizadoEm: agora,
    progresso: normalizarProgresso({ identidade: { apelido, turma: meta.codigo } }),
  };
  await obterArmazenamento().gravarEstudante(meta.codigo, idDoToken(token), registro);
  return { token, apelido, turma: meta.codigo, atualizadoEm: agora };
}

export async function autenticarProfessor(codigo: string, pin: string): Promise<string> {
  const meta = await metaOuErro(codigo);
  if (!conferirPin(pin, meta.pinHash, meta.pinSalt)) {
    throw new ErroApi(401, "PIN incorreto. Confira os seis dígitos com o professor.");
  }
  return criarSessaoProfessor(meta.codigo);
}

const VERSAO_MAXIMA = 1_000_000_000;

/** Sem versão (cliente antigo) aceita sempre; com versão, precisa ser inteiro positivo. */
function lerVersao(bruta: unknown, atual: number): number {
  if (bruta === undefined || bruta === null) return atual + 1;
  if (typeof bruta !== "number" || !Number.isInteger(bruta) || bruta < 1 || bruta > VERSAO_MAXIMA) {
    throw new ErroApi(400, "Versão do progresso inválida.");
  }
  return bruta;
}

export async function gravarProgresso(
  token: string,
  codigo: string,
  bruto: unknown,
  versaoBruta?: unknown,
): Promise<ResultadoProgresso> {
  if (token.length < 20) throw new ErroApi(401, "Sessão de estudante inválida.");
  const armazenamento = obterArmazenamento();
  const id = idDoToken(token);
  const registro = await armazenamento.lerEstudante(codigo, id);
  if (!registro) throw new ErroApi(401, "Sessão de estudante expirada. Entre na turma de novo.");

  const versaoAtual = registro.versaoProgresso ?? 0;
  const versao = lerVersao(versaoBruta, versaoAtual);
  // Reenvio da mesma versão ou envio atrasado de uma versão antiga não sobrescreve dados mais novos.
  if (versaoAtual > 0 && versao <= versaoAtual) {
    return { atualizadoEm: registro.atualizadoEm, versao: versaoAtual, ignorado: true };
  }

  const progresso = normalizarProgresso(bruto);
  progresso.identidade = { apelido: registro.apelido, turma: registro.turma };
  const atualizadoEm = new Date().toISOString();
  const atualizado: RegistroEstudante = { ...registro, atualizadoEm, progresso, versaoProgresso: versao };
  await armazenamento.gravarEstudante(codigo, id, atualizado);
  return { atualizadoEm, versao, ignorado: false };
}

/** Uma linha por apelido: se o mesmo apelido entrou duas vezes, vale o envio mais recente. */
function fichasDaTurma(registros: RegistroEstudante[], codigo: string): Ficha[] {
  const mapa = new Map<string, Ficha>();
  for (const registro of registros) {
    const chave = registro.apelido.toLowerCase();
    const anterior = mapa.get(chave);
    if (!anterior || anterior.geradoEm <= registro.atualizadoEm) {
      mapa.set(chave, gerarFicha(registro.progresso, new Date(registro.atualizadoEm)));
    }
  }
  return [...mapa.values()].map((ficha) => {
    ficha.progresso.identidade = { ...ficha.progresso.identidade, turma: codigo };
    return ficha;
  });
}

export async function painelDaTurma(codigo: string) {
  await metaOuErro(codigo);
  const registros = await obterArmazenamento().listarEstudantes(codigo);
  return agregarTurma(fichasDaTurma(registros, codigo), BUGS_RESUMO);
}

export async function excluirTurma(codigo: string): Promise<void> {
  await metaOuErro(codigo);
  await obterArmazenamento().apagarTurma(codigo);
}

export async function turmaExiste(codigo: string): Promise<boolean> {
  return (await obterArmazenamento().lerMeta(codigo)) !== null;
}
