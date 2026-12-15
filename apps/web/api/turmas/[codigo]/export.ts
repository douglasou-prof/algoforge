import { atender } from "../../_lib/adaptador";
import type { RequisicaoApi, RespostaApi } from "../../_lib/tipos";

export default function handler(req: RequisicaoApi, res: RespostaApi): Promise<void> {
  return atender(req, res);
}
