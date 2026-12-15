import { chromium } from "playwright-core";

const base = process.env.URL_BASE ?? "http://localhost:4173";
const destino = process.env.SAIDA ?? "/home/ubuntu/algoforge/capturas";
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
const pagina = await navegador.newPage({ viewport: { width: 1440, height: 1000 } });

await pagina.goto(base, { waitUntil: "networkidle" });
await pagina.getByRole("button", { name: "Caça aos bugs" }).click();
await pagina.screenshot({ path: `${destino}/bugs-inicial.png`, fullPage: true });

await pagina.getByRole("button", { name: "Executar como está" }).click();
await pagina.locator(".player").scrollIntoViewIfNeeded();
await pagina.getByRole("button", { name: "Fim", exact: true }).click();
await pagina.screenshot({ path: `${destino}/bugs-execucao.png`, fullPage: true });

await pagina.getByRole("button", { name: "Linha 10: soma <- soma + i" }).click();
await pagina
  .getByLabel("A variável acumuladora é usada antes de receber um valor inicial.")
  .check();
await pagina.getByRole("button", { name: "Conferir diagnóstico" }).click();
await pagina.screenshot({ path: `${destino}/bugs-diagnostico.png`, fullPage: true });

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
await pagina.screenshot({ path: `${destino}/bugs-aprovado.png`, fullPage: true });

await pagina.getByRole("tab", { name: /^Bug 4:/ }).click();
await pagina.getByRole("button", { name: "Executar como está" }).click();
await pagina.locator(".player").scrollIntoViewIfNeeded();
await pagina.getByRole("button", { name: "Fim", exact: true }).click();
await pagina.screenshot({ path: `${destino}/bugs-laco-infinito.png`, fullPage: true });

await navegador.close();
console.log("capturas salvas em", destino);
