// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/ui/App";

const PAINEL = {
  turma: "K7M2QX",
  geradoEm: new Date().toISOString(),
  alunos: 1,
  mediaConcluidas: 1,
  taxaPrevisao: 1,
  dicas: 0,
  bugs: [
    { id: "acumulador-nao-inicializado", titulo: "O placar que começa quebrado", resolvidos: 0, total: 1 },
    { id: "condicao-invertida", titulo: "O laço que olha para o lado errado", resolvidos: 0, total: 1 },
    { id: "indice-fora-do-vetor", titulo: "A última nota que não existe", resolvidos: 0, total: 1 },
    { id: "laco-sem-incremento", titulo: "O contador que nunca anda", resolvidos: 0, total: 1 },
  ],
  linhas: [
    {
      apelido: "Ana",
      turma: "K7M2QX",
      acertos: 3,
      totalPrevisao: 3,
      previsaoConcluida: true,
      tentativasPrevisao: 1,
      bugsResolvidos: 0,
      dicas: 0,
      concluidas: 1,
      ultimaAtividade: new Date().toISOString(),
    },
  ],
};

type Manipulador = (url: string, init?: RequestInit) => Response;

let chamadas: { url: string; init?: RequestInit }[] = [];
let manipulador: Manipulador = () => new Response("{}", { status: 200 });

function json(dados: unknown, status = 200): Response {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  chamadas = [];
  manipulador = () => json({});
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const url = String(entrada);
      chamadas.push({ url, init });
      return manipulador(url, init);
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("modo turma do estudante", () => {
  it("entra com código e apelido e envia o progresso", async () => {
    manipulador = (url) => {
      if (url.endsWith("/api/status")) return json({ modo: "online" });
      if (url.includes("/entrar")) {
        return json({ token: "token-de-teste-com-mais-de-20-caracteres", apelido: "ana", turma: "K7M2QX" }, 201);
      }
      if (url === "/api/progresso") return json({ atualizadoEm: new Date().toISOString() });
      return json({}, 404);
    };

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Turma" }));

    await usuario.type(await screen.findByLabelText("Código da turma"), "k7m2qx");
    await usuario.type(screen.getByLabelText("Seu apelido"), "ana");
    await usuario.click(screen.getByRole("button", { name: "Entrar na turma" }));

    expect(await screen.findByRole("heading", { name: "Olá, ana" })).toBeInTheDocument();
    expect(screen.getByText("K7M2QX")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Sincronizar agora" }));
    await waitFor(() => expect(screen.getByText("Progresso enviado para a turma.")).toBeInTheDocument());

    const envio = chamadas.find((chamada) => chamada.url === "/api/progresso");
    expect(envio).toBeTruthy();
    expect(envio?.init?.method).toBe("PUT");
    const cabecalhos = envio?.init?.headers as Record<string, string>;
    expect(cabecalhos.Authorization).toBe("Bearer token-de-teste-com-mais-de-20-caracteres");
    expect(JSON.parse(String(envio?.init?.body))).toMatchObject({ turma: "K7M2QX" });
  });

  it("mostra erro quando o código não tem 6 caracteres", async () => {
    manipulador = (url) =>
      url.endsWith("/api/status") ? json({ modo: "online" }) : json({}, 404);

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Turma" }));
    await usuario.type(await screen.findByLabelText("Código da turma"), "ABC");
    await usuario.type(screen.getByLabelText("Seu apelido"), "ana");
    await usuario.click(screen.getByRole("button", { name: "Entrar na turma" }));

    expect(screen.getByRole("alert")).toHaveTextContent("6 caracteres");
    expect(chamadas.some((chamada) => chamada.url.includes("/entrar"))).toBe(false);
  });

  it("explica o modo offline quando a API não está configurada", async () => {
    manipulador = (url) =>
      url.endsWith("/api/status") ? json({ modo: "indisponivel" }) : json({}, 503);

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Turma" }));

    expect(
      await screen.findByRole("heading", {
        name: "O modo turma não está configurado neste ambiente",
      }),
    ).toBeInTheDocument();
  });
});

describe("painel online do professor", () => {
  it("cria turma, mostra código e PIN e abre o painel", async () => {
    manipulador = (url, init) => {
      if (url === "/api/turmas" && init?.method === "POST") {
        return json({ codigo: "K7M2QX", pin: "123456", criadaEm: new Date().toISOString() }, 201);
      }
      if (url === "/api/turmas/K7M2QX/painel") return json(PAINEL);
      return json({}, 404);
    };

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Professor" }));
    await usuario.click(screen.getByRole("button", { name: "Criar turma" }));

    expect(await screen.findByText("K7M2QX")).toBeInTheDocument();
    expect(screen.getByText("123456")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Abrir painel desta turma" }));

    expect((await screen.findAllByRole("heading", { name: "Estudantes" })).length).toBe(2);
    expect(screen.getByRole("rowheader", { name: "Ana" })).toBeInTheDocument();
    expect(screen.getAllByText("1/5").length).toBeGreaterThan(0);
  });

  it("entra com código e PIN e carrega o painel", async () => {
    manipulador = (url, init) => {
      if (url === "/api/turmas/K7M2QX/sessao" && init?.method === "POST") {
        return json({ codigo: "K7M2QX", professor: true });
      }
      if (url === "/api/turmas/K7M2QX/painel") return json(PAINEL);
      return json({}, 404);
    };

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Professor" }));

    await usuario.type(screen.getByLabelText("Código da turma"), "K7M2QX");
    await usuario.type(screen.getByLabelText("PIN do professor"), "123456");
    await usuario.click(screen.getByRole("button", { name: "Entrar no painel" }));

    expect(await screen.findByRole("rowheader", { name: "Ana" })).toBeInTheDocument();
    expect(screen.getByText(/turma K7M2QX/)).toBeInTheDocument();
  });

  it("encerra a turma em duas etapas", async () => {
    let encerrada = false;
    manipulador = (url, init) => {
      if (url === "/api/turmas/K7M2QX/painel") return json(PAINEL);
      if (url === "/api/turmas/K7M2QX" && init?.method === "DELETE") {
        encerrada = true;
        return json({ excluida: true });
      }
      return json({}, 404);
    };
    sessionStorage.setItem("algoforge:professor:v1", "K7M2QX");

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Professor" }));
    await usuario.click(await screen.findByRole("button", { name: "Encerrar turma" }));

    expect(screen.getByText("Encerrar a turma e apagar os dados?")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Sim, encerrar" }));

    await waitFor(() => expect(encerrada).toBe(true));
    expect(await screen.findByText("Turma encerrada e dados apagados.")).toBeInTheDocument();
  });
});
