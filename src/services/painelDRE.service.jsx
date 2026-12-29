import { API_URL } from "../constants/config";
import { SOLICITACOES } from "./constants";
import axios from "./_base";
import { ErrorHandlerFunction } from "./service-helpers";

const SOLICITACOES_DRE = `${API_URL}/diretoria-regional-solicitacoes`;

export const getSolicitacoesPendentesValidacaoDRE = async (
  filtroAplicado,
  tipoVisao,
  params,
) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.PENDENTES_VALIDACAO_DRE}/${filtroAplicado}/${tipoVisao}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);

  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesPendentesDRE = async (params) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.PENDENTES}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesAutorizadasDRE = async (params) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.AUTORIZADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesAguardandoCODAE = async (params) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.AGUARDANDO_CODAE}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesCanceladasDRE = async (params) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.CANCELADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesNegadasDRE = async (params) => {
  const url = `${SOLICITACOES_DRE}/${SOLICITACOES.NEGADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};
