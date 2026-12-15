import { chromium } from "playwright-core";

// URL_BASE permite rodar o mesmo fluxo contra o local (padrão) ou contra produção.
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

// 1. Professor cria a turma, guarda código e PIN e abre o painel vazio.
const professor = await novaPagina();
await professor.getByRole("button", { name: "Professor" }).click();
await professor.getByRole("button", { name: "Criar turma" }).click();
await professor.getByText("Código da turma").waitFor();
await professor.screenshot({ path: `${destino}/turma-criada.png`, fullPage: true });
const codigo = (await professor.locator(".turma__credenciais strong").first().textContent())?.trim();
const pin = (await professor.locator(".turma__credenciais strong").nth(1).textContent())?.trim();
if (!codigo || !pin) throw new Error("Não foi possível ler código e PIN");
console.log("turma criada:", codigo);

try {
  await professor.getByRole("button", { name: "Abrir painel desta turma" }).click();
  await professor.getByText("Nenhum estudante entrou nesta turma ainda.").waitFor({ timeout: 15000 });
  await professor
    .getByText("Atualização automática ligada: a cada 5 segundos, e ao voltar para esta aba.")
    .waitFor();

  // 2. Estudante conclui a previsão e entra na turma; o progresso sobe sozinho.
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

  // 3. O professor não clica em nada: a linha aparece pela atualização automática.
  const inicio = Date.now();
  await professor.getByRole("rowheader", { name: "ana" }).waitFor({ timeout: 15000 });
  console.log(`estudante apareceu no painel sozinho após ${Math.round((Date.now() - inicio) / 1000)} s`);
  await professor.screenshot({ path: `${destino}/professor-online.png`, fullPage: true });

  // 3b. Estudante sem internet: o progresso fica guardado e sobe sozinho quando a conexão volta.
  const contextoEstudante = estudante.context();
  await contextoEstudante.setOffline(true);
  await estudante.getByRole("button", { name: "Laboratório" }).click();
  await estudante.getByRole("button", { name: "Executar", exact: true }).click();
  await estudante.getByRole("button", { name: "Turma" }).click();
  await estudante.getByText("sem internet, progresso guardado").waitFor({ timeout: 10000 });
  await estudante.getByText("1 aguardando envio").waitFor({ timeout: 5000 });
  await estudante.screenshot({ path: `${destino}/turma-sem-internet.png`, fullPage: true });
  console.log("progresso guardado sem internet");

  await contextoEstudante.setOffline(false);
  await estudante.getByText("em dia com a turma").waitFor({ timeout: 15000 });
  console.log("envio retomado quando a conexão voltou");

  // 4. PIN errado mostra a mensagem de erro.
  const intruso = await novaPagina();
  await intruso.getByRole("button", { name: "Professor" }).click();
  await intruso.getByLabel("Código da turma").fill(codigo);
  await intruso.getByLabel("PIN do professor").fill(pin === "000000" ? "111111" : "000000");
  await intruso.getByRole("button", { name: "Entrar no painel" }).click();
  await intruso.getByRole("alert").waitFor();
  await intruso.screenshot({ path: `${destino}/professor-pin-errado.png`, fullPage: true });
} finally {
  // 5. Encerra a turma de teste para não deixar dados sobrando, também em produção.
  try {
    await professor.getByRole("button", { name: "Encerrar turma" }).click({ timeout: 5000 });
    await professor.getByRole("button", { name: "Sim, encerrar" }).click({ timeout: 5000 });
    await professor.getByText("Turma encerrada e dados apagados.").waitFor({ timeout: 15000 });
    console.log("turma de teste encerrada");
  } catch (falha) {
    console.error("aviso: não foi possível encerrar a turma de teste:", falha.message);
  }
}

console.log("capturas salvas em", destino);
await navegador.close();
