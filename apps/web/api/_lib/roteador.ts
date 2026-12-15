import { gerarCsv } from "../../src/lib/progresso.js";
import { modoTurmaDisponivel } from "./armazenamento.js";
import {
  cabecalho,
  caminhoDaRequisicao,
  cookieExpirado,
  cookieSessao,
  ipDaRequisicao,
  json,
  lerCorpoJson,
  lerCookie,
  origemConfere,
  requisicaoSegura,
  texto,
} from "./http.js";
import {
  autenticarProfessor,
  criarTurma,
  entrarNaTurma,
  ErroApi,
  excluirTurma,
  gravarProgresso,
  painelDaTurma,
} from "./turmas.js";
import { limiteCompartilhado } from "./limite.js";
import { criarSessaoProfessor, lerSessaoProfessor, normalizarCodigo } from "./seguranca.js";
import type { RequisicaoApi, RespostaApi } from "./tipos.js";

const CODIGO_ROTA = /^[A-Z0-9]{6}$/;

function metodo(req: RequisicaoApi): string {
  return (req.method ?? "GET").toUpperCase();
}

function naoPermitido(res: RespostaApi, permitidos: string[]): void {
  json(res, 405, { erro: "Método não permitido." }, { Allow: permitidos.join(", ") });
}

function exigirOrigem(req: RequisicaoApi): void {
  if (!origemConfere(req)) throw new ErroApi(403, "Origem da requisição não confere.");
}

function exigirSessao(req: RequisicaoApi, codigo: string): void {
  if (!lerSessaoProfessor(lerCookie(req), codigo)) {
    throw new ErroApi(401, "Sessão do professor expirada. Entre com o código e o PIN de novo.");
  }
}

async function corpo(req: RequisicaoApi): Promise<Record<string, unknown>> {
  const lido = await lerCorpoJson(req);
  if (!lido || typeof lido !== "object" || Array.isArray(lido)) {
    throw new ErroApi(400, "Envie um JSON válido.");
  }
  if (JSON.stringify(lido).length > 128 * 1024) {
    throw new ErroApi(413, "O progresso enviado é grande demais.");
  }
  return lido as Record<string, unknown>;
}

function textoCampo(dados: Record<string, unknown>, nome: string): string {
  const valor = dados[nome];
  return typeof valor === "string" ? valor : "";
}

function modoIndisponivel(res: RespostaApi): void {
  json(res, 503, {
    erro:
      "O modo turma ainda não está configurado neste ambiente. O progresso continua salvo no navegador.",
    codigo: "MODO_TURMA_INDISPONIVEL",
  });
}

async function rotaStatus(res: RespostaApi): Promise<void> {
  json(res, 200, {
    modo: modoTurmaDisponivel() ? "online" : "indisponivel",
    versao: 1,
    // Só o tipo de armazenamento, sem credenciais; ajuda a conferir a configuração.
    armazenamento: process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "arquivo",
  });
}

async function rotaCriarTurma(req: RequisicaoApi, res: RespostaApi): Promise<void> {
  if (metodo(req) !== "POST") return naoPermitido(res, ["POST"]);
  exigirOrigem(req);
  if (!(await limiteCompartilhado(`criar:${ipDaRequisicao(req)}`, 10, 60 * 60 * 1000))) {
    throw new ErroApi(429, "Muitas turmas criadas deste acesso. Tente daqui a pouco.");
  }
  const turma = await criarTurma();
  // Quem acabou de criar a turma já abre o painel, sem digitar o PIN de novo.
  const sessao = criarSessaoProfessor(turma.codigo);
  res.setHeader("Set-Cookie", cookieSessao(sessao, turma.codigo, requisicaoSegura(req)));
  json(res, 201, turma);
}

async function rotaEntrar(req: RequisicaoApi, res: RespostaApi, codigo: string): Promise<void> {
  if (metodo(req) !== "POST") return naoPermitido(res, ["POST"]);
  exigirOrigem(req);
  if (!(await limiteCompartilhado(`entrar:${ipDaRequisicao(req)}:${codigo}`, 30, 10 * 60 * 1000))) {
    throw new ErroApi(429, "Muitas tentativas de entrada. Aguarde alguns minutos.");
  }
  const dados = await corpo(req);
  const estudante = await entrarNaTurma(codigo, textoCampo(dados, "apelido"));
  json(res, 201, estudante);
}

async function rotaSessao(req: RequisicaoApi, res: RespostaApi, codigo: string): Promise<void> {
  if (metodo(req) === "DELETE") {
    res.setHeader("Set-Cookie", cookieExpirado(codigo, requisicaoSegura(req)));
    json(res, 200, { saiu: true });
    return;
  }
  if (metodo(req) !== "POST") return naoPermitido(res, ["POST", "DELETE"]);
  exigirOrigem(req);
  if (!(await limiteCompartilhado(`login:${ipDaRequisicao(req)}:${codigo}`, 8, 10 * 60 * 1000))) {
    throw new ErroApi(429, "Muitas tentativas de PIN. Aguarde alguns minutos.");
  }
  const dados = await corpo(req);
  const sessao = await autenticarProfessor(codigo, textoCampo(dados, "pin"));
  res.setHeader("Set-Cookie", cookieSessao(sessao, codigo, requisicaoSegura(req)));
  json(res, 200, { codigo, professor: true });
}

async function rotaPainel(req: RequisicaoApi, res: RespostaApi, codigo: string): Promise<void> {
  if (metodo(req) !== "GET") return naoPermitido(res, ["GET"]);
  exigirSessao(req, codigo);
  const resumo = await painelDaTurma(codigo);
  json(res, 200, { turma: codigo, geradoEm: new Date().toISOString(), ...resumo });
}

async function rotaExportar(req: RequisicaoApi, res: RespostaApi, codigo: string): Promise<void> {
  if (metodo(req) !== "GET") return naoPermitido(res, ["GET"]);
  exigirSessao(req, codigo);
  const resumo = await painelDaTurma(codigo);
  texto(
    res,
    200,
    `\ufeff${gerarCsv(resumo.linhas)}`,
    "text/csv; charset=utf-8",
    { "Content-Disposition": `attachment; filename="algoforge-turma-${codigo}.csv"` },
  );
}

async function rotaExcluirTurma(req: RequisicaoApi, res: RespostaApi, codigo: string): Promise<void> {
  if (metodo(req) !== "DELETE") return naoPermitido(res, ["DELETE"]);
  exigirOrigem(req);
  exigirSessao(req, codigo);
  await excluirTurma(codigo);
  res.setHeader("Set-Cookie", cookieExpirado(codigo, requisicaoSegura(req)));
  json(res, 200, { excluida: true });
}

async function rotaProgresso(req: RequisicaoApi, res: RespostaApi): Promise<void> {
  if (metodo(req) !== "PUT") return naoPermitido(res, ["PUT"]);
  exigirOrigem(req);
  const autorizacao = cabecalho(req, "authorization");
  const token = autorizacao.startsWith("Bearer ") ? autorizacao.slice(7).trim() : "";
  if (!token) throw new ErroApi(401, "Envie o token da turma no cabeçalho Authorization.");
  const dados = await corpo(req);
  const turma = normalizarCodigo(textoCampo(dados, "turma"));
  if (!CODIGO_ROTA.test(turma)) throw new ErroApi(400, "Código de turma inválido.");
  const resultado = await gravarProgresso(token, turma, dados.progresso, dados.versao);
  json(res, 200, resultado);
}

/** Despacha a requisição para o endpoint certo; devolve false quando a rota não é da API. */
export async function tratarApi(req: RequisicaoApi, res: RespostaApi): Promise<boolean> {
  const url = caminhoDaRequisicao(req);
  const partes = url.pathname.split("/").filter(Boolean);

  if (partes[0] !== "api") return false;

  try {
    if (partes.length === 2 && partes[1] === "status") {
      if (metodo(req) !== "GET") {
        naoPermitido(res, ["GET"]);
        return true;
      }
      await rotaStatus(res);
      return true;
    }

    if (!modoTurmaDisponivel()) {
      modoIndisponivel(res);
      return true;
    }

    if (partes.length === 2 && partes[1] === "turmas") {
      await rotaCriarTurma(req, res);
      return true;
    }

    if (partes.length === 2 && partes[1] === "progresso") {
      await rotaProgresso(req, res);
      return true;
    }

    if (partes[1] === "turmas" && partes.length >= 4) {
      const codigo = normalizarCodigo(partes[2] ?? "");
      if (!CODIGO_ROTA.test(codigo)) throw new ErroApi(404, "Rota não encontrada.");
      const recurso = partes[3];

      if (partes.length === 4 && recurso === "entrar") {
        await rotaEntrar(req, res, codigo);
        return true;
      }
      if (partes.length === 4 && recurso === "sessao") {
        await rotaSessao(req, res, codigo);
        return true;
      }
      if (partes.length === 4 && recurso === "painel") {
        await rotaPainel(req, res, codigo);
        return true;
      }
      if (partes.length === 4 && recurso === "export") {
        await rotaExportar(req, res, codigo);
        return true;
      }
    }

    // DELETE /api/turmas/:codigo
    if (partes[1] === "turmas" && partes.length === 3) {
      const codigo = normalizarCodigo(partes[2] ?? "");
      if (!CODIGO_ROTA.test(codigo)) throw new ErroApi(404, "Rota não encontrada.");
      await rotaExcluirTurma(req, res, codigo);
      return true;
    }

    json(res, 404, { erro: "Rota não encontrada." });
    return true;
  } catch (erro) {
    if (erro instanceof ErroApi) {
      json(res, erro.status, { erro: erro.message });
      return true;
    }
    console.error("Erro na API de turmas", erro);
    json(res, 500, { erro: "Erro interno. Tente de novo em instantes." });
    return true;
  }
}
