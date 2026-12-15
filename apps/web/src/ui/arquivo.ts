/** Baixa um arquivo de texto gerado no navegador; devolve false quando o ambiente não suporta. */
export function baixarArquivo(nome: string, conteudo: string, tipo: string): boolean {
  if (typeof URL.createObjectURL !== "function") return false;
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}
