import { randomBytes } from "node:crypto";
import { repositorioPadrao } from "./_lib/limite.js";

/**
 * Autoteste do armazenamento de limites: cria, lê e atualiza uma chave aleatória e apaga.
 * Devolve só nomes de erros e status, nunca credenciais. Serve para conferir a configuração do Blob.
 */
export default async function handler(
  _req: { method?: string },
  res: { statusCode: number; setHeader(nome: string, valor: string): void; end(corpo?: string): void },
): Promise<void> {
  const saida: Record<string, unknown> = {
    tipo: process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "arquivo",
    segredo: Boolean(process.env.ALGOFORGE_SECRET),
  };
  const chave = `diagnostico:${randomBytes(8).toString("hex")}`;
  const repo = repositorioPadrao();
  const descrever = (erro: unknown) => ({
    nome: (erro as Error)?.name,
    mensagem: String((erro as Error)?.message ?? erro).slice(0, 200),
    status: (erro as { statusCode?: number })?.statusCode,
  });

  try {
    saida.criar = await repo.criar(chave, { contagem: 1, expira: Date.now() + 60000 });
  } catch (erro) {
    saida.criarErro = descrever(erro);
  }
  try {
    const lido = await repo.ler(chave);
    saida.lido = lido.valor;
    saida.temEtag = Boolean(lido.etag);
    if (lido.etag) {
      saida.atualizar = await repo.atualizar(chave, { contagem: 2, expira: Date.now() + 60000 }, lido.etag);
      saida.atualizarComEtagVelho = await repo.atualizar(chave, { contagem: 3, expira: Date.now() + 60000 }, lido.etag);
    }
  } catch (erro) {
    saida.lerErro = descrever(erro);
  }

  res.statusCode = 200;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(saida));
}
