// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("atualização automática do painel", () => {
  const BIA = {
    apelido: "Bia",
    turma: "K7M2QX",
    acertos: 2,
    totalPrevisao: 3,
    previsaoConcluida: false,
    tentativasPrevisao: 2,
    bugsResolvidos: 1,
    dicas: 2,
    concluidas: 2,
    ultimaAtividade: new Date().toISOString(),
  };

  function comDoisAlunos() {
    return { ...PAINEL, alunos: 2, linhas: [...PAINEL.linhas, BIA] };
  }

  function pedidosPainel(): number {
    return chamadas.filter((chamada) => chamada.url === "/api/turmas/K7M2QX/painel").length;
  }

  // Captura o ciclo do painel (setInterval) para disparar a atualização sem esperar relógio real.
  let ciclo: (() => void) | null = null;
  let registros = 0;
  let limpezas = 0;

  beforeEach(() => {
    ciclo = null;
    registros = 0;
    limpezas = 0;
    vi.spyOn(window, "setInterval").mockImplementation(((fn: () => void, ms?: number) => {
      // Ignora intervalos de outros componentes (ex.: intervalo do player).
      if (ms !== 5000) return 1000 + registros;
      ciclo = fn;
      registros += 1;
      return registros;
    }) as unknown as typeof window.setInterval);
    vi.spyOn(window, "clearInterval").mockImplementation((() => {
      limpezas += 1;
    }) as unknown as typeof window.clearInterval);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function dispararCiclo() {
    await act(async () => {
      ciclo?.();
      await Promise.resolve();
    });
  }

  async function abrirPainelProfessor() {
    sessionStorage.setItem("algoforge:professor:v1", "K7M2QX");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Professor" }));
    await screen.findByRole("rowheader", { name: "Ana" });
  }

  it("atualiza o painel sozinho e mostra quem entrou depois", async () => {
    let respostas = 0;
    manipulador = (url) => {
      if (url === "/api/turmas/K7M2QX/painel") {
        respostas += 1;
        return json(respostas === 1 ? PAINEL : comDoisAlunos());
      }
      return json({}, 404);
    };

    await abrirPainelProfessor();
    expect(registros).toBe(1);
    expect(
      screen.getByText("Atualização automática ligada: a cada 5 segundos, e ao voltar para esta aba."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: "Bia" })).not.toBeInTheDocument();

    await dispararCiclo();

    expect(await screen.findByRole("rowheader", { name: "Bia" })).toBeInTheDocument();
    expect(pedidosPainel()).toBe(2);
  });

  it("pausa e retoma a atualização automática", async () => {
    let respostas = 0;
    manipulador = (url) => {
      if (url === "/api/turmas/K7M2QX/painel") {
        respostas += 1;
        return json(respostas === 1 ? PAINEL : comDoisAlunos());
      }
      return json({}, 404);
    };

    await abrirPainelProfessor();
    const pausar = screen.getByRole("button", { name: "Pausar atualização automática" });
    expect(pausar).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pausar);

    expect(limpezas).toBeGreaterThan(0);
    expect(
      screen.getByText("Atualização automática pausada. Use “Atualizar painel” quando quiser."),
    ).toBeInTheDocument();
    expect(pedidosPainel()).toBe(1);

    const registrosAntes = registros;
    fireEvent.click(screen.getByRole("button", { name: "Retomar atualização automática" }));
    expect(registros).toBe(registrosAntes + 1);
    await dispararCiclo();
    expect(await screen.findByRole("rowheader", { name: "Bia" })).toBeInTheDocument();
  });

  it("mantém o último painel quando o servidor falha e avisa sem apagar a tabela", async () => {
    let respostas = 0;
    manipulador = (url) => {
      if (url === "/api/turmas/K7M2QX/painel") {
        respostas += 1;
        return respostas === 1 ? json(PAINEL) : json({ erro: "Serviço fora do ar." }, 503);
      }
      return json({}, 404);
    };

    await abrirPainelProfessor();
    await dispararCiclo();

    expect(screen.getByRole("rowheader", { name: "Ana" })).toBeInTheDocument();
    expect(await screen.findByText(/Sem conexão com o servidor \(Serviço fora do ar\.\)/)).toBeInTheDocument();
    expect(screen.getByText(/tentando de novo/)).toBeInTheDocument();
  });

  it("pede para entrar de novo quando a sessão expira", async () => {
    let respostas = 0;
    manipulador = (url) => {
      if (url === "/api/turmas/K7M2QX/painel") {
        respostas += 1;
        return respostas === 1 ? json(PAINEL) : json({ erro: "Entre com o PIN." }, 401);
      }
      return json({}, 404);
    };

    await abrirPainelProfessor();
    await dispararCiclo();

    expect(
      await screen.findByText("A sessão expirou. Entre de novo com o código da turma e o PIN."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: "Ana" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Criar turma" })).toBeInTheDocument();
  });
});

describe("fila offline do estudante", () => {
  const TOKEN = "token-de-teste-com-mais-de-20-caracteres";
  const CHAVE = "algoforge:turma:v1";

  function seedTurma(extra: Record<string, unknown> = {}) {
    localStorage.setItem(
      CHAVE,
      JSON.stringify({
        codigo: "K7M2QX",
        apelido: "ana",
        token: TOKEN,
        ultimaSync: null,
        versao: 0,
        pendente: null,
        ...extra,
      }),
    );
  }

  function envios() {
    return chamadas.filter((chamada) => chamada.url === "/api/progresso");
  }

  async function abrirTurma() {
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole("button", { name: "Turma" }));
    await screen.findByRole("heading", { name: "Olá, ana" });
    return usuario;
  }

  it("guarda o progresso sem internet e envia quando a conexão volta", async () => {
    manipulador = (url) => {
      if (url.endsWith("/api/status")) return json({ modo: "online" });
      if (url === "/api/progresso") throw new TypeError("Failed to fetch");
      return json({}, 404);
    };
    seedTurma();
    await abrirTurma();

    expect(
      await screen.findByText(
        "Sem internet. O progresso está guardado neste navegador e será enviado quando a conexão voltar.",
         {},
         { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("1 aguardando envio")).toBeInTheDocument();
    expect(screen.getByText("sem internet, progresso guardado")).toBeInTheDocument();

    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
    expect(salvo.pendente).toMatchObject({ versao: salvo.versao });
    expect(salvo.versao).toBeGreaterThanOrEqual(1);
    expect(envios().length).toBe(1);

    // A internet volta: envia na hora, sem esperar o tempo de nova tentativa.
    manipulador = (url) => {
      if (url === "/api/progresso") return json({ atualizadoEm: new Date().toISOString(), versao: salvo.versao, ignorado: false });
      return json({}, 404);
    };
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => expect(screen.getByText("Progresso enviado para a turma.")).toBeInTheDocument());
    expect(screen.getByText("em dia com a turma")).toBeInTheDocument();
    expect(screen.getByText("nenhum")).toBeInTheDocument();
    const depois = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
    expect(depois.pendente).toBeNull();
    expect(envios().at(-1)?.init?.body).toContain(`"versao":${salvo.versao}`);
  });

  it("recua com espera crescente quando o servidor falha e avisa que vai tentar de novo", async () => {
    const atrasos: number[] = [];
    const original = window.setTimeout;
    vi.spyOn(window, "setTimeout").mockImplementation(((fn: () => void, ms?: number, ...rest: unknown[]) => {
      atrasos.push(Number(ms));
      return original(fn, ms, ...rest);
    }) as unknown as typeof window.setTimeout);

    manipulador = (url) => {
      if (url.endsWith("/api/status")) return json({ modo: "online" });
      if (url === "/api/progresso") return json({ erro: "Serviço fora do ar." }, 503);
      return json({}, 404);
    };
    seedTurma();

    try {
      await abrirTurma();
      expect(
        await screen.findByText(/Serviço fora do ar\. O progresso está guardado e será enviado de novo\./, {}, { timeout: 4000 }),
      ).toBeInTheDocument();
      expect(screen.getByText("falha no envio")).toBeInTheDocument();
      expect(atrasos).toContain(5000);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("retoma o envio pendente ao recarregar a página, com uma versão nova", async () => {
    manipulador = (url) => {
      if (url.endsWith("/api/status")) return json({ modo: "online" });
      if (url === "/api/progresso") return json({ atualizadoEm: new Date().toISOString(), versao: 6, ignorado: false });
      return json({}, 404);
    };
    seedTurma({
      versao: 5,
      pendente: { versao: 5, progresso: { versao: 1 }, criadoEm: new Date().toISOString() },
    });

    await abrirTurma();

    await waitFor(() => expect(screen.getByText("Progresso enviado para a turma.")).toBeInTheDocument(), {
      timeout: 4000,
    });
    const ultimo = envios().at(-1);
    expect(ultimo?.init?.method).toBe("PUT");
    expect(ultimo?.init?.body).toContain('"versao":6');
    expect((ultimo?.init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
  });
});
