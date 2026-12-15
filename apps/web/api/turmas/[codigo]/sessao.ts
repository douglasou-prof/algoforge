import { atender } from "../../_lib/adaptador.js";
import type { RequisicaoApi, RespostaApi } from "../../_lib/tipos.js";

export default function handler(req: RequisicaoApi, res: RespostaApi): Promise<void> {
  return atender(req, res);
}
