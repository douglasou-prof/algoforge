import { readFileSync } from "node:fs";
import { run, valueToString } from "../src/lib/interpreter";

const file = process.argv[2];
if (!file) {
  console.error("Uso: pnpm run:alg <arquivo.alg> [nome=valor ...]");
  process.exit(1);
}

const inputs: Record<string, number | string | boolean> = {};
for (const argument of process.argv.slice(3)) {
  const [name, raw] = argument.split("=");
  if (!name || raw === undefined) continue;
  if (raw === "verdadeiro" || raw === "falso") inputs[name] = raw === "verdadeiro";
  else if (raw.trim() !== "" && !Number.isNaN(Number(raw))) inputs[name] = Number(raw);
  else inputs[name] = raw;
}

const result = run(readFileSync(file, "utf8"), { inputs });

for (const event of result.events) {
  if (event.tipo === "passo") {
    const variables = Object.entries(event.variaveis)
      .map(([name, value]) => `${name}=${valueToString(value)}`)
      .join(" ");
    const condition = event.condicao
      ? ` [${event.condicao.expressao} => ${event.condicao.valor}]`
      : "";
    console.log(`#${event.indice} linha ${event.linha}: ${variables}${condition}`);
  } else if (event.tipo === "saida") {
    console.log(`saída: ${event.valor}`);
  } else if (event.tipo === "erro") {
    console.error(`erro (${event.classe}) linha ${event.linha}: ${event.mensagem}`);
  } else {
    console.log(`fim: ${event.motivo}`);
  }
}

console.log(`status: ${result.status}`);
if (result.status !== "ok") process.exitCode = 1;
