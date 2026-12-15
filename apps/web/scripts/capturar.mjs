import { chromium } from "playwright-core";

const base = process.env.URL_BASE ?? "http://localhost:4173";
const destino = process.env.SAIDA ?? "/home/ubuntu/algoforge/capturas";
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
const pagina = await navegador.newPage({ viewport: { width: 1440, height: 1000 } });

await pagina.goto(base, { waitUntil: "networkidle" });
await pagina.screenshot({ path: `${destino}/desafio-inicial.png`, fullPage: true });

const previsoes = ["15", "1", "7"];
const campos = pagina.locator(".previsao__tabela input");
for (let i = 0; i < previsoes.length; i += 1) {
  await campos.nth(i).fill(previsoes[i]);
}
await pagina.getByRole("button", { name: "Conferir previsões e executar" }).click();
await pagina.screenshot({ path: `${destino}/desafio-conferido.png`, fullPage: true });

await pagina.locator(".player").scrollIntoViewIfNeeded();
for (let i = 0; i < 3; i += 1) {
  await pagina.getByRole("button", { name: "Próximo", exact: true }).click();
}
await pagina.screenshot({ path: `${destino}/passo-4.png`, fullPage: false });

await pagina.getByRole("button", { name: "Fim", exact: true }).click();
await pagina.screenshot({ path: `${destino}/passo-final.png`, fullPage: false });

await pagina.getByRole("button", { name: "Laboratório" }).click();
await pagina.screenshot({ path: `${destino}/laboratorio.png`, fullPage: true });

await pagina.getByRole("button", { name: "Executar", exact: true }).click();
await pagina.getByRole("button", { name: "Fim", exact: true }).click();
await pagina.screenshot({ path: `${destino}/laboratorio-execucao.png`, fullPage: true });

await navegador.close();
console.log("capturas salvas em", destino);
