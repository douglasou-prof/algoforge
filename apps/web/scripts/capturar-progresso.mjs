import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.env.URL_BASE ?? "http://localhost:4173";
const destino = process.env.SAIDA ?? "/home/ubuntu/algoforge/capturas";
mkdirSync(destino, { recursive: true });

const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
const contexto = await navegador.newContext({
  viewport: { width: 1440, height: 1000 },
  acceptDownloads: true,
});
const pagina = await contexto.newPage();

await pagina.goto(base, { waitUntil: "networkidle" });

// 1. Desafio de predição concluído.
const casos = [
  ["Caso do enunciado", "15"],
  ["N igual a 1", "1"],
  ["Caso-limite com N igual a zero", "0"],
];
for (const [caso, valor] of casos) {
  await pagina.getByLabel(`Previsão para ${caso}`).fill(valor);
}
await pagina.getByRole("button", { name: "Conferir previsões e executar" }).click();

// 2. Um bug resolvido.
await pagina.getByRole("button", { name: "Caça aos bugs" }).click();
await pagina.getByRole("button", { name: "Linha 10: soma <- soma + i" }).click();
await pagina
  .getByLabel("A variável acumuladora é usada antes de receber um valor inicial.")
  .check();
await pagina.getByRole("button", { name: "Conferir diagnóstico" }).click();
const corrigido = `algoritmo soma
var
  n: inteiro
  i: inteiro
  soma: inteiro
inicio
  leia(n)
  i <- 1
  soma <- 0
  enquanto i <= n faca
    soma <- soma + i
    i <- i + 1
  fimenquanto
  escreva(soma)
fim
`;
await pagina.getByLabel("Programa corrigido").fill(corrigido);
await pagina.getByRole("button", { name: "Testar correção" }).click();

// 3. Uma execução no laboratório.
await pagina.getByRole("button", { name: "Laboratório" }).click();
await pagina.getByRole("button", { name: "Executar", exact: true }).click();

// 4. Meu progresso com identidade preenchida.
await pagina.getByRole("button", { name: /Meu progresso/ }).click();
await pagina.getByLabel("Apelido").fill("ana");
await pagina.getByLabel("Código da turma").fill("info1a");
await pagina.screenshot({ path: `${destino}/progresso-painel.png`, fullPage: true });

// 5. Exportação da ficha.
const download = pagina.waitForEvent("download");
await pagina.getByRole("button", { name: "Exportar ficha" }).click();
const arquivo = await download;
const fichaPath = "/tmp/ficha-ana.json";
await arquivo.saveAs(fichaPath);
const fichaTexto = await (await import("node:fs/promises")).readFile(fichaPath, "utf8");
writeFileSync(`${destino}/progresso-ficha.json`, fichaTexto);
await pagina.screenshot({ path: `${destino}/progresso-exportado.png`, fullPage: true });

// 6. Painel do professor com fichas de exemplo.
await pagina.getByRole("button", { name: "Professor" }).click();
await pagina.getByRole("button", { name: "Carregar fichas de exemplo" }).click();
await pagina.screenshot({ path: `${destino}/professor-exemplo.png`, fullPage: true });

// 7. Importação da ficha exportada pelo estudante.
await pagina.locator('input[type="file"]').setInputFiles(fichaPath);
await pagina.screenshot({ path: `${destino}/professor-importado.png`, fullPage: true });

// 8. Filtro por turma e CSV.
await pagina.getByLabel("Filtrar por turma").fill("info1a");
await pagina.screenshot({ path: `${destino}/professor-filtro.png`, fullPage: true });
const downloadCsv = pagina.waitForEvent("download");
await pagina.getByRole("button", { name: "Baixar CSV" }).click();
const csv = await downloadCsv;
const csvPath = "/tmp/algoforge-turma.csv";
await csv.saveAs(csvPath);
const csvTexto = await (await import("node:fs/promises")).readFile(csvPath, "utf8");
writeFileSync(`${destino}/professor-turma.csv`, csvTexto);

// Conferências simples antes de fechar.
const linhas = await pagina.locator(".tabela-turma tbody tr").count();
console.log("linhas na tabela filtrada:", linhas);
console.log("csv:", csvTexto.split("\n")[0]);
console.log("capturas salvas em", destino);

await navegador.close();
