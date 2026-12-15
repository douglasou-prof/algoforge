// Apaga contadores de limite de tentativas que já expiraram (arquivos em algoforge/limites/).
// Uso: BLOB_READ_WRITE_TOKEN=... node scripts/limpar-limites.mjs [horas]
// Sem argumento, apaga o que foi gravado há mais de 2 horas (a maior janela é de 1 hora).
import { list, del } from "@vercel/blob";

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) {
  console.error("Defina BLOB_READ_WRITE_TOKEN para limpar o Blob de produção.");
  process.exit(1);
}

const horas = Number(process.argv[2] ?? 2);
const limite = Date.now() - horas * 60 * 60 * 1000;
const apagar = [];
let total = 0;
let cursor;
do {
  const pagina = await list({ prefix: "algoforge/limites/", token, limit: 1000, cursor });
  total += pagina.blobs.length;
  for (const blob of pagina.blobs) {
    if (blob.uploadedAt.getTime() < limite) apagar.push(blob.pathname);
  }
  cursor = pagina.hasMore ? pagina.cursor : undefined;
} while (cursor);

for (let i = 0; i < apagar.length; i += 100) {
  await del(apagar.slice(i, i + 100), { token });
}
console.log(`${total} contadores encontrados, ${apagar.length} apagados (mais velhos que ${horas} h).`);
