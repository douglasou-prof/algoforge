import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MetaTurma, RegistroEstudante } from "./tipos.js";

export interface ArmazenamentoTurmas {
  /** Nome do mecanismo, usado em mensagens de erro e no diagnóstico. */
  readonly tipo: "blob" | "arquivo";
  lerMeta(codigo: string): Promise<MetaTurma | null>;
  gravarMeta(meta: MetaTurma): Promise<void>;
  lerEstudante(codigo: string, id: string): Promise<RegistroEstudante | null>;
  gravarEstudante(codigo: string, id: string, registro: RegistroEstudante): Promise<void>;
  listarEstudantes(codigo: string): Promise<RegistroEstudante[]>;
  apagarTurma(codigo: string): Promise<void>;
}

function prefixoTurma(codigo: string): string {
  return `algoforge/turmas/${codigo}/`;
}

function caminhoMeta(codigo: string): string {
  return `${prefixoTurma(codigo)}meta.json`;
}

function caminhoEstudante(codigo: string, id: string): string {
  return `${prefixoTurma(codigo)}estudantes/${id}.json`;
}

function lerJson<T>(texto: string): T | null {
  try {
    return JSON.parse(texto) as T;
  } catch {
    return null;
  }
}

class ArmazenamentoArquivo implements ArmazenamentoTurmas {
  readonly tipo = "arquivo" as const;

  constructor(private readonly raiz: string) {}

  private caminho(relativo: string): string {
    return join(this.raiz, relativo);
  }

  private async ler<T>(relativo: string): Promise<T | null> {
    try {
      return lerJson<T>(await readFile(this.caminho(relativo), "utf8"));
    } catch {
      return null;
    }
  }

  private async gravar(relativo: string, dado: unknown): Promise<void> {
    const destino = this.caminho(relativo);
    await mkdir(join(destino, ".."), { recursive: true });
    await writeFile(destino, JSON.stringify(dado), "utf8");
  }

  lerMeta(codigo: string): Promise<MetaTurma | null> {
    return this.ler<MetaTurma>(`turmas/${codigo}/meta.json`);
  }

  gravarMeta(meta: MetaTurma): Promise<void> {
    return this.gravar(`turmas/${meta.codigo}/meta.json`, meta);
  }

  lerEstudante(codigo: string, id: string): Promise<RegistroEstudante | null> {
    return this.ler<RegistroEstudante>(`turmas/${codigo}/estudantes/${id}.json`);
  }

  gravarEstudante(codigo: string, id: string, registro: RegistroEstudante): Promise<void> {
    return this.gravar(`turmas/${codigo}/estudantes/${id}.json`, registro);
  }

  async listarEstudantes(codigo: string): Promise<RegistroEstudante[]> {
    try {
      const arquivos = await readdir(this.caminho(`turmas/${codigo}/estudantes`));
      const registros = await Promise.all(
        arquivos
          .filter((arquivo) => arquivo.endsWith(".json"))
          .map((arquivo) =>
            this.ler<RegistroEstudante>(`turmas/${codigo}/estudantes/${arquivo}`),
          ),
      );
      return registros.filter((item): item is RegistroEstudante => item !== null);
    } catch {
      return [];
    }
  }

  async apagarTurma(codigo: string): Promise<void> {
    await rm(this.caminho(`turmas/${codigo}`), { recursive: true, force: true });
  }
}

interface BlobLido {
  pathname: string;
}

class ArmazenamentoBlob implements ArmazenamentoTurmas {
  readonly tipo = "blob" as const;

  private get token(): string {
    const valor = process.env.BLOB_READ_WRITE_TOKEN;
    if (!valor) throw new Error("BLOB_READ_WRITE_TOKEN não configurado");
    return valor;
  }

  private async ler<T>(caminho: string): Promise<T | null> {
    const { get } = await import("@vercel/blob");
    const resultado = await get(caminho, { access: "private", token: this.token, useCache: false });
    if (!resultado) return null;
    return lerJson<T>(await new Response(resultado.stream).text());
  }

  private async gravar(caminho: string, dado: unknown): Promise<void> {
    const { put } = await import("@vercel/blob");
    await put(caminho, JSON.stringify(dado), {
      access: "private",
      token: this.token,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
  }

  async lerMeta(codigo: string): Promise<MetaTurma | null> {
    return this.ler<MetaTurma>(caminhoMeta(codigo));
  }

  async gravarMeta(meta: MetaTurma): Promise<void> {
    await this.gravar(caminhoMeta(meta.codigo), meta);
  }

  async lerEstudante(codigo: string, id: string): Promise<RegistroEstudante | null> {
    return this.ler<RegistroEstudante>(caminhoEstudante(codigo, id));
  }

  async gravarEstudante(codigo: string, id: string, registro: RegistroEstudante): Promise<void> {
    await this.gravar(caminhoEstudante(codigo, id), registro);
  }

  private async listarCaminhos(prefixo: string): Promise<BlobLido[]> {
    const { list } = await import("@vercel/blob");
    const encontrados: BlobLido[] = [];
    let cursor: string | undefined;
    do {
      const pagina = await list({ prefix: prefixo, token: this.token, limit: 1000, cursor });
      encontrados.push(...pagina.blobs.map((blob) => ({ pathname: blob.pathname })));
      cursor = pagina.hasMore ? pagina.cursor : undefined;
    } while (cursor);
    return encontrados;
  }

  async listarEstudantes(codigo: string): Promise<RegistroEstudante[]> {
    const prefixo = `${prefixoTurma(codigo)}estudantes/`;
    const caminhos = await this.listarCaminhos(prefixo);
    const registros = await Promise.all(
      caminhos
        .filter((blob) => blob.pathname.endsWith(".json"))
        .map((blob) => this.ler<RegistroEstudante>(blob.pathname)),
    );
    return registros.filter((item): item is RegistroEstudante => item !== null);
  }

  async apagarTurma(codigo: string): Promise<void> {
    const { del } = await import("@vercel/blob");
    const caminhos = await this.listarCaminhos(prefixoTurma(codigo));
    for (let i = 0; i < caminhos.length; i += 100) {
      const lote = caminhos.slice(i, i + 100).map((blob) => blob.pathname);
      if (lote.length > 0) await del(lote, { token: this.token });
    }
  }
}

let armazenamento: ArmazenamentoTurmas | null = null;

export function modoTurmaDisponivel(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  return process.env.VERCEL !== "1";
}

export function obterArmazenamento(): ArmazenamentoTurmas {
  if (armazenamento) return armazenamento;
  armazenamento =
    process.env.BLOB_READ_WRITE_TOKEN
      ? new ArmazenamentoBlob()
      : new ArmazenamentoArquivo(
          process.env.ALGOFORGE_DATA_DIR ?? join(process.cwd(), ".data"),
        );
  return armazenamento;
}

/** Usado pelos testes para alternar entre armazenamentos. */
export function definirArmazenamento(novo: ArmazenamentoTurmas | null): void {
  armazenamento = novo;
}

export function armazenamentoArquivo(raiz: string): ArmazenamentoTurmas {
  return new ArmazenamentoArquivo(raiz);
}
