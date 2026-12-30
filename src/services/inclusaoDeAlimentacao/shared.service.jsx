import { ErrorHandlerFunction } from "src/services/service-helpers";
import { getPath } from "./helper";
import axios from "../_base";

export const getInclusaoDeAlimentacao = async (uuid, tipoSolicitacao) => {
  const url = `${getPath(tipoSolicitacao)}/${uuid}/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const obterMinhasSolicitacoesDeInclusaoDeAlimentacao = async (
  tipoSolicitacao,
) => {
  const url = `${getPath(tipoSolicitacao)}/minhas-solicitacoes/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};
