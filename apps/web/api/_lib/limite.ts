import { createHmac } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { permitir } from "./seguranca.js";

/**
 * Limite de tentativas (PIN, entrada, criação de turmas) guardado fora da memória da função,
 * para valer igual em todas as instâncias da Vercel. Usa Blob privado em produção e arquivos
 * em `.data/limites/` no desenvolvimento. Se o armazenamento falhar, cai no limite em memória.
 */

export interface Contador {
  contagem: number;
  expira: number;
}

export interface RepositorioLimites {
  /** Devolve o contador e a versão dele (etag); valor null quando ainda não existe. */
  ler(id: string): Promise<{ valor: Contador | null; etag: string | null }>;
  /** Cria o contador; false quando alguém criou antes. */
  criar(id: string, valor: Contador): Promise<boolean>;
  /** Substitui o contador só se a versão for a mesma lida; false em conflito. */
  atualizar(id: string, valor: Contador, etag: string): Promise<boolean>;
  /**
   * Opcional: roda a tarefa sem outra gravação da mesma chave no meio (só dentro da instância).
   * A tarefa recebe um repositório sem fila, para não esperar a si mesma.
   */
  comExclusao?<T>(id: string, tarefa: (direto: RepositorioLimites) => Promise<T>): Promise<T>;
}

const TENTATIVAS_DISPUTA = 10;
const PREFIXO = "algoforge/limites/";

/** O id é o HMAC da chave: o armazenamento não guarda IP nem código de turma em claro. */
function idDaChave(chave: string, segredo: string): string {
  return createHmac("sha256", segredo).update(chave).digest("hex").slice(0, 40);
}

export class BlobLimites implements RepositorioLimites {
  private readonly segredo: string;

  constructor(private readonly token: string) {
    this.segredo = process.env.ALGOFORGE_SECRET || token;
  }

  id(chave: string): string {
    return idDaChave(chave, this.segredo);
  }

  async ler(chave: string): Promise<{ valor: Contador | null; etag: string | null }> {
    const { get } = await import("@vercel/blob");
    const resultado = await get(`${PREFIXO}${this.id(chave)}.json`, {
      access: "private",
      token: this.token,
      useCache: false,
    });
    if (!resultado) return { valor: null, etag: null };
    const texto = await new Response(resultado.stream).text();
    let valor: Contador | null = null;
    try {
      const dado = JSON.parse(texto) as Partial<Contador>;
      if (typeof dado.contagem === "number" && typeof dado.expira === "number") {
        valor = { contagem: dado.contagem, expira: dado.expira };
      }
    } catch {
      valor = null;
    }
    return { valor, etag: resultado.blob.etag };
  }

  async criar(chave: string, valor: Contador): Promise<boolean> {
    const { put } = await import("@vercel/blob");
    try {
      await put(`${PREFIXO}${this.id(chave)}.json`, JSON.stringify(valor), {
        access: "private",
        token: this.token,
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "application/json",
        cacheControlMaxAge: 0,
      });
      return true;
    } catch {
      // O arquivo já existe (ou outra instância ganhou a corrida): quem chamou relê e tenta de novo.
      return false;
    }
  }

  async atualizar(chave: string, valor: Contador, etag: string): Promise<boolean> {
    const { put } = await import("@vercel/blob");
    try {
      await put(`${PREFIXO}${this.id(chave)}.json`, JSON.stringify(valor), {
        access: "private",
        token: this.token,
        addRandomSuffix: false,
        ifMatch: etag,
        contentType: "application/json",
        cacheControlMaxAge: 0,
      });
      return true;
    } catch (erro) {
      if (String((erro as Error)?.name ?? "").includes("Precondition") || /ETag/i.test(String(erro))) {
        return false;
      }
      throw erro;
    }
  }
}

/** Arquivos locais; a versão é o próprio conteúdo gravado. */
export class ArquivoLimites implements RepositorioLimites {
  // Uma fila por chave: no mesmo processo, leitura e gravação não se cruzam.
  private readonly filas = new Map<string, Promise<unknown>>();

  constructor(private readonly raiz: string) {}

  private get direto(): RepositorioLimites {
    return {
      ler: (chave) => this.lerArquivo(chave),
      criar: (chave, valor) => this.criarArquivo(chave, valor),
      atualizar: (chave, valor, etag) => this.atualizarArquivo(chave, valor, etag),
    };
  }

  comExclusao<T>(chave: string, tarefa: (direto: RepositorioLimites) => Promise<T>): Promise<T> {
    return this.emFila(chave, () => tarefa(this.direto));
  }

  private emFila<T>(chave: string, tarefa: () => Promise<T>): Promise<T> {
    const anterior = this.filas.get(chave) ?? Promise.resolve();
    const proxima = anterior.then(tarefa, tarefa);
    const guardada = proxima.catch(() => undefined);
    this.filas.set(chave, guardada);
    // Quando a fila termina, libera a memória daquela chave.
    void guardada.then(() => {
      if (this.filas.get(chave) === guardada) this.filas.delete(chave);
    });
    return proxima;
  }

  private caminho(chave: string): string {
    return join(this.raiz, `${idDaChave(chave, "algoforge-dev")}.json`);
  }

  ler(chave: string): Promise<{ valor: Contador | null; etag: string | null }> {
    return this.emFila(chave, () => this.lerArquivo(chave));
  }

  private async lerArquivo(chave: string): Promise<{ valor: Contador | null; etag: string | null }> {
    try {
      const texto = await readFile(this.caminho(chave), "utf8");
      const dado = JSON.parse(texto) as Partial<Contador>;
      if (typeof dado.contagem !== "number" || typeof dado.expira !== "number") return { valor: null, etag: null };
      return { valor: { contagem: dado.contagem, expira: dado.expira }, etag: texto };
    } catch {
      return { valor: null, etag: null };
    }
  }

  criar(chave: string, valor: Contador): Promise<boolean> {
    return this.emFila(chave, () => this.criarArquivo(chave, valor));
  }

  private async criarArquivo(chave: string, valor: Contador): Promise<boolean> {
    const destino = this.caminho(chave);
    await mkdir(dirname(destino), { recursive: true });
    try {
      await writeFile(destino, JSON.stringify(valor), { encoding: "utf8", flag: "wx" });
      return true;
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw erro;
    }
  }

  atualizar(chave: string, valor: Contador, etag: string): Promise<boolean> {
    return this.emFila(chave, () => this.atualizarArquivo(chave, valor, etag));
  }

  private async atualizarArquivo(chave: string, valor: Contador, etag: string): Promise<boolean> {
    const atual = await this.lerArquivo(chave);
    if (atual.etag !== etag) return false;
    await writeFile(this.caminho(chave), JSON.stringify(valor), "utf8");
    return true;
  }
}

/**
 * Conta uma tentativa na janela. Devolve false quando o limite foi atingido.
 * Lê e grava com verificação de versão: se outra instância gravou no meio, tenta de novo.
 */
function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

export async function contarTentativa(
  repositorio: RepositorioLimites,
  chave: string,
  maximo: number,
  janelaMs: number,
  agora = Date.now(),
): Promise<{ permitido: boolean; tentativas: number }> {
  if (repositorio.comExclusao) {
    return repositorio.comExclusao(chave, (direto) =>
      contarComVersao(direto, chave, maximo, janelaMs, agora, false),
    );
  }
  return contarComVersao(repositorio, chave, maximo, janelaMs, agora, true);
}

async function contarComVersao(
  repositorio: RepositorioLimites,
  chave: string,
  maximo: number,
  janelaMs: number,
  agora: number,
  esperarEntreTentativas: boolean,
): Promise<{ permitido: boolean; tentativas: number }> {
  for (let tentativa = 0; tentativa < TENTATIVAS_DISPUTA; tentativa += 1) {
    if (tentativa > 0 && esperarEntreTentativas) await esperar(10 + Math.floor(Math.random() * 40));
    const { valor, etag } = await repositorio.ler(chave);
    const atual = valor && valor.expira > agora ? valor : { contagem: 0, expira: agora + janelaMs };
    if (atual.contagem >= maximo) return { permitido: false, tentativas: atual.contagem };
    const novo = { contagem: atual.contagem + 1, expira: atual.expira };
    const gravou = etag
      ? await repositorio.atualizar(chave, novo, etag)
      : await repositorio.criar(chave, novo);
    if (gravou) return { permitido: true, tentativas: novo.contagem };
  }
  throw new Error("Contador de tentativas disputado demais; usando limite em memória.");
}

let repositorio: RepositorioLimites | null = null;

export function repositorioPadrao(): RepositorioLimites {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) return new BlobLimites(token);
  return new ArquivoLimites(join(process.env.ALGOFORGE_DATA_DIR ?? join(process.cwd(), ".data"), "limites"));
}

export function definirRepositorioLimites(novo: RepositorioLimites | null): void {
  repositorio = novo;
}

/** True quando a tentativa é permitida. Falha do armazenamento não bloqueia o uso: vale o limite em memória. */
export async function limiteCompartilhado(
  chave: string,
  maximo: number,
  janelaMs: number,
  agora = Date.now(),
): Promise<boolean> {
  try {
    const resultado = await contarTentativa(repositorio ?? (repositorio = repositorioPadrao()), chave, maximo, janelaMs, agora);
    return resultado.permitido;
  } catch (erro) {
    console.error("Limite compartilhado indisponível; usando memória.", erro);
    return permitir(chave, maximo, janelaMs, agora);
  }
}
