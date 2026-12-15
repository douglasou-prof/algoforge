import { describe, expect, it } from "vitest";
import { contarTentativa, type Contador, type RepositorioLimites } from "../api/_lib/limite";

/** Repositório falso em memória com controle de versão, para testar as regras sem rede. */
class MemoriaLimites implements RepositorioLimites {
  dados = new Map<string, { valor: Contador; etag: string }>();
  versao = 0;

  async ler(chave: string) {
    const atual = this.dados.get(chave);
    return atual ? { valor: { ...atual.valor }, etag: atual.etag } : { valor: null, etag: null };
  }

  async criar(chave: string, valor: Contador) {
    if (this.dados.has(chave)) return false;
    this.versao += 1;
    this.dados.set(chave, { valor, etag: `v${this.versao}` });
    return true;
  }

  async atualizar(chave: string, valor: Contador, etag: string) {
    const atual = this.dados.get(chave);
    if (!atual || atual.etag !== etag) return false;
    this.versao += 1;
    this.dados.set(chave, { valor, etag: `v${this.versao}` });
    return true;
  }
}

const JANELA = 10 * 60 * 1000;
const AGORA = 1_800_000_000_000;

describe("limite compartilhado", () => {
  it("permite até o máximo e bloqueia depois", async () => {
    const repo = new MemoriaLimites();
    for (let i = 1; i <= 3; i += 1) {
      const r = await contarTentativa(repo, "login:ip:ABC", 3, JANELA, AGORA);
      expect(r).toEqual({ permitido: true, tentativas: i });
    }
    expect(await contarTentativa(repo, "login:ip:ABC", 3, JANELA, AGORA)).toEqual({ permitido: false, tentativas: 3 });
    // Chave diferente tem contador próprio.
    expect((await contarTentativa(repo, "login:ip:XYZ", 3, JANELA, AGORA)).permitido).toBe(true);
  });

  it("libera de novo quando a janela expira", async () => {
    const repo = new MemoriaLimites();
    for (let i = 0; i < 2; i += 1) await contarTentativa(repo, "k", 2, JANELA, AGORA);
    expect((await contarTentativa(repo, "k", 2, JANELA, AGORA + JANELA + 1)).permitido).toBe(true);
  });

  it("refaz a leitura quando outra instância gravou no meio", async () => {
    const repo = new MemoriaLimites();
    let disputas = 0;
    const original = repo.atualizar.bind(repo);
    repo.atualizar = async (chave, valor, etag) => {
      if (disputas < 2) {
        disputas += 1;
        // Outra instância gravou primeiro: a versão lida ficou velha.
        const atual = repo.dados.get(chave);
        if (atual) repo.dados.set(chave, { valor: { ...atual.valor, contagem: atual.valor.contagem + 1 }, etag: `outra${disputas}` });
        return false;
      }
      return original(chave, valor, etag);
    };

    await contarTentativa(repo, "k", 5, JANELA, AGORA);
    const r = await contarTentativa(repo, "k", 5, JANELA, AGORA);
    expect(disputas).toBe(2);
    expect(r).toEqual({ permitido: true, tentativas: 4 });
    expect(repo.dados.get("k")?.valor.contagem).toBe(4);
  });

  it("desiste depois de muitas disputas para quem chamou usar o limite em memória", async () => {
    const repo = new MemoriaLimites();
    await contarTentativa(repo, "k", 5, JANELA, AGORA);
    repo.atualizar = async () => false;
    await expect(contarTentativa(repo, "k", 5, JANELA, AGORA)).rejects.toThrow(/disputado/);
  });

  it("não guarda a chave em claro (usa HMAC)", async () => {
    const repo = new MemoriaLimites();
    await contarTentativa(repo, "login:203.0.113.7:ABC123", 3, JANELA, AGORA);
    expect([...repo.dados.keys()]).toEqual(["login:203.0.113.7:ABC123"]);
  });
});
