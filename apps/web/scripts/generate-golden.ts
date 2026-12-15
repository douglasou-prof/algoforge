import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../src/lib/interpreter";
import { SOMA, VETOR } from "../tests/fixtures";

const here = dirname(fileURLToPath(import.meta.url));
const goldenDir = resolve(here, "../tests/golden");

mkdirSync(goldenDir, { recursive: true });

for (const [name, source] of Object.entries({ soma: SOMA, vetor: VETOR })) {
  const result = run(source);
  writeFileSync(resolve(goldenDir, `${name}.json`), `${JSON.stringify(result, null, 2)}\n`);
  console.log(
    `${name}: ${result.events.length} eventos, status ${result.status}, saida ${result.output.join(",")}`,
  );
}
