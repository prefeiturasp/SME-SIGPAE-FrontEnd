import axios from "./_base";
import { getMensagemDeErro } from "../helpers/statusErrors";
import { toastError } from "../components/Shareable/Toast/dialogs";
import {
  CronogramaDocumentoPagamento,
  DocumentoPagamentoPayload,
  OpcoesCronogramaPagamentoResponse,
} from "src/components/screens/Recebimento/DocumentosPagamento/interfaces";

export const getCronogramasDocumentosPagamento = async (): Promise<
  { data: { results: CronogramaDocumentoPagamento[] } } | undefined
> => {
  try {
    return await axios.get("/documentos-de-pagamento/cronogramas/");
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export const getOpcoesCronogramaPagamento = async (
  cronogramaUuid: string,
): Promise<{ data: OpcoesCronogramaPagamentoResponse } | undefined> => {
  try {
    return await axios.get("/documentos-de-pagamento/opcoes-cronograma/", {
      params: { cronograma_uuid: cronogramaUuid },
    });
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export const cadastraDocumentoPagamento = async (
  payload: DocumentoPagamentoPayload,
) => await axios.post("/documentos-de-pagamento/", payload);
