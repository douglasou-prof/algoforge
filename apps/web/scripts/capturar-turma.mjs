import { chromium } from "playwright-core";

const base = process.env.URL_BASE ?? "http://localhost:5173";
const destino = process.env.SAIDA ?? "/home/ubuntu/algoforge/capturas";
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});

async function novaPagina() {
  const contexto = await navegador.newContext({ viewport: { width: 1440, height: 1000 } });
  const pagina = await contexto.newPage();
  await pagina.goto(base, { waitUntil: "networkidle" });
  return pagina;
}

// 1. Professor cria a turma e guarda código e PIN.
const professor = await novaPagina();
await professor.getByRole("button", { name: "Professor" }).click();
await professor.getByRole("button", { name: "Criar turma" }).click();
await professor.getByText("Código da turma").waitFor();
await professor.screenshot({ path: `${destino}/turma-criada.png`, fullPage: true });
const codigo = (await professor.locator(".turma__credenciais strong").first().textContent())?.trim();
const pin = (await professor.locator(".turma__credenciais strong").nth(1).textContent())?.trim();
if (!codigo || !pin) throw new Error("Não foi possível ler código e PIN");
console.log("turma criada:", codigo, "pin:", pin);

// 2. Estudante entra, conclui a previsão e o progresso sobe sozinho.
const estudante = await novaPagina();
const casos = [
  ["Caso do enunciado", "15"],
  ["N igual a 1", "1"],
  ["Caso-limite com N igual a zero", "0"],
];
for (const [caso, valor] of casos) {
  await estudante.getByLabel(`Previsão para ${caso}`).fill(valor);
}
await estudante.getByRole("button", { name: "Conferir previsões e executar" }).click();

await estudante.getByRole("button", { name: "Turma" }).click();
await estudante.getByLabel("Código da turma").fill(codigo);
await estudante.getByLabel("Seu apelido").fill("ana");
await estudante.getByRole("button", { name: "Entrar na turma" }).click();
await estudante.getByRole("heading", { name: "Olá, ana" }).waitFor();
await estudante.getByText("em dia com a turma").waitFor({ timeout: 15000 });
await estudante.screenshot({ path: `${destino}/turma-estudante.png`, fullPage: true });

// 3. Professor entra no painel e vê a estudante.
await professor.getByRole("button", { name: "Sair do painel" }).click().catch(() => {});
await professor.getByLabel("Código da turma").fill(codigo);
await professor.getByLabel("PIN do professor").fill(pin);
await professor.getByRole("button", { name: "Entrar no painel" }).click();
await professor.getByRole("rowheader", { name: "ana" }).waitFor({ timeout: 15000 });
await professor.screenshot({ path: `${destino}/professor-online.png`, fullPage: true });

// 4. PIN errado mostra a mensagem de erro.
const intruso = await novaPagina();
await intruso.getByRole("button", { name: "Professor" }).click();
await intruso.getByLabel("Código da turma").fill(codigo);
await intruso.getByLabel("PIN do professor").fill("000000" === pin ? "111111" : "000000");
await intruso.getByRole("button", { name: "Entrar no painel" }).click();
await intruso.getByRole("alert").waitFor();
await intruso.screenshot({ path: `${destino}/professor-pin-errado.png`, fullPage: true });

console.log("capturas salvas em", destino);
await navegador.close();
