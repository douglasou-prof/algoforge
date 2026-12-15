import { tratarApi } from "./roteador";
import type { RequisicaoApi, RespostaApi } from "./tipos";

/** Adapta a função da Vercel (ou o middleware do Vite) ao roteador único. */
export async function atender(req: RequisicaoApi, res: RespostaApi): Promise<void> {
  await tratarApi(req, res);
}
