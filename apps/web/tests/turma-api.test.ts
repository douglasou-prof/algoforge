import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { armazenamentoArquivo, definirArmazenamento } from "../api/_lib/armazenamento";
import { tratarApi } from "../api/_lib/roteador";
import { ArquivoLimites, definirRepositorioLimites } from "../api/_lib/limite";
import { limparLimites } from "../api/_lib/seguranca";
import type { RequisicaoApi, RespostaApi } from "../api/_lib/tipos";
import { progressoInicial } from "../src/lib/progresso";

interface RespostaFalsa extends RespostaApi {
  corpo: string;
  cabecalhos: Record<string, string>;
}

function requisicao(
  method: string,
  url: string,
  opcoes: { body?: unknown; headers?: Record<string, string> } = {},
): RequisicaoApi {
  return {
    method,
    url,
    body: opcoes.body,
    headers: {
      host: "localhost:4173",
      origin: "http://localhost:4173",
      "x-forwarded-for": "203.0.113.7",
      ...opcoes.headers,
    },
  };
}

function resposta(): RespostaFalsa {
  const res: RespostaFalsa = {
    statusCode: 200,
    corpo: "",
    cabecalhos: {},
    setHeader(nome, valor) {
      res.cabecalhos[nome.toLowerCase()] = Array.isArray(valor) ? valor.join(", ") : valor;
      return res;
    },
    end(dados) {
      res.corpo = dados ?? "";
    },
  };
  return res;
}

async function chamar(
  method: string,
  url: string,
  opcoes: { body?: unknown; headers?: Record<string, string> } = {},
): Promise<RespostaFalsa> {
  const res = resposta();
  await tratarApi(requisicao(method, url, opcoes), res);
  return res;
}

function jsonDa(res: RespostaFalsa): Record<string, unknown> {
  return JSON.parse(res.corpo) as Record<string, unknown>;
}

let pasta = "";

beforeEach(async () => {
  process.env.ALGOFORGE_SECRET = "segredo-de-teste";
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.VERCEL;
  pasta = await mkdtemp(join(tmpdir(), "algoforge-api-"));
  definirArmazenamento(armazenamentoArquivo(pasta));
  definirRepositorioLimites(new ArquivoLimites(join(pasta, "limites")));
  limparLimites();
});

afterEach(async () => {
  definirArmazenamento(null);
  definirRepositorioLimites(null);
  await rm(pasta, { recursive: true, force: true });
});

async function criarTurma() {
  const res = await chamar("POST", "/api/turmas");
  expect(res.statusCode).toBe(201);
  return jsonDa(res) as { codigo: string; pin: string; criadaEm: string };
}

async function entrar(codigo: string, apelido = "ana") {
  const res = await chamar("POST", `/api/turmas/${codigo}/entrar`, { body: { apelido } });
  expect(res.statusCode).toBe(201);
  return jsonDa(res) as { token: string; apelido: string; turma: string };
}

async function login(codigo: string, pin: string) {
  return chamar("POST", `/api/turmas/${codigo}/sessao`, { body: { pin } });
}

function cookieDa(res: RespostaFalsa): string {
  return (res.cabecalhos["set-cookie"] ?? "").split(";")[0] ?? "";
}

describe("API de turmas", () => {
  it("informa que o modo turma está online no ambiente local", async () => {
    const res = await chamar("GET", "/api/status");
    expect(res.statusCode).toBe(200);
    expect(jsonDa(res)).toMatchObject({ modo: "online", versao: 1 });
  });

  it("cria turma com código de 6 caracteres e PIN de 6 dígitos, guardando só o hash", async () => {
    const turma = await criarTurma();
    expect(turma.codigo).toMatch(/^[A-Z0-9]{6}$/);
    expect(turma.pin).toMatch(/^\d{6}$/);

    const meta = await readFile(join(pasta, "turmas", turma.codigo, "meta.json"), "utf8");
    expect(meta).not.toContain(turma.pin);
    expect(JSON.parse(meta)).toMatchObject({ codigo: turma.codigo, versao: 1 });
  });

  it("abre a sessão do professor ao criar a turma, sem precisar digitar o PIN", async () => {
    const res = await chamar("POST", "/api/turmas");
    expect(res.statusCode).toBe(201);
    const turma = jsonDa(res) as { codigo: string };
    const cookie = cookieDa(res);
    expect(cookie.startsWith("algoforge_sessao=")).toBe(true);
    expect(res.cabecalhos["set-cookie"]).toContain(`Path=/api/turmas/${turma.codigo}`);

    const painel = await chamar("GET", `/api/turmas/${turma.codigo}/painel`, { headers: { cookie } });
    expect(painel.statusCode).toBe(200);
    expect(jsonDa(painel)).toMatchObject({ turma: turma.codigo, alunos: 0 });
  });

  it("entra com código e apelido e devolve token pseudônimo", async () => {
    const turma = await criarTurma();
    const estudante = await entrar(turma.codigo, "Ana");
    expect(estudante).toMatchObject({ apelido: "Ana", turma: turma.codigo });
    expect(estudante.token.length).toBeGreaterThan(30);
  });

  it("recusa apelido curto ou com caracteres estranhos", async () => {
    const turma = await criarTurma();
    const curto = await chamar("POST", `/api/turmas/${turma.codigo}/entrar`, {
      body: { apelido: "a" },
    });
    expect(curto.statusCode).toBe(400);
    const estranho = await chamar("POST", `/api/turmas/${turma.codigo}/entrar`, {
      body: { apelido: "<script>" },
    });
    expect(estranho.statusCode).toBe(400);
  });

  it("grava progresso com o token e monta o painel com a sessão do professor", async () => {
    const turma = await criarTurma();
    const estudante = await entrar(turma.codigo, "Ana");

    const progresso = progressoInicial();
    progresso.identidade = { apelido: "outro nome", turma: "XXXXXX" };
    progresso.previsao["loop-soma-1"] = {
      tentativas: 2,
      acertos: 3,
      total: 3,
      concluido: true,
      dicas: 1,
      rascunho: {},
      atualizadoEm: new Date().toISOString(),
    };

    const envio = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso },
      headers: { authorization: `Bearer ${estudante.token}` },
    });
    expect(envio.statusCode).toBe(200);

    const semSessao = await chamar("GET", `/api/turmas/${turma.codigo}/painel`);
    expect(semSessao.statusCode).toBe(401);

    const entrada = await login(turma.codigo, turma.pin);
    expect(entrada.statusCode).toBe(200);
    const cookie = cookieDa(entrada);
    expect(cookie.startsWith("algoforge_sessao=")).toBe(true);
    expect(entrada.cabecalhos["set-cookie"]).toContain("HttpOnly");
    expect(entrada.cabecalhos["set-cookie"]).toContain(`Path=/api/turmas/${turma.codigo}`);

    const painel = await chamar("GET", `/api/turmas/${turma.codigo}/painel`, {
      headers: { cookie },
    });
    expect(painel.statusCode).toBe(200);
    const dados = jsonDa(painel);
    expect(dados).toMatchObject({ turma: turma.codigo, alunos: 1 });
    expect(dados.linhas).toEqual([
      expect.objectContaining({
        apelido: "Ana",
        turma: turma.codigo,
        acertos: 3,
        concluidas: 1,
      }),
    ]);
  });

  it("recusa PIN errado e limita tentativas", async () => {
    const turma = await criarTurma();
    const errado = await login(turma.codigo, "000000" === turma.pin ? "111111" : "000000");
    expect(errado.statusCode).toBe(401);

    for (let i = 0; i < 7; i += 1) await login(turma.codigo, "999999");
    const bloqueado = await login(turma.codigo, "999999");
    expect(bloqueado.statusCode).toBe(429);
  });

  it("mantém o bloqueio de PIN mesmo com a memória zerada (vale entre instâncias)", async () => {
    const turma = await criarTurma();
    for (let i = 0; i < 8; i += 1) await login(turma.codigo, "999999");

    // Simula outra instância da Vercel: memória vazia, armazenamento compartilhado mantido.
    limparLimites();
    const bloqueado = await login(turma.codigo, "999999");
    expect(bloqueado.statusCode).toBe(429);

    // Outra turma e outro acesso continuam livres.
    const outra = await criarTurma();
    expect((await login(outra.codigo, outra.pin)).statusCode).toBe(200);
  });

  it("conta tentativas simultâneas sem perder nenhuma", async () => {
    const turma = await criarTurma();
    const respostas = await Promise.all(Array.from({ length: 12 }, () => login(turma.codigo, "999999")));
    const codigos = respostas.map((res) => res.statusCode).sort();
    expect(codigos.filter((codigo) => codigo === 401).length).toBe(8);
    expect(codigos.filter((codigo) => codigo === 429).length).toBe(4);
  });

  it("exporta CSV com ponto e vírgula e sem dados pessoais", async () => {
    const turma = await criarTurma();
    await entrar(turma.codigo, "Bruno");
    const entrada = await login(turma.codigo, turma.pin);
    const res = await chamar("GET", `/api/turmas/${turma.codigo}/export`, {
      headers: { cookie: cookieDa(entrada) },
    });
    expect(res.statusCode).toBe(200);
    expect(res.cabecalhos["content-type"]).toContain("text/csv");
    expect(res.corpo.startsWith("\ufeffapelido;turma;")).toBe(true);
    expect(res.corpo).toContain("Bruno");
  });

  it("mantém uma linha por apelido quando o mesmo nome entra duas vezes", async () => {
    const turma = await criarTurma();
    const primeira = await entrar(turma.codigo, "Ana");
    const segunda = await entrar(turma.codigo, "ana");

    for (const estudante of [primeira, segunda]) {
      await chamar("PUT", "/api/progresso", {
        body: { turma: turma.codigo, progresso: progressoInicial() },
        headers: { authorization: `Bearer ${estudante.token}` },
      });
    }

    const entrada = await login(turma.codigo, turma.pin);
    const painel = await chamar("GET", `/api/turmas/${turma.codigo}/painel`, {
      headers: { cookie: cookieDa(entrada) },
    });
    expect(jsonDa(painel).alunos).toBe(1);
  });

  it("exclui a turma apenas com a sessão do professor", async () => {
    const turma = await criarTurma();
    await entrar(turma.codigo, "Ana");

    const semSessao = await chamar("DELETE", `/api/turmas/${turma.codigo}`);
    expect(semSessao.statusCode).toBe(401);

    const entrada = await login(turma.codigo, turma.pin);
    const exclusao = await chamar("DELETE", `/api/turmas/${turma.codigo}`, {
      headers: { cookie: cookieDa(entrada) },
    });
    expect(exclusao.statusCode).toBe(200);

    const painel = await chamar("GET", `/api/turmas/${turma.codigo}/painel`, {
      headers: { cookie: cookieDa(entrada) },
    });
    expect(painel.statusCode).toBe(404);
  });

  it("bloqueia origem diferente para pedidos que mudam dados", async () => {
    const res = await chamar("POST", "/api/turmas", {
      headers: { origin: "https://exemplo-malicioso.test" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("ignora reenvio da mesma versão e envio atrasado de versão antiga", async () => {
    const turma = await criarTurma();
    const estudante = await entrar(turma.codigo, "Ana");
    const autorizacao = { authorization: `Bearer ${estudante.token}` };
    const entrada = await login(turma.codigo, turma.pin);
    const cookie = cookieDa(entrada);

    const progresso = progressoInicial();
    const ativacao = (dicas: number) => ({
      tentativas: 1,
      acertos: 3,
      total: 3,
      concluido: true,
      dicas,
      rascunho: {},
      atualizadoEm: new Date().toISOString(),
    });

    // Versão 1: sem nenhuma atividade.
    const v1 = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso, versao: 1 },
      headers: autorizacao,
    });
    expect(jsonDa(v1)).toMatchObject({ versao: 1, ignorado: false });

    // Versão 2: previsão concluída com 1 dica.
    const comDica = { ...progresso, previsao: { ...progresso.previsao, "loop-soma-1": ativacao(1) } };
    const v2 = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso: comDica, versao: 2 },
      headers: autorizacao,
    });
    expect(jsonDa(v2)).toMatchObject({ versao: 2, ignorado: false });
    const gravado = jsonDa(v2).atualizadoEm;

    // Reenvio da versão 2 (resposta perdida) não muda nada nem troca a data.
    const repetido = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso, versao: 2 },
      headers: autorizacao,
    });
    expect(jsonDa(repetido)).toEqual({ atualizadoEm: gravado, versao: 2, ignorado: true });

    // Versão 1 atrasada não apaga a versão 2.
    const atrasado = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso, versao: 1 },
      headers: autorizacao,
    });
    expect(jsonDa(atrasado)).toMatchObject({ versao: 2, ignorado: true });

    const painel = await chamar("GET", `/api/turmas/${turma.codigo}/painel`, { headers: { cookie } });
    expect(jsonDa(painel)).toMatchObject({ alunos: 1, dicas: 1 });
  });

  it("aceita envio sem versão (cliente antigo) e recusa versão inválida", async () => {
    const turma = await criarTurma();
    const estudante = await entrar(turma.codigo, "Ana");
    const autorizacao = { authorization: `Bearer ${estudante.token}` };

    const semVersao = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso: progressoInicial() },
      headers: autorizacao,
    });
    expect(semVersao.statusCode).toBe(200);
    expect(jsonDa(semVersao)).toMatchObject({ versao: 1, ignorado: false });

    for (const versao of [0, -3, 1.5, "2", true]) {
      const invalida = await chamar("PUT", "/api/progresso", {
        body: { turma: turma.codigo, progresso: progressoInicial(), versao },
        headers: autorizacao,
      });
      expect(invalida.statusCode).toBe(400);
      expect(jsonDa(invalida)).toMatchObject({ erro: expect.stringContaining("Versão") });
    }
  });

  it("recusa token inválido no envio de progresso", async () => {
    const turma = await criarTurma();
    const res = await chamar("PUT", "/api/progresso", {
      body: { turma: turma.codigo, progresso: progressoInicial() },
      headers: { authorization: "Bearer token-inventado-que-nao-existe" },
    });
    expect(res.statusCode).toBe(401);
  });
});
